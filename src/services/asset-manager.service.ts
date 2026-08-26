import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';
import {
  getTempDir,
  getUserCatalogsDir,
  getUserResourcesDir,
  getUserVoicesDir,
} from '../utils/paths';
import { DownloadProgress } from './binary-manager.service';

export const DEFAULT_ASSETS_VERSION = '1.0.0';
export const DEFAULT_ASSETS_DOWNLOAD_URL =
  process.env['VOICE_ASSETS_URL'] ||
  'https://releases.experimentarium.dev/api/updates/short-ia/voices-pack.zip';

export class AssetManagerService {
  /**
   * Obtiene la ruta del archivo de versión local de assets
   */
  public static getAssetsVersionPath(): string {
    return path.join(getUserResourcesDir(), '.assets_version');
  }

  /**
   * Verifica si los assets multimedia (audios de voces y catálogos) están instalados localmente
   */
  public static areAssetsInstalled(): boolean {
    const voicesDir = getUserVoicesDir();
    const versionFile = this.getAssetsVersionPath();

    // 1. Si existe el archivo de versión y el directorio de voces contiene carpetas/archivos
    if (fs.existsSync(versionFile) && fs.existsSync(voicesDir)) {
      try {
        const entries = fs.readdirSync(voicesDir);
        if (entries.length > 0) {
          return true;
        }
      } catch {
        // Fallback
      }
    }

    // 2. Si existen en public/audio/voices
    const publicVoicesDir = path.resolve(__dirname, '../../public/audio/voices');
    if (fs.existsSync(publicVoicesDir)) {
      try {
        const subdirs = fs.readdirSync(publicVoicesDir);

        if (subdirs.length > 0) {
          logger.info(
            `[AssetManager] Assets detectados en directorio público de la app: ${publicVoicesDir}`,
          );
          this.copyBundledAssetsToUserData(publicVoicesDir);

          return true;
        }
      } catch {
        // Ignorar
      }
    }

    return false;
  }

  /**
   * Copia los assets embebidos locales al directorio del usuario si están disponibles
   */
  private static copyBundledAssetsToUserData(sourceDir: string): void {
    try {
      const targetVoicesDir = getUserVoicesDir();
      this.copyDirRecursive(sourceDir, targetVoicesDir);

      // Copiar catálogos si existen en shared/data
      const sharedDataDir = path.resolve(__dirname, '../shared/data');

      if (fs.existsSync(sharedDataDir)) {
        const targetCatalogsDir = getUserCatalogsDir();
        this.copyDirRecursive(sharedDataDir, targetCatalogsDir);
      }

      fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_ASSETS_VERSION, 'utf-8');
      logger.info('[AssetManager] Assets sincronizados al directorio de datos del usuario.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn(`[AssetManager] No se pudieron copiar assets locales: ${msg}`);
    }
  }

  /**
   * Copia recursiva de un directorio a otro
   */
  private static copyDirRecursive(src: string, dest: string): void {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }

    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);

      if (entry.isDirectory()) {
        this.copyDirRecursive(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  /**
   * Descarga y extrae el paquete de assets de audio y datos con reporte de progreso
   */
  public static async downloadAndInstallAssets(
    onProgress?: (progress: DownloadProgress) => void,
  ): Promise<boolean> {
    const downloadUrl = DEFAULT_ASSETS_DOWNLOAD_URL;
    const tempZipPath = path.join(getTempDir(), `voices-pack-${Date.now()}.zip`);
    const targetDir = getUserResourcesDir();

    logger.info(`[AssetManager] Iniciando descarga de assets de voces desde ${downloadUrl}...`);

    if (onProgress) {
      onProgress({
        percent: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        speed: '0 KB/s',
        status: 'Conectando con el servidor de recursos...',
      });
    }

    try {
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

      const fileStream = fs.createWriteStream(tempZipPath);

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
                status: `Descargando paquete de voces (${(downloadedBytes / (1024 * 1024)).toFixed(1)} MB${
                  totalBytes > 0 ? ` / ${(totalBytes / (1024 * 1024)).toFixed(1)} MB` : ''
                })...`,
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
          percent: 95,
          downloadedBytes,
          totalBytes,
          speed: speedStr,
          status: 'Extrayendo catálogo y audios de voces...',
        });
      }

      // Extraer archivo ZIP con adm-zip
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(tempZipPath);
      zip.extractAllTo(targetDir, true);

      // Guardar versión
      fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_ASSETS_VERSION, 'utf-8');

      // Limpiar archivo temporal
      try {
        fs.unlinkSync(tempZipPath);
      } catch {
        // Ignorar
      }

      if (onProgress) {
        onProgress({
          percent: 100,
          downloadedBytes,
          totalBytes,
          speed: '',
          status: 'Voces y catálogos instalados con éxito.',
        });
      }

      logger.info('[AssetManager] Paquete de assets instalado exitosamente en resources.');

      return true;
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      logger.error(`[AssetManager] Error descargando paquete de assets: ${errMsg}`);

      // Si falla la descarga remota y existen assets embebidos en el paquete, intentar fallback local
      const publicVoicesDir = path.resolve(__dirname, '../../public/audio/voices');
      if (fs.existsSync(publicVoicesDir)) {
        logger.info('[AssetManager] Aplicando fallback con assets embebidos locales...');
        this.copyBundledAssetsToUserData(publicVoicesDir);

        return true;
      }

      throw error;
    }
  }
}
