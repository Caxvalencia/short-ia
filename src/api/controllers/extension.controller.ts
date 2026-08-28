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
    const candidates = [
      path.join(getUserResourcesDir(), 'short-ia-extension.zip'),
      path.join(getRootDir(), 'dist', 'short-ia-extension.zip'),
    ];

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

    // 1. Si existe el paquete ZIP (descargado en resources o compilado en dist)
    const zipPath = ExtensionController.getExtensionZipPath();
    if (zipPath) {
      res.sendFile(zipPath);

      return;
    }

    // 2. Si no existe el ZIP pre-empaquetado, empaquetar al vuelo desde user resources o dist/extension
    const extCandidates = [getUserExtensionDir(), path.join(getRootDir(), 'dist', 'extension')];

    for (const extDir of extCandidates) {
      if (fs.existsSync(extDir) && fs.existsSync(path.join(extDir, 'manifest.json'))) {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const AdmZip = require('adm-zip');
        const zip = new AdmZip();
        zip.addLocalFolder(extDir);

        res.send(zip.toBuffer());

        return;
      }
    }

    res.status(404).json({ error: 'Extensión no encontrada en el servidor' });
  }

  /**
   * GET /api/extension/info
   * Retorna información y versión de la extensión.
   */
  public static getInfo(_req: Request, res: Response): void {
    const manifestCandidates = [
      path.join(getUserExtensionDir(), 'manifest.json'),
      path.join(getRootDir(), 'dist', 'extension', 'manifest.json'),
      path.join(getRootDir(), 'extension', 'manifest.json'),
    ];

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
