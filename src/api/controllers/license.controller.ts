import { Request, Response } from 'express';

export class LicenseController {
  /**
   * GET /api/license/status — Consultar estado de activación de Gumroad
   */
  static getStatus(_req: Request, res: Response): void {
    try {
      delete require.cache[require.resolve('../../services/license.service')];
    } catch {}

    const { LicenseService } = require('../../services/license.service');
    res.json(LicenseService.getStatus());
  }

  /**
   * POST /api/license/verify — Validar y activar licencia con Gumroad
   */
  static async verify(req: Request, res: Response): Promise<void> {
    const { license_key, product_permalink } = req.body ?? {};

    if (!license_key) {
      res.status(400).json({ error: 'The "license_key" field is required.' });

      return;
    }

    const { LicenseService } = require('../../services/license.service');
    const result = await LicenseService.verifyAndActivate(
      String(license_key),
      product_permalink ? String(product_permalink) : undefined,
    );

    res.json(result);
  }

  /**
   * POST /api/license/deactivate — Desactivar licencia localmente
   */
  static deactivate(_req: Request, res: Response): void {
    const { LicenseService } = require('../../services/license.service');
    res.json(LicenseService.deactivate());
  }
}
