import { ConfigKey } from '@short-ia/shared';
import axios from 'axios';
import { settingsRepository } from '../db/repository';
import { decryptText, encryptText } from '../utils/encryption';
import { logger } from '../utils/logger';

export interface LicenseStatus {
  isActivated: boolean;
  licenseKey?: string;
  email?: string;
  productName?: string;
  activatedAt?: string;
}

export class LicenseService {
  /**
   * Clave de licencia de pruebas / mock para testing interno
   */
  public static readonly TEST_LICENSE_KEY = 'DEV-TEST-LICENSE';

  /**
   * Consultar el estado de activación local de la licencia de Gumroad.
   */
  public static getStatus(): LicenseStatus {
    const rawKey = settingsRepository.getSetting(ConfigKey.GUMROAD_LICENSE_KEY);
    const rawEmail = settingsRepository.getSetting(ConfigKey.GUMROAD_LICENSE_EMAIL);
    const rawStatus = settingsRepository.getSetting(ConfigKey.APP_ACTIVATED);

    const licenseKey = rawKey?.value ? decryptText(rawKey.value) : undefined;
    const email = rawEmail?.value ? rawEmail.value : undefined;
    const isActivated = rawStatus?.value === 'true';

    return {
      isActivated,
      licenseKey: licenseKey ? `${licenseKey.slice(0, 8)}...` : undefined,
      email,
      productName: 'Short-IA Studio',
    };
  }

  /**
   * Verificar y activar una Licencia de Gumroad.
   * Si ALLOW_TEST_LICENSE=true o en modo desarrollo, permite activar con la clave mock 'DEV-TEST-LICENSE'.
   */
  public static async verifyAndActivate(
    licenseKey: string,
    productPermalink?: string,
  ): Promise<{ success: boolean; message: string; status?: LicenseStatus }> {
    const key = licenseKey.trim();

    if (!key) {
      return { success: false, message: 'License key cannot be empty.' };
    }

    // Permitir clave mock de pruebas si está habilitado por variable de entorno o en entorno dev/test
    const isDev =
      process.env.NODE_ENV === 'development' ||
      !process.env.NODE_ENV ||
      process.env.NODE_ENV === 'test';
    const allowTestLicense = process.env['ALLOW_TEST_LICENSE'] === 'true' || isDev;

    if (allowTestLicense && this.TEST_LICENSE_KEY.toUpperCase() === key.toUpperCase()) {
      const encryptedKey = encryptText(key);
      const userEmail = 'testing@short-ia.local';

      settingsRepository.setSetting(ConfigKey.GUMROAD_LICENSE_KEY, encryptedKey, true);
      settingsRepository.setSetting(ConfigKey.GUMROAD_LICENSE_EMAIL, userEmail, false);
      settingsRepository.setSetting(ConfigKey.APP_ACTIVATED, 'true', false);

      logger.info(`[License] App successfully activated in test mode with mock key: ${key}`);

      return {
        success: true,
        message: 'Test license activated successfully!',
        status: {
          isActivated: true,
          licenseKey: `${key.slice(0, 8)}...`,
          email: userEmail,
          productName: 'Short-IA Studio (Test Mode)',
        },
      };
    }

    try {
      const params = new URLSearchParams();
      params.append('license_key', key);

      if (productPermalink) {
        params.append('product_permalink', productPermalink);
      }

      const response = await axios.post('https://api.gumroad.com/v2/licenses/verify', params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 8000,
      });

      const data = response.data;

      if (data.success && data.purchase) {
        if (data.purchase.refunded || data.purchase.chargebacked) {
          return { success: false, message: 'License was refunded or charged back.' };
        }

        // Guardar la licencia activada en SQLite
        const encryptedKey = encryptText(key);
        const userEmail = data.purchase.email || '';

        settingsRepository.setSetting(ConfigKey.GUMROAD_LICENSE_KEY, encryptedKey, true);
        settingsRepository.setSetting(ConfigKey.GUMROAD_LICENSE_EMAIL, userEmail, false);
        settingsRepository.setSetting(ConfigKey.APP_ACTIVATED, 'true', false);

        logger.info(`[License] App successfully activated for ${userEmail}`);

        return {
          success: true,
          message: 'License validated and activated successfully!',
          status: {
            isActivated: true,
            licenseKey: `${key.slice(0, 8)}...`,
            email: userEmail,
            productName: data.purchase.product_name || 'Short-IA Studio',
          },
        };
      }

      return { success: false, message: 'Invalid Gumroad license key.' };
    } catch (error: unknown) {
      const errorMsg = axios.isAxiosError(error)
        ? error.response?.data?.message || 'Invalid Gumroad license'
        : error instanceof Error
          ? error.message
          : String(error);

      return { success: false, message: `Error validating license: ${errorMsg}` };
    }
  }

  /**
   * Desactivar licencia localmente.
   */
  public static deactivate(): { success: boolean; message: string } {
    settingsRepository.setSetting(ConfigKey.APP_ACTIVATED, 'false', false);
    settingsRepository.setSetting(ConfigKey.GUMROAD_LICENSE_KEY, '', true);

    return { success: true, message: 'License deactivated successfully.' };
  }
}
