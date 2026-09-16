import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { getUserExtensionDir, getUserResourcesDir } from '../../utils/paths';

function getRootDir(): string {
  if (fs.existsSync(path.join(process.cwd(), 'package.json'))) {
    return process.cwd();
  }

  return path.resolve(__dirname, '../../..');
}

export class ExtensionController {
  /**
   * Resuelve la ruta del archivo ZIP empaquetado de la extensión
   */
  public static getExtensionZipPath(): string | null {
    const resourcesPath = (process as any)?.resourcesPath;
    const rootDir = getRootDir();

    const candidates = [
      // 1. Extra resources de Electron (fuera de asar, por ej. en Windows instalado)
      resourcesPath ? path.join(resourcesPath, 'short-ia-extension.zip') : null,
      // 2. Directorio de recursos de usuario (~/.short-ia/resources/short-ia-extension.zip)
      path.join(getUserResourcesDir(), 'short-ia-extension.zip'),
      // 3. Compilado en dist/ (entorno de desarrollo o dentro de app.asar)
      path.join(rootDir, 'dist', 'short-ia-extension.zip'),
      path.resolve(__dirname, '../../../dist/short-ia-extension.zip'),
      resourcesPath
        ? path.join(resourcesPath, 'app.asar', 'dist', 'short-ia-extension.zip')
        : null,
    ].filter((p): p is string => Boolean(p));

    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return p;
      }
    }

    return null;
  }

  /**
   * GET /api/extension/download
   * Descarga el paquete ZIP de la extensión oficial Short-IA Web Bridge.
   */
  public static downloadExtension(_req: Request, res: Response): void {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="short-ia-extension.zip"');

    // 1. Si existe el paquete ZIP (extraResources, descargado en resources o compilado en dist)
    const zipPath = ExtensionController.getExtensionZipPath();
    if (zipPath) {
      try {
        const zipBuffer = fs.readFileSync(zipPath);
        res.send(zipBuffer);

        return;
      } catch {
        res.sendFile(zipPath);

        return;
      }
    }

    // 2. Si no existe el ZIP pre-empaquetado, empaquetar al vuelo desde directorios candidatos
    const resourcesPath = (process as any)?.resourcesPath;
    const rootDir = getRootDir();
    const extCandidates = [
      getUserExtensionDir(),
      resourcesPath ? path.join(resourcesPath, 'extension') : null,
      resourcesPath ? path.join(resourcesPath, 'app.asar', 'dist', 'extension') : null,
      path.join(rootDir, 'dist', 'extension'),
      path.resolve(__dirname, '../../../dist/extension'),
      path.join(rootDir, 'extension'),
    ].filter((p): p is string => Boolean(p));

    for (const extDir of extCandidates) {
      if (fs.existsSync(extDir) && fs.existsSync(path.join(extDir, 'manifest.json'))) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const AdmZip = require('adm-zip');
          const zip = new AdmZip();
          zip.addLocalFolder(extDir);

          res.send(zip.toBuffer());

          return;
        } catch {
          // Continuar al siguiente candidato si falla adm-zip
        }
      }
    }

    res.status(404).json({ error: 'Extensión no encontrada en el servidor' });
  }

  /**
   * GET /api/extension/info
   * Retorna información y versión de la extensión.
   */
  public static getInfo(_req: Request, res: Response): void {
    const resourcesPath = (process as any)?.resourcesPath;
    const rootDir = getRootDir();

    const manifestCandidates = [
      path.join(getUserExtensionDir(), 'manifest.json'),
      resourcesPath ? path.join(resourcesPath, 'extension', 'manifest.json') : null,
      resourcesPath
        ? path.join(resourcesPath, 'app.asar', 'dist', 'extension', 'manifest.json')
        : null,
      path.join(rootDir, 'dist', 'extension', 'manifest.json'),
      path.resolve(__dirname, '../../../dist/extension/manifest.json'),
      path.join(rootDir, 'extension', 'manifest.json'),
    ].filter((p): p is string => Boolean(p));

    for (const manifestPath of manifestCandidates) {
      if (fs.existsSync(manifestPath)) {
        try {
          const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
          res.json({
            name: manifest.name,
            version: manifest.version,
            description: manifest.description,
          });

          return;
        } catch {
          // Ignorar si hay error de parsing
        }
      }
    }

    res.json({
      name: 'Short-IA Web Bridge',
      version: '0.1.8',
    });
  }
}
