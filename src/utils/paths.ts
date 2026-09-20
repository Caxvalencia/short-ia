import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Retorna el directorio base seguro para los archivos y datos de la aplicación.
 * En desarrollo/CLI usa process.cwd().
 * En modo Desktop/Electron (cuando process.cwd() es '/' o directorio del sistema),
 * utiliza la carpeta de datos del usuario (~/.short-ia o app.getPath('userData')).
 */
export function getAppBaseDir(): string {
  if (process.env['SHORTIA_DATA_DIR'] && path.isAbsolute(process.env['SHORTIA_DATA_DIR'])) {
    return process.env['SHORTIA_DATA_DIR'];
  }

  // Si estamos ejecutando dentro de Electron
  if (process.versions && process.versions['electron']) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { app } = require('electron');

      if (app && typeof app.getPath === 'function') {
        return app.getPath('userData');
      }
    } catch {
      // Ignorar si electron no está disponible en este contexto
    }
    const defaultUserDir = path.join(os.homedir(), '.short-ia');

    if (!fs.existsSync(defaultUserDir)) {
      fs.mkdirSync(defaultUserDir, { recursive: true });
    }

    return defaultUserDir;
  }

  const cwd = process.cwd();
  if (cwd === '/' || cwd === '\\' || /^[a-zA-Z]:\\?$/.test(cwd)) {
    const defaultUserDir = path.join(os.homedir(), '.short-ia');

    if (!fs.existsSync(defaultUserDir)) {
      fs.mkdirSync(defaultUserDir, { recursive: true });
    }

    return defaultUserDir;
  }

  return cwd;
}

export function getLogsDir(): string {
  const envDir = process.env['LOGS_DIR'];
  const dir = envDir
    ? path.isAbsolute(envDir)
      ? envDir
      : path.join(getAppBaseDir(), envDir)
    : path.join(getAppBaseDir(), 'logs');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getDataDir(): string {
  const envDir = process.env['DATA_DIR'] || process.env['SHORTIA_DATA_DIR'];
  const dir = envDir
    ? path.isAbsolute(envDir)
      ? envDir
      : path.join(getAppBaseDir(), envDir)
    : path.join(getAppBaseDir(), 'data');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getOutputDir(): string {
  let envDir = process.env['OUTPUT_DIR'];

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { configService } = require('../services/config.service');
    envDir = configService.get('OUTPUT_DIR') || envDir;
  } catch {
    // Fallback if configService is not initialized yet
  }

  // Sanitización multiplataforma: descartar rutas absolutas pertenecientes a otro sistema operativo
  // (por ejemplo si se restauró un backup o base de datos de macOS en Windows o viceversa)
  if (
    process.platform === 'win32' &&
    envDir &&
    (/^\/(Users|home)\//i.test(envDir) || envDir.startsWith('/'))
  ) {
    envDir = undefined;
  } else if (process.platform !== 'win32' && envDir && /^[a-zA-Z]:[/\\]/.test(envDir)) {
    envDir = undefined;
  }

  const defaultDir = path.join(getAppBaseDir(), 'output');
  let targetDir = defaultDir;

  if (envDir && envDir.trim() !== '') {
    const candidate = path.isAbsolute(envDir) ? envDir : path.join(getAppBaseDir(), envDir);

    try {
      if (!fs.existsSync(candidate)) {
        fs.mkdirSync(candidate, { recursive: true });
      }

      fs.accessSync(candidate, fs.constants.W_OK);
      targetDir = candidate;
    } catch {
      // Si la ruta personalizada no se puede crear o no tiene permisos de escritura
      // (por ejemplo si pertenece a otro usuario o máquina de una migración previa), usar la ruta por defecto
      targetDir = defaultDir;
    }
  }

  if (!fs.existsSync(targetDir)) {
    try {
      fs.mkdirSync(targetDir, { recursive: true });
    } catch {
      // Ignorar si no se puede crear inmediatamente
    }
  }

  return targetDir;
}

export function getTempDir(): string {
  const envDir = process.env['TEMP_DIR'];
  const defaultDir = path.join(getAppBaseDir(), 'temp');
  let targetDir = defaultDir;

  if (envDir && envDir.trim() !== '') {
    const candidate = path.isAbsolute(envDir) ? envDir : path.join(getAppBaseDir(), envDir);

    try {
      if (!fs.existsSync(candidate)) {
        fs.mkdirSync(candidate, { recursive: true });
      }

      fs.accessSync(candidate, fs.constants.W_OK);
      targetDir = candidate;
    } catch {
      targetDir = defaultDir;
    }
  }

  if (!fs.existsSync(targetDir)) {
    try {
      fs.mkdirSync(targetDir, { recursive: true });
    } catch {
      // Ignorar si no se puede crear inmediatamente
    }
  }

  return targetDir;
}

export function getUserResourcesDir(): string {
  const dir = path.join(getAppBaseDir(), 'resources');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getUserLibraryDir(): string {
  const dir = path.join(getUserResourcesDir(), 'library');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getUserAudioDir(): string {
  const dir = path.join(getUserResourcesDir(), 'audio');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getUserVoicesDir(): string {
  const dir = path.join(getUserAudioDir(), 'voices');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getUserCatalogsDir(): string {
  const dir = path.join(getUserResourcesDir(), 'data');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function getUserExtensionDir(): string {
  const dir = path.join(getUserResourcesDir(), 'extension');

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return dir;
}
