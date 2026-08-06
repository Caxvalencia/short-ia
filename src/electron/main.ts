import { app, BrowserWindow, dialog, ipcMain, Menu, safeStorage, shell } from 'electron';
import ffmpegStatic from 'ffmpeg-static';
import fluentFfmpeg from 'fluent-ffmpeg';
import http from 'http';
import { createRequire } from 'module';
import path from 'path';

// Crear require compatible con ESM y CommonJS apuntando al package.json de la raíz
const projectRequire = createRequire(path.resolve(process.cwd(), 'package.json'));

// Configurar nombre de la aplicación
const appName = 'Short-IA Studio';
app.setName(appName);

// Asegurar ruta de FFmpeg nativo en modo Desktop
if (ffmpegStatic && typeof ffmpegStatic === 'string') {
  const resourcesPath = (process as unknown as { resourcesPath?: string }).resourcesPath ?? '';
  const resolvedFfmpeg = app.isPackaged ? path.join(resourcesPath, 'ffmpeg') : ffmpegStatic;
  fluentFfmpeg.setFfmpegPath(resolvedFfmpeg);
}

let mainWindow: BrowserWindow | null = null;
const DEFAULT_PORT = 3030;
let activeServerPort = process.env['PORT'] ? parseInt(process.env['PORT'], 10) : DEFAULT_PORT;

function waitForServer(
  startPort = DEFAULT_PORT,
  maxTries = 15,
  timeoutMs = 15000,
): Promise<number> {
  const startTime = Date.now();

  return new Promise((resolve) => {
    const check = () => {
      let resolved = false;

      for (let port = startPort; port < startPort + maxTries; port++) {
        const req = http.get(`http://localhost:${port}/health`, (res) => {
          if (!resolved && res.statusCode && res.statusCode < 400) {
            resolved = true;
            activeServerPort = port;
            console.log(`[Electron] Backend detectado y activo en http://localhost:${port}`);
            resolve(port);
          }
        });

        req.on('error', () => {
          // Ignorar puerto inactivo
        });

        req.setTimeout(800, () => req.destroy());
      }

      if (!resolved) {
        if (Date.now() - startTime > timeoutMs) {
          resolve(startPort);
        } else {
          setTimeout(check, 400);
        }
      }
    };

    check();
  });
}

function createMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: appName,
      submenu: [
        {
          label: `Acerca de ${appName}`,
          click: () => {
            if (!mainWindow) {
              return;
            }

            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: `Acerca de ${appName}`,
              message: appName,
              detail: `Versión ${app.getVersion()}\nGenerador automático de videos cortos (Shorts/Reels) con IA.\n\nLicencia Comercial BYOK`,
              buttons: ['OK'],
            });
          },
        },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide', label: `Ocultar ${appName}` },
        { role: 'hideOthers', label: 'Ocultar otras' },
        { role: 'unhide', label: 'Mostrar todo' },
        { type: 'separator' },
        { role: 'quit', label: `Salir de ${appName}` },
      ],
    },
    {
      label: 'Archivo',
      submenu: [{ role: 'close', label: 'Cerrar ventana' }],
    },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'selectAll', label: 'Seleccionar todo' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'toggleDevTools', label: 'Herramientas de desarrollo' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Tamaño real' },
        { role: 'zoomIn', label: 'Acercar' },
        { role: 'zoomOut', label: 'Alejar' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
      ],
    },
    {
      label: 'Ventana',
      submenu: [
        { role: 'minimize', label: 'Minimizar' },
        { role: 'zoom', label: 'Zoom' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const iconPath = path.resolve(process.cwd(), 'public/favicon.ico');
  const preloadPath = path.resolve(process.cwd(), 'src/electron/preload.js');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 960,
    minHeight: 680,
    title: appName,
    icon: iconPath,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const targetUrl = `http://localhost:${activeServerPort}`;

  mainWindow.loadURL(targetUrl).catch((err: unknown) => {
    console.error('Error al cargar la aplicación en Electron:', err);
    setTimeout(() => {
      mainWindow?.loadURL(targetUrl);
    }, 1000);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Iniciar Express Server
async function startBackend() {
  try {
    const indexPath = app.isPackaged
      ? path.resolve(process.resourcesPath, 'app.asar/dist/index.js')
      : path.resolve(process.cwd(), 'src/index.ts');

    projectRequire(indexPath);
    console.log('[Electron] Servidor Express backend inicializado desde:', indexPath);
  } catch (err: unknown) {
    const errorMsg = (err as { code?: string; message?: string })?.message ?? String(err);

    if (errorMsg.includes('EADDRINUSE')) {
      console.log('[Electron] Servidor Express activo en puerto ocupado');
    } else {
      console.error('[Electron] Error al iniciar backend Express:', errorMsg);
    }
  }
}

app.whenReady().then(async () => {
  createMenu();

  await startBackend();
  // Escanear y esperar a que el servidor HTTP responda en el puerto activo
  await waitForServer(3030, 15);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ── IPC Handlers Nativo (Reutilizado de audit-e14 & optimizado) ──

ipcMain.handle('desktop:select-output-folder', async () => {
  if (!mainWindow) {
    return null;
  }

  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccionar carpeta de salida para videos',
    properties: ['openDirectory', 'createDirectory'],
  });

  return result.canceled ? null : result.filePaths[0];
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
