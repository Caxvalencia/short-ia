import axios from 'axios';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { logger } from '../utils/logger';
import { getAppBaseDir } from '../utils/paths';

export interface DownloadProgress {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  speed: string;
  status: string;
}

const FFMPEG_RELEASE_TAG = 'b6.1.1';
const BASE_DOWNLOAD_URL = `https://github.com/eugeneware/ffmpeg-static/releases/download/${FFMPEG_RELEASE_TAG}`;

export class BinaryManagerService {
  /**
   * Obtiene la ruta del directorio de binarios dentro del directorio base de datos del usuario (~/.short-ia/bin)
   */
  public static getBinDir(): string {
    const binDir = path.join(getAppBaseDir(), 'bin');

    if (!fs.existsSync(binDir)) {
      fs.mkdirSync(binDir, { recursive: true });
    }

    return binDir;
  }

  /**
   * Obtiene la ruta esperada del binario de FFmpeg local
   */
  public static getFfmpegPath(): string {
    const exeName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';

    return path.join(this.getBinDir(), exeName);
  }

  /**
   * Obtiene la ruta esperada del binario de ffprobe local (~/.short-ia/bin/ffprobe)
   */
  public static getFfprobePath(): string {
    const exeName = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';

    return path.join(this.getBinDir(), exeName);
  }

  /**
   * Normaliza la ruta del binario estático en caso de ejecutarse empaquetado en Electron (asarUnpack)
   */
  private static resolveUnpackedPath(rawPath?: string): string | null {
    if (!rawPath) return null;

    let target = rawPath;
    if (target.includes('app.asar')) {
      const unpacked = target.replace('app.asar', 'app.asar.unpacked');

      if (fs.existsSync(unpacked)) {
        target = unpacked;
      }
    }

    if (fs.existsSync(target)) {
      try {
        fs.chmodSync(target, 0o755);
      } catch {}
      return target;
    }

    return null;
  }

  /**
   * Verifica si FFmpeg ya está disponible en el sistema o en el directorio local de la app
   */
  public static isFfmpegInstalled(): boolean {
    // 1. Verificar si ya se configuró FFMPEG_PATH en el entorno
    const envPath = process.env['FFMPEG_PATH'];

    if (envPath && fs.existsSync(envPath)) {
      return true;
    }

    // 2. Verificar en el directorio de binarios de la aplicación (~/.short-ia/bin/ffmpeg)
    const localFfmpeg = this.getFfmpegPath();

    if (fs.existsSync(localFfmpeg)) {
      try {
        fs.accessSync(localFfmpeg, fs.constants.X_OK);
      } catch {
        try {
          fs.chmodSync(localFfmpeg, 0o755);
        } catch {
          // Ignorar error de chmod en Windows
        }
      }

      process.env['FFMPEG_PATH'] = localFfmpeg;
      logger.info(`[BinaryManager] FFmpeg encontrado en directorio local: ${localFfmpeg}`);

      return true;
    }

    // 3. Verificar si existe en node_modules (vía ffmpeg-static)
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ffmpegStatic = require('ffmpeg-static');
      const resolved = this.resolveUnpackedPath(ffmpegStatic);

      if (resolved) {
        process.env['FFMPEG_PATH'] = resolved;
        logger.info(`[BinaryManager] FFmpeg detectado vía ffmpeg-static: ${resolved}`);

        return true;
      }
    } catch {
      // ffmpeg-static no disponible o no empaquetado
    }

    // 4. Verificar instalaciones completas conocidas (ej. ffmpeg-full en Homebrew con libass)
    const knownFullPaths = [
      '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg',
      '/usr/local/opt/ffmpeg-full/bin/ffmpeg',
    ];

    for (const fullPath of knownFullPaths) {
      if (fs.existsSync(fullPath)) {
        try {
          fs.accessSync(fullPath, fs.constants.X_OK);
          process.env['FFMPEG_PATH'] = fullPath;
          logger.info(`[BinaryManager] FFmpeg-full detectado con soporte extendido (libass): ${fullPath}`);
          return true;
        } catch {}
      }
    }

