import dotenv from 'dotenv';
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  Menu,
  safeStorage,
  session,
  shell,
  systemPreferences,
} from 'electron';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { AssetManagerService } from '../services/asset-manager.service';
import { BinaryManagerService } from '../services/binary-manager.service';
import { i18nBackend } from '../services/i18n.service';
import { LicenseService } from '../services/license.service';
import { logger } from '../utils/logger';
import { UpdaterService } from './updater.service';

// Cargar variables de entorno .env con soporte para app empaquetada y desarrollo
function loadEnvironment(): void {
  const candidates = [
    // 1. Directorio de recursos de la app empaquetada (process.resourcesPath/.env)
    process.resourcesPath ? path.join(process.resourcesPath, '.env') : null,
    // 2. Directorio userData del usuario (~/Library/Application Support/.../.env o AppData)
    (() => {
      try {
        return path.join(app.getPath('userData'), '.env');
      } catch {
        return null;
      }
    })(),
    // 3. Raíz de la app empaquetada o compilada
    (() => {
      try {
        return path.join(app.getAppPath(), '.env');
      } catch {
        return null;
      }
    })(),
    // 4. Raíz del proyecto en desarrollo (process.cwd())
    path.resolve(process.cwd(), '.env'),
    // 5. Relativo al directorio actual (__dirname)
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
  ].filter((p): p is string => Boolean(p));

  let loaded = false;

  for (const envPath of candidates) {
    try {
      if (fs.existsSync(envPath)) {
        const result = dotenv.config({ path: envPath, override: true });

        if (!result.error) {
          console.log(`[Electron] Variables de entorno cargadas con éxito desde: ${envPath}`);
          loaded = true;
          break;
        }
      }
    } catch {
      // Continuar al siguiente candidato
    }
  }

  if (!loaded) {
    console.log(
      '[Electron] No se encontró archivo .env físico, usando variables del sistema y fallbacks por defecto.',
    );
  }
}

loadEnvironment();

// ── IPC Handler para portapapeles nativo ──
ipcMain.handle('desktop:copy-to-clipboard', (_event: unknown, text: string) => {
  if (typeof text === 'string') {
    clipboard.writeText(text);

    return { success: true };
  }

  return { success: false, error: 'Invalid text' };
});

// ── IPC Handler para autenticación biométrica/sistema (Touch ID / Windows Hello) ──
ipcMain.handle('desktop:prompt-biometrics', async (_event: unknown, reason?: string) => {
  if (process.platform === 'darwin') {
    try {
      if (systemPreferences.canPromptTouchID()) {
        await systemPreferences.promptTouchID(
          reason || i18nBackend.t('electron.biometrics.prompt'),
        );

        return { success: true };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);

      return {
        success: false,
        error: msg || i18nBackend.t('electron.biometrics.authCancelled'),
      };
    }
  }

  // Fallback para plataformas sin Touch ID o entornos no-darwin
  return { success: true, fallback: true };
});

// createRequire basado en el archivo compilado para resolver módulos correctamente
const projectRequire = createRequire(__filename);

// Configurar nombre de la aplicación
const appName = 'Short-IA Studio';
app.setName(appName);

// Configurar FFMPEG_PATH y FFPROBE_PATH automáticamente si ya existen localmente
BinaryManagerService.isFfmpegInstalled();
BinaryManagerService.isFfprobeInstalled();

let mainWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;
const DEFAULT_PORT = 3030;
let activeServerPort = DEFAULT_PORT;

