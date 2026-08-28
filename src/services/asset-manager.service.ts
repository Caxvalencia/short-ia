import { ConfigKey } from '@short-ia/shared';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { settingsRepository } from '../db/repository';
import { decryptText } from '../utils/encryption';
import { logger } from '../utils/logger';
import {
  getTempDir,
  getUserCatalogsDir,
  getUserExtensionDir,
  getUserResourcesDir,
  getUserVoicesDir,
} from '../utils/paths';
import { DownloadProgress } from './binary-manager.service';

export const DEFAULT_RESOURCES_VERSION = '1.0.0';

export const getResourcesDownloadUrl = (): string =>
  process.env['RESOURCES_DOWNLOAD_URL'] ||
  'https://releases.experimentarium.dev/api/updates/short-ia/resources-pack.zip';

export class AssetManagerService {
  /**
   * Returns the path to the local resources version file
   */
  public static getAssetsVersionPath(): string {
    return path.join(getUserResourcesDir(), '.resources_version');
  }

  /**
   * Checks if required app resources (voice samples, data catalogs, extension) are installed
   */
  public static areAssetsInstalled(): boolean {
    const voicesDir = getUserVoicesDir();
    const versionFile = this.getAssetsVersionPath();
    const legacyVersionFile = path.join(getUserResourcesDir(), '.assets_version');

    // 1. Check if version file and voice directory exist with content
    if (
      (fs.existsSync(versionFile) || fs.existsSync(legacyVersionFile)) &&
      fs.existsSync(voicesDir)
    ) {
      try {
        const entries = fs.readdirSync(voicesDir);

        if (entries.length > 0) {
          return true;
        }
      } catch {
        // Fallback
      }
    }

    // 2. Check if assets exist in public/audio/voices in project root
    const candidates = [
      path.resolve(process.cwd(), 'public/audio/voices'),
      path.resolve(__dirname, '../../public/audio/voices'),
      path.resolve(__dirname, '../../../public/audio/voices'),
    ];

    for (const path of candidates) {
      if (fs.existsSync(path)) {
        try {
          const subdirs = fs.readdirSync(path);

          if (subdirs.length > 0) {
            logger.info(`[AssetManager] Local resources detected at: ${path}`);
            this.copyBundledAssetsToUserData(path);

            return true;
          }
        } catch {
          // Ignore
        }
      }
    }

    // 3. Check if local resources package exists in dist/
    const localZipCandidates = [
      path.resolve(process.cwd(), 'dist/resources-pack.zip'),
      path.resolve(process.cwd(), 'dist/voices-pack.zip'),
      path.resolve(__dirname, '../../dist/resources-pack.zip'),
      path.resolve(__dirname, '../../dist/voices-pack.zip'),
      path.resolve(__dirname, '../../../dist/resources-pack.zip'),
      path.resolve(__dirname, '../../../dist/voices-pack.zip'),
    ];

    for (const zipPath of localZipCandidates) {
      if (fs.existsSync(zipPath)) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const AdmZip = require('adm-zip');

          const zip = new AdmZip(zipPath);
          zip.extractAllTo(getUserResourcesDir(), true);
          fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_RESOURCES_VERSION, 'utf-8');
          logger.info(`[AssetManager] Local resources successfully extracted from ${zipPath}`);

          return true;
        } catch {
          // Ignore
        }
      }
    }

    return false;
  }

  /**
   * Copies bundled assets to user data directory if available
   */
  private static copyBundledAssetsToUserData(sourceDir: string): void {
    try {
      const targetVoicesDir = getUserVoicesDir();
      this.copyDirRecursive(sourceDir, targetVoicesDir);

      // Copy catalogs if present in shared/data
      const sharedDataCandidates = [
        path.resolve(process.cwd(), 'src/shared/data'),
        path.resolve(__dirname, '../shared/data'),
        path.resolve(__dirname, '../../src/shared/data'),
      ];

      for (const sharedDataDir of sharedDataCandidates) {
        if (fs.existsSync(sharedDataDir)) {
          const targetCatalogsDir = getUserCatalogsDir();
          this.copyDirRecursive(sharedDataDir, targetCatalogsDir);

          break;
        }
      }

      // Copy extension if present in dist/extension
      const extCandidates = [
        path.resolve(process.cwd(), 'dist/extension'),
        path.resolve(__dirname, '../../dist/extension'),
        path.resolve(__dirname, '../../../dist/extension'),
      ];

      for (const extDir of extCandidates) {
        if (fs.existsSync(extDir)) {
          const targetExtDir = getUserExtensionDir();
          this.copyDirRecursive(extDir, targetExtDir);

          break;
        }
      }

      fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_RESOURCES_VERSION, 'utf-8');
      logger.info('[AssetManager] Resources synchronized to user data directory.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn(`[AssetManager] Could not copy local resources: ${msg}`);
    }
  }

  /**
   * Recursive directory copy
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
   * Downloads and installs the unified resources package (voices, data catalogs, extension)
   */
  public static async downloadAndInstallAssets(
    onProgress?: (progress: DownloadProgress) => void,
  ): Promise<boolean> {
    const downloadUrl = getResourcesDownloadUrl();
    const tempZipPath = path.join(getTempDir(), `resources-pack-${Date.now()}.zip`);
    const targetDir = getUserResourcesDir();

    logger.info(`[AssetManager] Starting download of resources package from ${downloadUrl}...`);

    if (onProgress) {
      onProgress({
        percent: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        speed: '0 KB/s',
        status: 'Connecting to resources server...',
      });
    }

    let licenseKey = '';
    try {
      const rawKey = settingsRepository.getSetting(ConfigKey.GUMROAD_LICENSE_KEY);

      if (rawKey?.value) {
        licenseKey = decryptText(rawKey.value);
      }
    } catch {
      // Ignore
    }

    const headers: Record<string, string> = {};
    if (licenseKey) {
      headers['x-license-key'] = licenseKey;
    }

    try {
      const response = await axios({
        method: 'GET',
        url: downloadUrl,
        headers,
        responseType: 'stream',
        timeout: 30000,
        validateStatus: (status) => status >= 200 && status < 300,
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
                status: `Downloading resources (${(downloadedBytes / (1024 * 1024)).toFixed(1)} MB${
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
          status: 'Extracting voice previews, catalogs and extension...',
        });
      }

      // Extract ZIP archive with adm-zip
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(tempZipPath);
      zip.extractAllTo(targetDir, true);

      // Write resources version
      fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_RESOURCES_VERSION, 'utf-8');

      // Clean up temp file
      try {
        fs.unlinkSync(tempZipPath);
      } catch {
        // Ignore
      }

      if (onProgress) {
        onProgress({
          percent: 100,
          downloadedBytes,
          totalBytes,
          speed: '',
          status: 'Resources installed successfully.',
        });
      }

      logger.info('[AssetManager] Resources package installed successfully.');

      return true;
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      logger.error(`[AssetManager] Error downloading resources package: ${errMsg}`);

      // Try fallback from local dist/resources-pack.zip candidates
      const localZipCandidates = [
        path.resolve(process.cwd(), 'dist/resources-pack.zip'),
        path.resolve(__dirname, '../../dist/resources-pack.zip'),
        path.resolve(__dirname, '../../../dist/resources-pack.zip'),
      ];

      for (const localZip of localZipCandidates) {
        if (fs.existsSync(localZip)) {
          logger.info(`[AssetManager] Applying fallback from local archive: ${localZip}`);
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const AdmZip = require('adm-zip');
          const zip = new AdmZip(localZip);
          zip.extractAllTo(targetDir, true);
          fs.writeFileSync(this.getAssetsVersionPath(), DEFAULT_RESOURCES_VERSION, 'utf-8');

          if (onProgress) {
            onProgress({
              percent: 100,
              downloadedBytes: 0,
              totalBytes: 0,
              speed: '',
              status: 'Local resources extracted successfully.',
            });
          }

          return true;
        }
      }

      // Try fallback from local bundled public/audio/voices
      const publicVoicesCandidates = [
        path.resolve(process.cwd(), 'public/audio/voices'),
        path.resolve(__dirname, '../../public/audio/voices'),
        path.resolve(__dirname, '../../../public/audio/voices'),
      ];

      for (const publicVoicesDir of publicVoicesCandidates) {
        if (fs.existsSync(publicVoicesDir)) {
          logger.info(
            `[AssetManager] Applying fallback from local bundled resources: ${publicVoicesDir}`,
          );
          this.copyBundledAssetsToUserData(publicVoicesDir);

          if (onProgress) {
            onProgress({
              percent: 100,
              downloadedBytes: 0,
              totalBytes: 0,
              speed: '',
              status: 'Local resources synchronized successfully.',
            });
          }

          return true;
        }
      }

      throw error;
    }
  }
}
