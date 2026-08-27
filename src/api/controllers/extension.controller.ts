import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

export class ExtensionController {
  /**
   * GET /api/extension/download
   * Descarga el paquete ZIP de la extensión oficial Short-IA Bridge (agnóstica a proveedores).
   */
  public static downloadExtension(_req: Request, res: Response): void {
    const rootDir = path.resolve(__dirname, '../../..');
    const distZip = path.join(rootDir, 'dist', 'short-ia-extension.zip');
    const toolsDir = path.join(rootDir, 'tools', 'chrome-extension');

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="short-ia-extension.zip"');

    // 1. Si existe el paquete ZIP generado en dist/
    if (fs.existsSync(distZip)) {
      res.sendFile(distZip);

      return;
    }

    // 2. Si estamos en desarrollo, empaquetar al vuelo desde tools/chrome-extension
    if (fs.existsSync(toolsDir)) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const AdmZip = require('adm-zip');
      const zip = new AdmZip();
      zip.addLocalFolder(toolsDir);
      const buffer = zip.toBuffer();
      res.send(buffer);

      return;
    }

    res.status(404).json({ error: 'Extensión no encontrada en el servidor' });
  }

  /**
   * GET /api/extension/info
   * Retorna información y versión de la extensión.
   */
  public static getInfo(_req: Request, res: Response): void {
    const rootDir = path.resolve(__dirname, '../../..');
    const manifestPath = path.join(rootDir, 'tools', 'chrome-extension', 'manifest.json');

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

    res.json({
      name: 'Short-IA Web Bridge',
      version: '1.0.0',
    });
  }
}