    // 5. Verificar si está disponible en el PATH global del sistema operativo
    try {
      const checkCmd = process.platform === 'win32' ? 'where ffmpeg' : 'which ffmpeg';
      const systemPath = execSync(checkCmd, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim()
        .split('\n')[0];

      if (systemPath && fs.existsSync(systemPath)) {
        process.env['FFMPEG_PATH'] = systemPath;
        logger.info(`[BinaryManager] FFmpeg detectado en el PATH del sistema: ${systemPath}`);

        return true;
      }
    } catch {
      // No está en el PATH del sistema
    }

    return false;
  }

  /**
   * Verifica si ffprobe ya está disponible en el sistema o en el directorio local de la app
   */
  public static isFfprobeInstalled(): boolean {
    // 1. Verificar si ya se configuró FFPROBE_PATH en el entorno
    const envPath = process.env['FFPROBE_PATH'];
    if (envPath && fs.existsSync(envPath)) {
      return true;
    }

    // 2. Verificar en el directorio de binarios de la aplicación (~/.short-ia/bin/ffprobe)
    const localFfprobe = this.getFfprobePath();

    if (fs.existsSync(localFfprobe)) {
      try {
        fs.accessSync(localFfprobe, fs.constants.X_OK);
      } catch {
        try {
          fs.chmodSync(localFfprobe, 0o755);
        } catch {
          // Ignorar error de chmod en Windows
        }
      }

      process.env['FFPROBE_PATH'] = localFfprobe;
      logger.info(`[BinaryManager] ffprobe encontrado en directorio local: ${localFfprobe}`);

      return true;
    }

    // 3. Verificar si existe en node_modules (vía ffprobe-static)
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ffprobeStatic = require('ffprobe-static');
      const resolved = this.resolveUnpackedPath(ffprobeStatic?.path);

      if (resolved) {
        process.env['FFPROBE_PATH'] = resolved;
        logger.info(`[BinaryManager] ffprobe detectado vía ffprobe-static: ${resolved}`);

        return true;
      }
    } catch {
      // ffprobe-static no disponible
    }

    // 4. Verificar instalaciones completas conocidas (ej. ffprobe de ffmpeg-full en Homebrew)
    const knownFullPaths = [
      '/opt/homebrew/opt/ffmpeg-full/bin/ffprobe',
      '/usr/local/opt/ffmpeg-full/bin/ffprobe',
    ];

    for (const fullPath of knownFullPaths) {
      if (fs.existsSync(fullPath)) {
        try {
          fs.accessSync(fullPath, fs.constants.X_OK);
          process.env['FFPROBE_PATH'] = fullPath;
          logger.info(`[BinaryManager] ffprobe-full detectado con soporte extendido: ${fullPath}`);
          return true;
        } catch {}
      }
    }

    // 5. Verificar si está disponible en el PATH global del sistema operativo
    try {
      const checkCmd = process.platform === 'win32' ? 'where ffprobe' : 'which ffprobe';
      const systemPath = execSync(checkCmd, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim()
        .split('\n')[0];

      if (systemPath && fs.existsSync(systemPath)) {
        process.env['FFPROBE_PATH'] = systemPath;
        logger.info(`[BinaryManager] ffprobe detectado en el PATH del sistema: ${systemPath}`);

        return true;
      }
    } catch {
      // No está en el PATH del sistema
    }

    return false;
  }

  /**
   * Obtiene la clave de plataforma actual para la descarga del binario
   */
  public static getPlatformKey(): string {
    const platform = process.platform;
    const arch = process.arch;

    if (platform === 'darwin') {
      return arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64';
    }

    if (platform === 'win32') {
      return 'win32-x64';
    }

    if (platform === 'linux') {
      return arch === 'arm64' ? 'linux-arm64' : 'linux-x64';
    }

    throw new Error(`Plataforma no soportada para descarga automática: ${platform}-${arch}`);
  }

  /**
   * Obtiene la URL de descarga para la plataforma actual
   */
  public static getDownloadUrl(): string {
    const key = this.getPlatformKey();

    return `${BASE_DOWNLOAD_URL}/ffmpeg-${key}.gz`;
  }

