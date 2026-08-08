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
   * Consultar el estado de activación local de la licencia de Gumroad.
   */
  public static getStatus(): LicenseStatus {
    const rawKey = settingsRepository.getSetting('GUMROAD_LICENSE_KEY');
    const rawEmail = settingsRepository.getSetting('GUMROAD_LICENSE_EMAIL');
    const rawStatus = settingsRepository.getSetting('APP_ACTIVATED');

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
   */
  public static async verifyAndActivate(
    licenseKey: string,
    productPermalink?: string,
  ): Promise<{ success: boolean; message: string; status?: LicenseStatus }> {
    const key = licenseKey.trim();

    if (!key) {
      return { success: false, message: 'La clave de licencia no puede estar vacía.' };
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
          return { success: false, message: 'La licencia fue reembolsada o anulada.' };
        }

        // Guardar la licencia activada en SQLite
        const encryptedKey = encryptText(key);
        const userEmail = data.purchase.email || '';

        settingsRepository.setSetting('GUMROAD_LICENSE_KEY', encryptedKey, true);
        settingsRepository.setSetting('GUMROAD_LICENSE_EMAIL', userEmail, false);
        settingsRepository.setSetting('APP_ACTIVATED', 'true', false);

        logger.info(`[Licencia] App activada exitosamente para ${userEmail}`);

        return {
          success: true,
          message: '¡Licencia validada y activada con éxito!',
          status: {
            isActivated: true,
            licenseKey: `${key.slice(0, 8)}...`,
            email: userEmail,
            productName: data.purchase.product_name || 'Short-IA Studio',
          },
        };
      }

      return { success: false, message: 'Clave de licencia de Gumroad no válida.' };
    } catch (error: unknown) {
      const errorMsg = axios.isAxiosError(error)
        ? error.response?.data?.message || 'Licencia inválida en Gumroad'
        : error instanceof Error
          ? error.message
          : String(error);

      return { success: false, message: `Error al validar la licencia: ${errorMsg}` };
    }
  }

  /**
   * Desactivar licencia localmente.
   */
  public static deactivate(): { success: boolean; message: string } {
    settingsRepository.setSetting('APP_ACTIVATED', 'false', false);
    settingsRepository.setSetting('GUMROAD_LICENSE_KEY', '', true);

    return { success: true, message: 'Licencia desactivada correctamente.' };
  }
}