function createMenu() {
  const isDev = !app.isPackaged;

  const viewSubmenu: Electron.MenuItemConstructorOptions[] = [];

  if (isDev) {
    viewSubmenu.push(
      { role: 'reload', label: i18nBackend.t('electron.menu.reload') },
      { role: 'forceReload', label: i18nBackend.t('electron.menu.forceReload') },
      { role: 'toggleDevTools', label: i18nBackend.t('electron.menu.devTools') },
      { type: 'separator' },
    );
  }

  viewSubmenu.push(
    { role: 'resetZoom', label: i18nBackend.t('electron.menu.resetZoom') },
    { role: 'zoomIn', label: i18nBackend.t('electron.menu.zoomIn') },
    { role: 'zoomOut', label: i18nBackend.t('electron.menu.zoomOut') },
    { type: 'separator' },
    { role: 'togglefullscreen', label: i18nBackend.t('electron.menu.fullScreen') },
  );

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: appName,
      submenu: [
        { role: 'about', label: i18nBackend.t('electron.menu.about', { appName }) },
        { type: 'separator' },
        { role: 'hide', label: i18nBackend.t('electron.menu.hide') },
        { role: 'hideOthers', label: i18nBackend.t('electron.menu.hideOthers') },
        { role: 'unhide', label: i18nBackend.t('electron.menu.unhide') },
        { type: 'separator' },
        { role: 'quit', label: i18nBackend.t('electron.menu.quit') },
      ],
    },
    {
      label: i18nBackend.t('electron.menu.edit'),
      submenu: [
        { role: 'undo', label: i18nBackend.t('electron.menu.undo') },
        { role: 'redo', label: i18nBackend.t('electron.menu.redo') },
        { type: 'separator' },
        { role: 'cut', label: i18nBackend.t('electron.menu.cut') },
        { role: 'copy', label: i18nBackend.t('electron.menu.copy') },
        { role: 'paste', label: i18nBackend.t('electron.menu.paste') },
        { role: 'selectAll', label: i18nBackend.t('electron.menu.selectAll') },
      ],
    },
    {
      label: i18nBackend.t('electron.menu.view'),
      submenu: viewSubmenu,
    },
    {
      label: i18nBackend.t('electron.menu.window'),
      submenu: [
        { role: 'minimize', label: i18nBackend.t('electron.menu.minimize') },
        { role: 'zoom', label: i18nBackend.t('electron.menu.zoom') },
        { type: 'separator' },
        { role: 'front', label: i18nBackend.t('electron.menu.bringToFront') },
      ],
    },
    {
      label: i18nBackend.t('electron.menu.help'),
      submenu: [
        {
          label: i18nBackend.t('electron.menu.aboutApp', { appName }),
          click: async () => {
            if (mainWindow) {
              await dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: appName,
                message: appName,
                detail: i18nBackend.t('electron.dialogs.aboutDetail'),
              });
            }
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar', 'public', 'favicon.ico')
    : path.resolve(process.cwd(), 'public', 'favicon.ico');

  const preloadPath = path.join(__dirname, 'preload.js');

  console.log('[Electron] Creando ventana. preloadPath:', preloadPath);
  console.log('[Electron] activeServerPort:', activeServerPort);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 960,
    minHeight: 680,
    title: appName,
    icon: iconPath,
    show: true,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error(`[Electron] did-fail-load: ${code} ${desc}`);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Electron] did-finish-load OK');
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    console.error('[Electron] render-process-gone:', details.reason, details.exitCode);
  });

  // Prevenir navegación fuera del origen local permitido
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    try {
      const parsed = new URL(navigationUrl);

      if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
        event.preventDefault();
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          void shell.openExternal(navigationUrl);
        }
      }
    } catch {
      event.preventDefault();
    }
  });

  // Abrir enlaces externos (p. ej. OAuth de Youtube) en el navegador predeterminado del sistema y denegar popup windows no autorizadas
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);

      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {
      // URL inválida ignorada
    }

    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Reintentar loadURL hasta que el backend esté disponible
  let attempts = 0;
  const tryLoadUrl = () => {
    const targetUrl = `http://localhost:${activeServerPort}`;

    attempts++;
    console.log(`[Electron] loadURL intento ${attempts}: ${targetUrl}`);

    mainWindow
      ?.loadURL(targetUrl)
      .then(() => {
        console.log('[Electron] loadURL exitoso en intento', attempts);
      })
      .catch((err: unknown) => {
        console.log(`[Electron] loadURL falló: ${String(err)}`);

        if (attempts < 40) {
          setTimeout(tryLoadUrl, 500);
        } else {
          console.error('[Electron] No se pudo cargar la app después de 40 intentos.');
        }
      });
  };

  tryLoadUrl();
}

// Iniciar Express Server
function startBackend() {
  try {
    const indexPath = path.join(__dirname, '..', 'index.js');

    console.log('[Electron] Cargando backend desde:', indexPath);
    projectRequire(indexPath);
    console.log('[Electron] Backend cargado.');

    // Leer el puerto que Express asignó
    setTimeout(() => {
      const envPort = process.env['PORT'];

      if (envPort) {
        activeServerPort = parseInt(envPort, 10);
        console.log(`[Electron] Puerto del backend detectado: ${activeServerPort}`);
      }
    }, 2000);
  } catch (err: unknown) {
    const errorMsg = (err as { code?: string; message?: string })?.message ?? String(err);

    if (errorMsg.includes('EADDRINUSE')) {
      console.log('[Electron] Puerto ya en uso - backend ya activo.');
    } else {
      console.error('[Electron] Error al iniciar backend:', errorMsg);
    }
  }
}

