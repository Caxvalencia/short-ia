import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

export class ExtensionController {
  /**
   * Resuelve la ruta del archivo ZIP empaquetado de la extensión
   */
  public static getExtensionZipPath(): string | null {
    const candidatePaths = [
      path.join(process.cwd(), 'dist', 'short-ia-extension.zip'),
      path.join(process.cwd(), 'public', 'extension', 'short-ia-extension.zip'),
      path.join(__dirname, '..', '..', 'short-ia-extension.zip'),
      path.join(__dirname, '..', '..', '..', 'dist', 'short-ia-extension.zip'),
      path.join(__dirname, '..', '..', '..', 'public', 'extension', 'short-ia-extension.zip'),
      path.join(__dirname, '..', '..', 'public', 'extension', 'short-ia-extension.zip'),
    ];

    for (const p of candidatePaths) {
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

    // 1. Si existe el paquete ZIP generado en dist/ o public/
    const zipPath = ExtensionController.getExtensionZipPath();

    if (zipPath) {
      res.sendFile(zipPath);

      return;
    }

    // 2. Si estamos en desarrollo, empaquetar al vuelo desde tools/chrome-extension
    const toolsCandidates = [
      path.join(process.cwd(), 'tools', 'chrome-extension'),
      path.join(__dirname, '..', '..', '..', 'tools', 'chrome-extension'),
    ];

    for (const toolsDir of toolsCandidates) {
      if (fs.existsSync(toolsDir)) {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const AdmZip = require('adm-zip');
        const zip = new AdmZip();
        zip.addLocalFolder(toolsDir);
        const buffer = zip.toBuffer();
        res.send(buffer);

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
      path.join(process.cwd(), 'tools', 'chrome-extension', 'manifest.json'),
      path.join(__dirname, '..', '..', '..', 'tools', 'chrome-extension', 'manifest.json'),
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
          // Ignorar
        }
      }
    }

    res.json({
      name: 'Short-IA Web Bridge',
      version: '1.0.0',
    });
  }
}
