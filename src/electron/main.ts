import { app, BrowserWindow, dialog, ipcMain, Menu, safeStorage, shell } from 'electron';
import { createRequire } from 'module';
import path from 'path';

// createRequire basado en el archivo compilado para resolver módulos correctamente
const projectRequire = createRequire(__filename);

// Configurar nombre de la aplicación
const appName = 'Short-IA Studio';
app.setName(appName);

// Configurar FFMPEG_PATH para que el backend pueda encontrar el binario nativo
// (se establece antes de cargar el backend vía projectRequire)
if (app.isPackaged) {
  const resourcesPath = (process as unknown as { resourcesPath?: string }).resourcesPath ?? '';
  const ffmpegBin = path.join(
    resourcesPath,
    'app.asar.unpacked',
    'node_modules',
    'ffmpeg-static',
    'ffmpeg',
  );
  process.env['FFMPEG_PATH'] = ffmpegBin;
  console.log('[Electron] FFMPEG_PATH configurado:', ffmpegBin);
}

let mainWindow: BrowserWindow | null = null;
const DEFAULT_PORT = 3030;
let activeServerPort = DEFAULT_PORT;

function createMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: appName,
      submenu: [
        { role: 'about', label: `Acerca de ${appName}` },
        { type: 'separator' },
        { role: 'hide', label: 'Ocultar' },
        { role: 'hideOthers', label: 'Ocultar otros' },
        { role: 'unhide', label: 'Mostrar todo' },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' },
      ],
    },
    {
      label: 'Edición',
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
        { role: 'forceReload', label: 'Forzar recarga' },
        { role: 'toggleDevTools', label: 'Herramientas de desarrollo' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Tamaño original' },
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

  // Abrir enlaces externos y ventanas emergentes (p. ej. OAuth de Youtube) en el navegador predeterminado del sistema
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);

      return { action: 'deny' };
    }

    return { action: 'allow' };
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
    const indexPath = app.isPackaged
      ? path.join(__dirname, '..', 'index.js')
      : path.resolve(process.cwd(), 'src/index.ts');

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

app.whenReady().then(() => {
  console.log('[Electron] App lista.');
  createMenu();
  startBackend();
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

// ── IPC Handlers Nativo ──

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

ipcMain.handle('desktop:open-external', async (_event: unknown, targetUrl: string) => {
  if (!targetUrl) {
    return { ok: false, error: 'URL vacía' };
  }

  await shell.openExternal(targetUrl);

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