  /**
   * Descarga y descomprime el binario de FFmpeg con reporte de progreso
   */
  public static async downloadAndInstallFfmpeg(
    onProgress?: (progress: DownloadProgress) => void,
  ): Promise<string> {
    const targetPath = this.getFfmpegPath();
    const downloadUrl = this.getDownloadUrl();
    const tempGzPath = `${targetPath}.download.gz`;

    logger.info(`[BinaryManager] Starting download of FFmpeg from ${downloadUrl}...`);

    if (onProgress) {
      onProgress({
        percent: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        speed: '0 KB/s',
        status: 'Connecting to download server...',
      });
    }

    const response = await axios({
      method: 'GET',
      url: downloadUrl,
      responseType: 'stream',
      timeout: 30000,
    });

    const totalBytes = parseInt(String(response.headers['content-length'] ?? '0'), 10);
    let downloadedBytes = 0;
    let lastTime = Date.now();
    let lastBytes = 0;
    let speedStr = '0 KB/s';

    const fileStream = fs.createWriteStream(tempGzPath);

    await new Promise<void>((resolve, reject) => {
      response.data.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        const now = Date.now();
        const delta = (now - lastTime) / 1000;

        if (delta >= 0.5) {
          const bytesPerSec = (downloadedBytes - lastBytes) / delta;
          if (bytesPerSec > 1024 * 1024) {
            speedStr = `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
          } else {
            speedStr = `${(bytesPerSec / 1024).toFixed(0)} KB/s`;
          }
          lastTime = now;
          lastBytes = downloadedBytes;

          if (onProgress) {
            const percent =
              totalBytes > 0 ? Math.min(95, Math.round((downloadedBytes / totalBytes) * 90)) : 50;
            onProgress({
              percent,
              downloadedBytes,
              totalBytes,
              speed: speedStr,
              status: `Downloading video engine (${(downloadedBytes / (1024 * 1024)).toFixed(1)} MB${totalBytes > 0 ? ` / ${(totalBytes / (1024 * 1024)).toFixed(1)} MB` : ''})...`,
            });
          }
        }
      });

      response.data.pipe(fileStream);

      fileStream.on('finish', () => resolve());
      fileStream.on('error', (err) => reject(err));
      response.data.on('error', (err: any) => reject(err));
    });

    if (onProgress) {
      onProgress({
        percent: 92,
        downloadedBytes,
        totalBytes,
        speed: speedStr,
        status: 'Decompressing and installing video binaries...',
      });
    }

    // Descomprimir el archivo .gz al binario final
    await new Promise<void>((resolve, reject) => {
      const readGz = fs.createReadStream(tempGzPath);
      const gunzip = zlib.createGunzip();
      const outFfmpeg = fs.createWriteStream(targetPath, { mode: 0o755 });

      readGz.pipe(gunzip).pipe(outFfmpeg);

      outFfmpeg.on('finish', () => {
        try {
          fs.unlinkSync(tempGzPath);
        } catch {
          // Ignorar error al borrar archivo temporal
        }
        resolve();
      });

      gunzip.on('error', (err) => reject(err));
      readGz.on('error', (err) => reject(err));
      outFfmpeg.on('error', (err) => reject(err));
    });

    // Asegurar permisos de ejecución en macOS / Linux
    if (process.platform !== 'win32') {
      try {
        fs.chmodSync(targetPath, 0o755);
      } catch (err) {
        logger.warn(`[BinaryManager] Could not apply chmod to ${targetPath}:`, err);
      }
    }

    process.env['FFMPEG_PATH'] = targetPath;
    logger.info(`[BinaryManager] FFmpeg installed successfully at: ${targetPath}`);

    if (onProgress) {
      onProgress({
        percent: 100,
        downloadedBytes: totalBytes || downloadedBytes,
        totalBytes: totalBytes || downloadedBytes,
        speed: speedStr,
        status: 'Installation completed! Launching Short-IA Studio...',
      });
    }

    return targetPath;
  }
}