function createSplashWindow() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar', 'public', 'favicon.ico')
    : path.resolve(process.cwd(), 'public', 'favicon.ico');

  const preloadPath = path.join(__dirname, 'preload.js');
  const splashPath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar', 'dist', 'electron', 'splash.html')
    : path.resolve(process.cwd(), 'src/electron/splash.html');

  splashWindow = new BrowserWindow({
    width: 520,
    height: 600,
    resizable: false,
    maximizable: false,
    minimizable: true,
    autoHideMenuBar: true,
    title: `${appName} - Setup`,
    icon: iconPath,
    show: true,
    center: true,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
  });

  splashWindow.setMenu(null);
  splashWindow.loadFile(splashPath);

  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

app.whenReady().then(() => {
  console.log('[Electron] App lista.');

  // Bloquear solicitudes de permisos no explícitos (cámara, micro, geolocalización, etc.)
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  createMenu();
  // Iniciar siempre mostrando Splash Screen para verificación de licencia, updates y binarios
  createSplashWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      if (mainWindow) {
        createWindow();
      } else {
        createSplashWindow();
      }
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ── IPC Handlers Nativo ──

ipcMain.handle('desktop:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('desktop:select-output-folder', async () => {
  if (!mainWindow) {
    return null;
  }

  const result = await dialog.showOpenDialog(mainWindow, {
    title: i18nBackend.t('electron.dialogs.selectOutputFolder'),
    properties: ['openDirectory', 'createDirectory'],
  });

  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('desktop:reload-menu', () => {
  createMenu();

  return { ok: true };
});

ipcMain.handle('desktop:open-path', async (_event: unknown, targetPath: string) => {
  if (!targetPath) {
    return { ok: false, error: 'Ruta vacía' };
  }

  const error = await shell.openPath(targetPath);

  return error ? { ok: false, error } : { ok: true };
});

ipcMain.handle('desktop:show-item-in-folder', async (_event: unknown, targetPath: string) => {
  if (!targetPath) {
    return { ok: false, error: 'Ruta vacía' };
  }

  shell.showItemInFolder(targetPath);

  return { ok: true };
});

ipcMain.handle('desktop:open-external', async (_event: unknown, targetUrl: string) => {
  if (!targetUrl) {
    return { ok: false, error: 'URL vacía' };
  }

  try {
    const parsed = new URL(targetUrl);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        ok: false,
        error: 'Protocolo no permitido. Solo se permiten URLs http:// o https://',
      };
    }

    await shell.openExternal(targetUrl);

    return { ok: true };
  } catch {
    return { ok: false, error: 'URL inválida' };
  }
});

ipcMain.handle('desktop:extract-extension', async () => {
  try {
    const fs = require('fs');
    const path = require('path');
    const { getAppBaseDir, getUserExtensionDir } = require('../utils/paths');
    const userExtDir = getUserExtensionDir();
    const targetDir = path.join(getAppBaseDir(), 'extension');
    const rootDir = path.resolve(__dirname, '../..');
    const distZip = path.join(rootDir, 'dist', 'short-ia-extension.zip');
    const distExtDir = path.join(rootDir, 'dist', 'extension');

    // 1. Si ya existe en el directorio de recursos del usuario
    if (fs.existsSync(path.join(userExtDir, 'manifest.json'))) {
      await shell.openPath(userExtDir);

      return { ok: true, path: userExtDir };
    }

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const extraZip = process.resourcesPath
      ? path.join(process.resourcesPath, 'short-ia-extension.zip')
      : null;
    const extraExtDir = process.resourcesPath
      ? path.join(process.resourcesPath, 'extension')
      : null;

    if (fs.existsSync(distExtDir)) {
      const copyDir = (src: string, dest: string) => {
        if (!fs.existsSync(dest)) {
          fs.mkdirSync(dest, { recursive: true });
        }

        for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
          const s = path.join(src, entry.name);
          const d = path.join(dest, entry.name);

          if (entry.isDirectory()) {
            copyDir(s, d);
          } else {
            fs.copyFileSync(s, d);
          }
        }
      };

      copyDir(distExtDir, targetDir);
    } else if (extraExtDir && fs.existsSync(extraExtDir)) {
      const copyDir = (src: string, dest: string) => {
        if (!fs.existsSync(dest)) {
          fs.mkdirSync(dest, { recursive: true });
        }

        for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
          const s = path.join(src, entry.name);
          const d = path.join(dest, entry.name);

          if (entry.isDirectory()) {
            copyDir(s, d);
          } else {
            fs.copyFileSync(s, d);
          }
        }
      };

      copyDir(extraExtDir, targetDir);
    } else if (fs.existsSync(distZip)) {
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(distZip);

      zip.extractAllTo(targetDir, true);
    } else if (extraZip && fs.existsSync(extraZip)) {
      const AdmZip = require('adm-zip');
      const zip = new AdmZip(extraZip);

      zip.extractAllTo(targetDir, true);
    }

    await shell.openPath(targetDir);

    return { ok: true, path: targetDir };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);

    return { ok: false, error: msg };
  }
});

