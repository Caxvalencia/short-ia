import axios from 'axios';
import { config } from './config';

interface CachedLicense {
  isValid: boolean;
  email?: string;
  checkedAt: number;
  productName?: string;
}

// Caché en memoria para evitar saturar el rate limit de Gumroad (TTL 24 horas)
const LICENSE_CACHE = new Map<string, CachedLicense>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

export class GumroadService {
  /**
   * Valida una clave de licencia contra la API de Gumroad con caché local.
   */
  public static async verifyLicense(licenseKey?: string): Promise<{
    valid: boolean;
    message: string;
    email?: string;
  }> {
    if (!licenseKey) {
      return { valid: false, message: 'Clave de licencia no proporcionada.' };
    }

    const trimmedKey = licenseKey.trim();

    // Clave de prueba / dev en local
    if (process.env.NODE_ENV === 'development' && trimmedKey === 'DEV-TEST-LICENSE') {
      return {
        valid: true,
        message: 'Licencia de desarrollo válida.',
        email: 'dev@experimentarium.dev',
      };
    }

    // 1. Revisar caché
    const cached = LICENSE_CACHE.get(trimmedKey);
    const now = Date.now();
    if (cached && now - cached.checkedAt < CACHE_TTL_MS) {
      if (cached.isValid) {
        return { valid: true, message: 'Licencia válida (en caché).', email: cached.email };
      } else {
        return { valid: false, message: 'Licencia inválida (en caché).' };
      }
    }

    // 2. Consultar API oficial de Gumroad
    try {
      const params = new URLSearchParams();
      params.append('license_key', trimmedKey);
      if (config.gumroadProductPermalink) {
        params.append('product_permalink', config.gumroadProductPermalink);
      }
      if (config.gumroadAccessToken) {
        params.append('access_token', config.gumroadAccessToken);
      }

      const response = await axios.post('https://api.gumroad.com/v2/licenses/verify', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 10000,
      });

      const data = response.data;

      if (data && data.success && data.purchase) {
        if (data.purchase.refunded || data.purchase.chargebacked) {
          LICENSE_CACHE.set(trimmedKey, { isValid: false, checkedAt: now });
          return { valid: false, message: 'La licencia fue reembolsada o anulada.' };
        }

        const email = data.purchase.email || '';
        LICENSE_CACHE.set(trimmedKey, {
          isValid: true,
          email,
          checkedAt: now,
          productName: data.purchase.product_name,
        });

        console.log(`[GumroadService] Licencia verificada con éxito para: ${email}`);
        return { valid: true, message: 'Licencia verificada con éxito.', email };
      }

      LICENSE_CACHE.set(trimmedKey, { isValid: false, checkedAt: now });
      return { valid: false, message: 'Licencia inválida en Gumroad.' };
    } catch (err: unknown) {
      const errorMsg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : err instanceof Error
          ? err.message
          : String(err);

      console.error(
        `[GumroadService] Error al validar licencia (${trimmedKey.slice(0, 8)}...): ${errorMsg}`,
      );

      // Si la API de Gumroad devuelve 404/invalid key
      return { valid: false, message: `Error validando licencia: ${errorMsg}` };
    }
  }
}
