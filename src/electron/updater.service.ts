import { ConfigKey } from '@short-ia/shared';
import { app } from 'electron';
import { autoUpdater, ProgressInfo, UpdateInfo } from 'electron-updater';
import { settingsRepository } from '../db/repository';
import { decryptText } from '../utils/encryption';
import { logger } from '../utils/logger';

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion?: string;
  updateInfo?: UpdateInfo;
  error?: string;
}

export class UpdaterService {
  private static isInitialized = false;
  private static isDownloaded = false;
  private static currentUpdateInfo: UpdateInfo | null = null;

  public static getLicenseKey(): string | undefined {
    try {
      const rawKey = settingsRepository.getSetting(ConfigKey.GUMROAD_LICENSE_KEY);

      return rawKey?.value ? decryptText(rawKey.value) : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Inicializa la configuración de autoUpdater con la URL privada del VPS y el header de licencia.
   */
  public static configure(updateUrl = 'https://releases.experimentarium.dev/api/updates/short-ia') {
    const licenseKey = this.getLicenseKey() || '';

    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;

    try {
      autoUpdater.setFeedURL({
        provider: 'generic',
        url: updateUrl,
        requestHeaders: {
          'x-license-key': licenseKey,
        },
      });

      this.isInitialized = true;
      logger.info(`[UpdaterService] Feed URL configured: ${updateUrl}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error(`[UpdaterService] Error configuring feed URL: ${msg}`);
    }
  }

  /**
   * Consulta si existe una nueva versión disponible en el servidor privado.
   */
  public static async checkForUpdates(onLog?: (msg: string) => void): Promise<UpdateCheckResult> {
    const currentVersion = app.getVersion();

    // No ejecutar chequeo en modo desarrollo sin empaquetar a menos que se fuerce
    if (!app.isPackaged && process.env['FORCE_UPDATE_CHECK'] !== 'true') {
      onLog?.(`[Updater] Development mode detected (v${currentVersion}). Skipping auto-updater.`);

      return {
        hasUpdate: false,
        currentVersion,
      };
    }

    this.configure();

    return new Promise((resolve) => {
      onLog?.(`[Updater] Looking for updates on the private server...`);

      const onUpdateAvailable = (info: UpdateInfo) => {
        cleanup();
        this.currentUpdateInfo = info;

        onLog?.(`[Updater] New version found: v${info.version}! (Current: v${currentVersion})`);

        resolve({
          hasUpdate: true,
          currentVersion,
          latestVersion: info.version,
          updateInfo: info,
        });
      };

      const onUpdateNotAvailable = (info: UpdateInfo) => {
        cleanup();
        onLog?.(`[Updater] Application is up to date (v${currentVersion}).`);
        resolve({
          hasUpdate: false,
          currentVersion,
          latestVersion: info?.version || currentVersion,
        });
      };

      const onError = (error: Error) => {
        cleanup();
        const errorMsg = error?.message || String(error);
        onLog?.(`[Updater] Failed to check for updates: ${errorMsg}`);
        logger.warn(`[UpdaterService] Error checking for updates: ${errorMsg}`);
        resolve({
          hasUpdate: false,
          currentVersion,
          error: errorMsg,
        });
      };

      const cleanup = () => {
        autoUpdater.removeListener('update-available', onUpdateAvailable);
        autoUpdater.removeListener('update-not-available', onUpdateNotAvailable);
        autoUpdater.removeListener('error', onError);
      };

      autoUpdater.once('update-available', onUpdateAvailable);
      autoUpdater.once('update-not-available', onUpdateNotAvailable);
      autoUpdater.once('error', onError);

      autoUpdater.checkForUpdates().catch((err: unknown) => {
        cleanup();
        const msg = err instanceof Error ? err.message : String(err);
        onLog?.(`[Updater] Error in checkForUpdates: ${msg}`);
        resolve({
          hasUpdate: false,
          currentVersion,
          error: msg,
        });
      });
    });
  }

  /**
   * Descarga la actualización encontrada reportando el progreso en tiempo real.
   */
  public static async downloadUpdate(
    onProgress?: (data: { percent: number; speed?: string; status: string }) => void,
    onLog?: (msg: string) => void,
  ): Promise<{ success: boolean; error?: string }> {
    return new Promise((resolve) => {
      onLog?.(`[Updater] Starting update download...`);

      const onDownloadProgress = (progress: ProgressInfo) => {
        const percent = Math.round(progress.percent || 0);
        const bytesPerSec = progress.bytesPerSecond || 0;
        const speedMb = (bytesPerSec / (1024 * 1024)).toFixed(2);
        const speedText = `${speedMb} MB/s`;

        onProgress?.({
          percent,
          speed: speedText,
          status: `Downloading update: ${percent}%`,
        });

        onLog?.(
          `[Updater] Downloaded: ${percent}% (${(progress.transferred / (1024 * 1024)).toFixed(1)}MB / ${(progress.total / (1024 * 1024)).toFixed(1)}MB) at ${speedText}`,
        );
      };

      const onUpdateDownloaded = (info: UpdateInfo) => {
        cleanup();
        this.isDownloaded = true;
        onLog?.(`[Updater] Update v${info.version} downloaded and validated successfully.`);
        onProgress?.({
          percent: 100,
          speed: '',
          status: 'Download complete. Preparing installation...',
        });
        resolve({ success: true });
      };

      const onError = (error: Error) => {
        cleanup();
        const errorMsg = error?.message || String(error);
        onLog?.(`[Updater] Error during download: ${errorMsg}`);
        resolve({ success: false, error: errorMsg });
      };

      const cleanup = () => {
        autoUpdater.removeListener('download-progress', onDownloadProgress);
        autoUpdater.removeListener('update-downloaded', onUpdateDownloaded);
        autoUpdater.removeListener('error', onError);
      };

      autoUpdater.on('download-progress', onDownloadProgress);
      autoUpdater.once('update-downloaded', onUpdateDownloaded);
      autoUpdater.once('error', onError);

      autoUpdater.downloadUpdate().catch((err: unknown) => {
        cleanup();
        const msg = err instanceof Error ? err.message : String(err);
        onLog?.(`[Updater] Error in downloadUpdate: ${msg}`);
        resolve({ success: false, error: msg });
      });
    });
  }

  /**
   * Reinicia la aplicación e instala la actualización descargada.
   */
  public static quitAndInstall() {
    if (this.isDownloaded) {
      logger.info('[UpdaterService] Restarting application to install update...');
      autoUpdater.quitAndInstall(false, true);
    }
  }
}
