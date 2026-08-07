import path from 'path';
import os from 'os';
import fs from 'fs';

/**
 * Retorna el directorio base seguro para los archivos y datos de la aplicación.
 * En desarrollo/CLI usa process.cwd().
 * En modo Desktop/Electron (cuando process.cwd() es '/' o directorio del sistema),
 * utiliza la carpeta de datos del usuario (~/.short-ia o app.getPath('userData')).
 */
export function getAppBaseDir(): string {
  if (process.env['SHORTIA_DATA_DIR']) {
    return process.env['SHORTIA_DATA_DIR'];
  }

  const cwd = process.cwd();

  // Si process.cwd() es la raíz del sistema ('/' o disco raíz en Windows), estamos en Electron GUI launch
  if (cwd === '/' || cwd === '\\' || /^[a-zA-Z]:\\?$/.test(cwd)) {
    try {
      // Intentar obtener la ruta de userData de Electron si está disponible
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { app } = require('electron');

      if (app && typeof app.getPath === 'function') {
        return app.getPath('userData');
      }
    } catch {
      // Ignorar si electron no está disponible
    }

    const defaultUserDir = path.join(os.homedir(), '.short-ia');

    if (!fs.existsSync(defaultUserDir)) {
      fs.mkdirSync(defaultUserDir, { recursive: true });
    }

    return defaultUserDir;
  }

  return cwd;
}

export function getLogsDir(): string {
  const dir = path.join(getAppBaseDir(), 'logs');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getDataDir(): string {
  const dir = path.join(getAppBaseDir(), 'data');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getOutputDir(): string {
  const dir = path.join(getAppBaseDir(), 'output');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getTempDir(): string {
  const dir = path.join(getAppBaseDir(), 'temp');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}
