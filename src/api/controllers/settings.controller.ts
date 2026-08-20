import { ConfigKey } from '@short-ia/shared';
import { Request, Response } from 'express';

export class SettingsController {
  /**
   * GET /api/settings — Consultar configuración global
   */
  static getSettings(_req: Request, res: Response): void {
    const { configService } = require('../../services/config.service');
    res.json(configService.getPublicConfig());
  }

  /**
   * POST /api/settings — Actualizar configuración global
   */
  static updateSettings(req: Request, res: Response): void {
    const { configService } = require('../../services/config.service');

    try {
      const updated = configService.updateConfig(req.body ?? {});
      res.json({ message: 'Settings saved successfully', settings: updated });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error saving settings: ${errMsg}` });
    }
  }

  /**
   * POST /api/settings/test-key — Probar validez de una API Key en tiempo real
   */
  static async testKey(req: Request, res: Response): Promise<void> {
    const { provider, key } = req.body ?? {};

    if (!provider) {
      res.status(400).json({ error: 'The "provider" field is required.' });

      return;
    }

    try {
      delete require.cache[require.resolve('../../services/api-key-verifier.service')];
    } catch {}

    const { ApiKeyVerifierService } = require('../../services/api-key-verifier.service');
    const result = await ApiKeyVerifierService.testKey(
      String(provider),
      key ? String(key) : undefined,
    );

    if (result) {
      try {
        const { settingsRepository } = require('../../db/repository');
        const statusVal = result.success ? 'connected' : 'error';

        settingsRepository.setSetting(`STATUS_${String(provider).toUpperCase()}`, statusVal);
      } catch {}
    }

    res.json(result);
  }

  /**
   * GET /api/settings/master-key — Consultar Clave Maestra activa
   */
  static getMasterKey(_req: Request, res: Response): void {
    const { getMasterSecret } = require('../../utils/encryption');
    res.json({ masterKey: getMasterSecret() });
  }

  /**
   * POST /api/settings/backup/export — Exportar copia de seguridad cifrada
   */
  static exportBackup(req: Request, res: Response): void {
    try {
      const { password } = req.body ?? {};
      const { settingsRepository } = require('../../db/repository');
      const { configService } = require('../../services/config.service');
      const { encryptText, decryptText, getMasterSecret } = require('../../utils/encryption');
      const { BACKUP_EXCLUDED_KEYS } = require('@short-ia/shared');

      const allSettings: Record<string, { value: string; is_secret: boolean }> =
        settingsRepository.getAllSettings();
      const cleanSettings: Record<string, string> = {};

      // 1. Obtener de la base de datos SQLite
      for (const [key, item] of Object.entries(allSettings)) {
        if (BACKUP_EXCLUDED_KEYS.has(key)) continue;

        if (item && item.value !== undefined && item.value !== null && item.value !== '') {
          let val = item.value;

          if (item.is_secret) {
            val = decryptText(item.value);
            // Si falló la desencripción y sigue en formato iv:tag:data, descartar para no exportar basura
            if (val && val.split(':').length === 3) {
              val = '';
            }
          }
          if (val) {
            cleanSettings[key] = val;
          }
        }
      }

      // 2. Complementar con las configuraciones activas en memoria de ConfigService
      // (por ejemplo si fueron provistas por variables de entorno o memoria)
      const fullConfig = configService.getConfig() as unknown as Record<string, unknown>;
      for (const [key, val] of Object.entries(fullConfig)) {
        if (BACKUP_EXCLUDED_KEYS.has(key)) continue;
        if (key === 'PROVIDER_STATUSES' || key === ConfigKey.OUTPUT_DIR) continue;

        if (
          val !== undefined &&
          val !== null &&
          val !== '' &&
          typeof val === 'string' &&
          !cleanSettings[key]
        ) {
          if (val.split(':').length !== 3) {
            cleanSettings[key] = val;
          }
        }
      }

      const payloadJson = JSON.stringify(cleanSettings);
      const encryptionSecret =
        password && String(password).trim() ? String(password).trim() : getMasterSecret();
      const encryptedData = encryptText(payloadJson, encryptionSecret);

      const backup = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        appName: 'Short-IA Studio',
        isCustomPassword: Boolean(password && String(password).trim()),
        data: encryptedData,
      };

      res.json({ success: true, backup });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ success: false, error: `Error exporting backup: ${errMsg}` });
    }
  }

  /**
   * POST /api/settings/backup/restore — Restaurar copia de seguridad
   */
  static restoreBackup(req: Request, res: Response): void {
    try {
      const { backup, password } = req.body ?? {};

      if (!backup || !backup.data) {
        res.status(400).json({
          success: false,
          error: 'The backup file is invalid or empty.',
        });

        return;
      }

      const { settingsRepository } = require('../../db/repository');
      const { decryptText, encryptText, getMasterSecret } = require('../../utils/encryption');
      const { configService } = require('../../services/config.service');
      const { BACKUP_EXCLUDED_KEYS, SECRET_CONFIG_KEYS } = require('@short-ia/shared');

      const decryptionSecret =
        password && String(password).trim() ? String(password).trim() : getMasterSecret();
      const decryptedJson = decryptText(backup.data, decryptionSecret);

      let parsedSettings: Record<string, string>;
      try {
        parsedSettings = JSON.parse(decryptedJson);

        if (typeof parsedSettings !== 'object' || parsedSettings === null) {
          throw new Error('Invalid structure');
        }
      } catch {
        res.status(400).json({
          success: false,
          requiresPassword: true,
          error: 'Failed to decrypt backup. Requires source Master Key or password.',
        });

        return;
      }

      let restoredCount = 0;

      for (const [key, val] of Object.entries(parsedSettings)) {
        if (val === undefined || val === null) continue;
        if (BACKUP_EXCLUDED_KEYS.has(key)) continue;

        const strVal = String(val).trim();
        if (!strVal) continue;

        // Si es un secreto y viene enmascarado (... / ***) o corrupto (formato iv:tag:data), ignorar
        if (
          SECRET_CONFIG_KEYS.has(key) &&
          (strVal.includes('...') || strVal.includes('***') || strVal.split(':').length === 3)
        ) {
          continue;
        }

        const isSecret = SECRET_CONFIG_KEYS.has(key);
        const dbVal = isSecret ? encryptText(strVal) : strVal;

        settingsRepository.setSetting(key, dbVal, isSecret);
        restoredCount++;
      }

      // Recargar la base de datos SQLite en el almacén en memoria privada de ConfigService
      configService.initDatabaseConfig();

      res.json({
        success: true,
        message: 'Backup restored successfully.',
        restoredCount,
        settings: configService.getPublicConfig(),
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ success: false, error: `Error restoring backup: ${errMsg}` });
    }
  }
}
