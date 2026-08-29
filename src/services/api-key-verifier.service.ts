import { GoogleGenerativeAI } from '@google/generative-ai';
import { i18nBackend } from '@i18n';
import { Provider } from '@short-ia/shared';
import axios from 'axios';

export interface KeyTestResult {
  success: boolean;
  message: string;
  provider: string;
}

export class ApiKeyVerifierService {
  /**
   * Limpia y traduce mensajes de error técnicos a lenguaje claro usando i18nBackend.
   */
  private static formatErrorMessage(err: unknown, providerName: string): string {
    let rawMsg = '';
    if (axios.isAxiosError(err)) {
      rawMsg = err.response?.data?.error?.message || err.response?.data?.message || err.message;
    } else if (err instanceof Error) {
      rawMsg = err.message;
    } else {
      rawMsg = String(err);
    }

    const lower = rawMsg.toLowerCase();

    // Detección de claves inválidas o no autorizadas (400, 401, 403, API_KEY_INVALID, etc.)
    if (
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid') ||
      lower.includes('invalid api key') ||
      lower.includes('invalid_api_key') ||
      lower.includes('key not found') ||
      lower.includes('400 bad request') ||
      lower.includes('401') ||
      lower.includes('403') ||
      lower.includes('unauthorized') ||
      lower.includes('forbidden')
    ) {
      return i18nBackend.t('verifier.invalidKey', { provider: providerName });
    }

    // Detección de cuotas o saldo agotado (429, RESOURCE_EXHAUSTED, quota, insufficient_quota)
    if (
      lower.includes('resource_exhausted') ||
      lower.includes('quota') ||
      lower.includes('insufficient_quota') ||
      lower.includes('429')
    ) {
      return i18nBackend.t('verifier.quotaExhausted', { provider: providerName });
    }

    // Detección de errores de red o tiempo de espera
    if (
      lower.includes('econnrefused') ||
      lower.includes('etimedout') ||
      lower.includes('timeout') ||
      lower.includes('network error')
    ) {
      return i18nBackend.t('verifier.networkError', { provider: providerName });
    }

    // Limpieza agresiva de URLs, JSONs RPC y prefijos de librerías
    let cleaned = rawMsg
      .replace(/\[GoogleGenerativeAI Error\]:\s*/gi, '')
      .replace(/Error fetching from https?:\/\/[^\s:]+:\s*/gi, '')
      .replace(/\[\s*\{[\s\S]*\}\s*\]/gi, '')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\[\d{3}\s+[^\]]+\]/gi, '')
      .trim();

    if (!cleaned || cleaned.length < 3) {
      cleaned = i18nBackend.t('verifier.genericRejected');
    }

    return i18nBackend.t('verifier.errorPrefix', { provider: providerName, error: cleaned });
  }

  /**
   * Pruebas individuales encapsuladas en métodos privados
   */
  private static async testGeminiKey(key: string): Promise<void> {
    try {
      const res = await axios.get(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
        { timeout: 7000 },
      );

      if (res.status === 200) {
        return;
      }
    } catch (apiErr: unknown) {
      if (axios.isAxiosError(apiErr) && apiErr.response?.status === 400) {
        throw apiErr;
      }

      const ai = new GoogleGenerativeAI(key);
      const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
      await model.generateContent('Hola');

      return;
    }

    throw new Error('Respuesta o formato de API no válido');
  }

  private static async testOpenAIKey(key: string): Promise<void> {
    const res = await axios.get('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
      timeout: 6000,
    });

    if (res.status !== 200) {
      throw new Error(`Respuesta HTTP ${res.status}`);
    }
  }

  private static async testElevenLabsKey(key: string): Promise<void> {
    const res = await axios.get('https://api.elevenlabs.io/v1/user', {
      headers: { 'xi-api-key': key },
      timeout: 6000,
    });

    if (res.status !== 200) {
      throw new Error(`Respuesta HTTP ${res.status}`);
    }
  }

  private static async testPexelsKey(key: string): Promise<void> {
    const res = await axios.get('https://api.pexels.com/v1/search?query=nature&per_page=1', {
      headers: { Authorization: key },
      timeout: 6000,
    });

    if (res.status !== 200) {
      throw new Error(`Respuesta HTTP ${res.status}`);
    }
  }

  private static async testPixabayKey(key: string): Promise<void> {
    const res = await axios.get(
      `https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=nature&per_page=3`,
      { timeout: 6000 },
    );

    if (res.status !== 200 || !res.data?.hits) {
      throw new Error('Respuesta o formato de API no válido');
    }
  }

  private static async testOpenRouterKey(key: string): Promise<void> {
    const res = await axios.get('https://openrouter.ai/api/v1/auth/key', {
      headers: { Authorization: `Bearer ${key}` },
      timeout: 6000,
    });

    if (res.status !== 200) {
      throw new Error(`Respuesta HTTP ${res.status}`);
    }
  }

  private static async testUnsplashKey(key: string): Promise<void> {
    const res = await axios.get('https://api.unsplash.com/photos?per_page=1', {
      headers: { Authorization: `Client-ID ${key}` },
      timeout: 6000,
    });

    if (res.status !== 200) {
      throw new Error(`Respuesta HTTP ${res.status}`);
    }
  }

  private static async testFreesoundKey(key: string): Promise<void> {
    const res = await axios.get(
      `https://freesound.org/apiv2/search/text/?query=music&token=${encodeURIComponent(key)}&page_size=1`,
      { timeout: 6000 },
    );

    if (res.status !== 200 || !res.data) {
      throw new Error('Respuesta o formato de API no válido');
    }
  }

  private static async testJamendoKey(key: string): Promise<void> {
    const res = await axios.get(
      `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(key)}&limit=1`,
      { timeout: 6000 },
    );

    if (res.status !== 200 || !res.data?.results) {
      throw new Error('Respuesta o formato de API no válido');
    }
  }

  /**
   * Probar validez de una API key para un proveedor específico.
   */
  public static async testKey(provider: string, rawKey?: string): Promise<KeyTestResult> {
    let key = rawKey?.trim();
    const providerName = provider.charAt(0).toUpperCase() + provider.slice(1);

    // Si la clave no viene, está vacía o viene enmascarada (ej. AIza...9876 o asteriscos), recuperar la clave real privada
    if (!key || key.includes('...') || key.includes('*')) {
      const { configService } = require('./config.service');
      const fullConfig = configService.getConfig();

      const keyFieldMap: Record<string, string | undefined> = {
        gemini: fullConfig.GEMINI_API_KEY,
        openai: fullConfig.OPENAI_API_KEY,
        openrouter: fullConfig.OPEN_ROUTER_API_KEY,
        elevenlabs: fullConfig.ELEVENLABS_API_KEY,
        pexels: fullConfig.PEXELS_API_KEY,
        pixabay: fullConfig.PIXABAY_API_KEY,
        unsplash: fullConfig.UNSPLASH_API_KEY,
        freesound: fullConfig.FREESOUND_API_KEY,
        jamendo: fullConfig.JAMENDO_CLIENT_ID,
      };

      key = keyFieldMap[provider.toLowerCase()]?.trim();
    }

    if (!key) {
      return {
        success: false,
        message: i18nBackend.t('verifier.noKey', { provider: providerName }),
        provider,
      };
    }

    try {
      const normalized = provider.toLowerCase();

      if (normalized === Provider.GEMINI) {
        await this.testGeminiKey(key);
      } else if (normalized === Provider.OPENAI) {
        await this.testOpenAIKey(key);
      } else if (normalized === Provider.ELEVENLABS) {
        await this.testElevenLabsKey(key);
      } else if (normalized === Provider.PEXELS) {
        await this.testPexelsKey(key);
      } else if (normalized === Provider.PIXABAY) {
        await this.testPixabayKey(key);
      } else if (normalized === Provider.OPENROUTER) {
        await this.testOpenRouterKey(key);
      } else if (normalized === Provider.UNSPLASH) {
        await this.testUnsplashKey(key);
      } else if (normalized === Provider.FREESOUND) {
        await this.testFreesoundKey(key);
      } else if (normalized === Provider.JAMENDO) {
        await this.testJamendoKey(key);
      } else {
        return {
          success: false,
          message: i18nBackend.t('verifier.unsupported', { provider: providerName }),
          provider,
        };
      }

      return {
        success: true,
        message: i18nBackend.t('verifier.success', { provider: providerName }),
        provider,
      };
    } catch (err: unknown) {
      return {
        success: false,
        message: this.formatErrorMessage(err, providerName),
        provider,
      };
    }
  }
}