// ── IPC Handlers para almacenamiento seguro de credenciales ──────
ipcMain.handle('secure-store-set', (_event: unknown, key: string, value: string) => {
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(value);

    return encrypted.toString('base64');
  }

  return value;
});

ipcMain.handle('secure-store-get', (_event: unknown, _key: string, encryptedBase64: string) => {
  if (safeStorage.isEncryptionAvailable()) {
    try {
      const buffer = Buffer.from(encryptedBase64, 'base64');

      return safeStorage.decryptString(buffer);
    } catch {
      return '';
    }
  }

  return encryptedBase64;
});

// ── IPC Handlers para Bootstrap, Actualizaciones y Licencias ──────
ipcMain.handle('bootstrap:check-status', async () => {
  const licenseStatus = LicenseService.getStatus();
  const isFfmpegInstalled = BinaryManagerService.isFfmpegInstalled();
  const isFfprobeInstalled = BinaryManagerService.isFfprobeInstalled();
  const isAssetsInstalled = AssetManagerService.areAssetsInstalled();

  return {
    isActivated: licenseStatus.isActivated,
    isFfmpegInstalled: isFfmpegInstalled && isFfprobeInstalled,
    isAssetsInstalled,
  };
});

ipcMain.handle('bootstrap:activate-license', async (_event: unknown, licenseKey: string) => {
  return await LicenseService.verifyAndActivate(licenseKey);
});

ipcMain.handle('bootstrap:check-update', async () => {
  return await UpdaterService.checkForUpdates((msg) => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.webContents.send('bootstrap:log', msg);
    }
  });
});

ipcMain.handle('bootstrap:download-update', async () => {
  return await UpdaterService.downloadUpdate(
    (progress) => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.webContents.send('bootstrap:progress', progress);
      }
    },
    (msg) => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.webContents.send('bootstrap:log', msg);
      }
    },
  );
});

ipcMain.handle('bootstrap:install-update', () => {
  UpdaterService.quitAndInstall();

  return { success: true };
});

ipcMain.handle('bootstrap:download-assets', async () => {
  try {
    await AssetManagerService.downloadAndInstallAssets((progress) => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.webContents.send('bootstrap:progress', progress);
      }
    });

    return { success: true };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);

    return { success: false, error: errMsg };
  }
});

ipcMain.handle('bootstrap:start-download', async () => {
  const warnings: string[] = [];

  // 1. Descargar FFmpeg si es necesario (con captura tolerante a fallos)
  if (!BinaryManagerService.isFfmpegInstalled()) {
    try {
      await BinaryManagerService.downloadAndInstallFfmpeg((progress) => {
        if (splashWindow && !splashWindow.isDestroyed()) {
          splashWindow.webContents.send('bootstrap:progress', progress);
        }
      });
    } catch (ffmpegErr: unknown) {
      const msg = ffmpegErr instanceof Error ? ffmpegErr.message : String(ffmpegErr);
      warnings.push(`FFmpeg download notice: ${msg}`);
      logger.warn(`[Bootstrap] Non-fatal FFmpeg download issue: ${msg}`);
    }
  }

  // 2. Descargar Assets de audio y catálogos si es necesario (con captura tolerante a fallos)
  if (!AssetManagerService.areAssetsInstalled()) {
    try {
      await AssetManagerService.downloadAndInstallAssets((progress) => {
        if (splashWindow && !splashWindow.isDestroyed()) {
          splashWindow.webContents.send('bootstrap:progress', progress);
        }
      });
    } catch (assetErr: unknown) {
      const msg = assetErr instanceof Error ? assetErr.message : String(assetErr);
      warnings.push(`Assets download notice: ${msg}`);
      logger.warn(`[Bootstrap] Non-fatal Assets download issue: ${msg}`);
    }
  }

  // Iniciar siempre backend y abrir ventana principal
  startBackend();

  setTimeout(() => {
    createWindow();
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
  }, 1000);

  return {
    success: true,
    warnings: warnings.length > 0 ? warnings.join(' | ') : undefined,
  };
});

ipcMain.handle('bootstrap:launch-app', () => {
  startBackend();

  setTimeout(() => {
    createWindow();
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
  }, 1000);

  return { success: true };
});
