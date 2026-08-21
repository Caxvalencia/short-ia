import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import { GumroadService } from './gumroad.service';

export class UpdatesController {
  /**
   * Middleware para validar la licencia de Gumroad en todas las solicitudes de actualización.
   */
  public static async requireLicense(req: Request, res: Response, next: () => void) {
    const rawHeaderKey = req.headers['x-license-key'] as string | undefined;
    const authHeader = req.headers['authorization'];
    const bearerKey =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
    const queryKey = req.query['license_key'] as string | undefined;

    const licenseKey = rawHeaderKey || bearerKey || queryKey;

    const verification = await GumroadService.verifyLicense(licenseKey);

    if (!verification.valid) {
      res.status(403).json({
        error: 'Forbidden',
        message: verification.message,
      });

      return;
    }

    // Licencia válida -> Continuar con la petición
    next();
  }

  /**
   * Servir archivo de actualización (latest.yml, binario, blockmap, etc.)
   * GET /short-ia/api/updates/:filename
   */
  public static async serveUpdateFile(req: Request, res: Response) {
    const filename = req.params['filename'];

    if (!filename || filename.includes('..') || filename.includes('/')) {
      res.status(400).json({ error: 'Nombre de archivo inválido.' });

      return;
    }

    const filePath = path.join(config.releasesStorageDir, filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: `Archivo no encontrado: ${filename}` });

      return;
    }

    // Configurar tipo de contenido adecuado
    if (filename.endsWith('.yml') || filename.endsWith('.yaml')) {
      res.setHeader('Content-Type', 'text/yaml; charset=UTF-8');
    } else if (filename.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/json; charset=UTF-8');
    } else {
      res.setHeader('Content-Type', 'application/octet-stream');
    }

    res.sendFile(filePath);
  }

  /**
   * Consultar estado / información del último release disponible
   * GET /short-ia/api/updates/info
   */
  public static async getLatestInfo(_req: Request, res: Response) {
    const storageDir = config.releasesStorageDir;

    if (!fs.existsSync(storageDir)) {
      res.json({ available: false, message: 'No hay releases generados aún.' });

      return;
    }

    const files = fs.readdirSync(storageDir);
    res.json({
      available: files.length > 0,
      totalFiles: files.length,
      files,
    });
  }
}
