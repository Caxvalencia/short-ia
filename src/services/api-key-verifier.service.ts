import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';

export interface KeyTestResult {
  success: boolean;
  message: string;
  provider: string;
}

export class ApiKeyVerifierService {
  /**
   * Limpia y traduce mensajes de error técnicos a lenguaje claro para el usuario final.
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
      return `La clave API Key de ${providerName} es incorrecta o no tiene permisos. Revisa que esté bien copiada.`;
    }

    // Detección de cuotas o saldo agotado (429, RESOURCE_EXHAUSTED, quota, insufficient_quota)
    if (
      lower.includes('resource_exhausted') ||
      lower.includes('quota') ||
      lower.includes('insufficient_quota') ||
      lower.includes('429')
    ) {
      return `La cuenta de ${providerName} ha alcanzado su límite de cuotas o no tiene saldo disponible.`;
    }

    // Detección de errores de red o tiempo de espera
    if (
      lower.includes('econnrefused') ||
      lower.includes('etimedout') ||
      lower.includes('timeout') ||
      lower.includes('network error')
    ) {
      return `No se pudo conectar con los servidores de ${providerName}. Revisa tu conexión a internet.`;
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
      cleaned = 'La clave fue rechazada por el servidor del proveedor.';
    }

    return `Error en ${providerName}: ${cleaned}`;
  }

  /**
   * Probar validez de una API key para un proveedor específico.
   */
  public static async testKey(provider: string, rawKey?: string): Promise<KeyTestResult> {
    const key = rawKey?.trim();
    const providerName = provider.charAt(0).toUpperCase() + provider.slice(1);

    if (!key) {
      return {
        success: false,
        message: `Por favor ingresa una API Key para ${providerName} antes de probar.`,
        provider,
      };
    }

    try {
      switch (provider.toLowerCase()) {
        case 'gemini': {
          const ai = new GoogleGenerativeAI(key);
          const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
          await model.generateContent('Hola');

          return {
            success: true,
            message: '¡Conexión exitosa! La API Key de Gemini funciona correctamente.',
            provider,
          };
        }

        case 'openai': {
          const res = await axios.get('https://api.openai.com/v1/models', {
            headers: { Authorization: `Bearer ${key}` },
            timeout: 6000,
          });

          if (res.status === 200) {
            return {
              success: true,
              message: '¡Conexión exitosa! La API Key de OpenAI funciona correctamente.',
              provider,
            };
          }

          throw new Error(`Respuesta HTTP ${res.status}`);
        }

        case 'elevenlabs': {
          const res = await axios.get('https://api.elevenlabs.io/v1/user', {
            headers: { 'xi-api-key': key },
            timeout: 6000,
          });

          if (res.status === 200) {
            return {
              success: true,
              message: '¡Conexión exitosa! La API Key de ElevenLabs funciona correctamente.',
              provider,
            };
          }

          throw new Error(`Respuesta HTTP ${res.status}`);
        }

        case 'pexels': {
          const res = await axios.get('https://api.pexels.com/v1/search?query=nature&per_page=1', {
            headers: { Authorization: key },
            timeout: 6000,
          });

          if (res.status === 200) {
            return {
              success: true,
              message: '¡Conexión exitosa! La API Key de Pexels funciona correctamente.',
              provider,
            };
          }

          throw new Error(`Respuesta HTTP ${res.status}`);
        }

        case 'pixabay': {
          const res = await axios.get(
            `https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=nature&per_page=3`,
            {
              timeout: 6000,
            },
          );

          if (res.status === 200 && res.data?.hits) {
            return {
              success: true,
              message: '¡Conexión exitosa! La API Key de Pixabay funciona correctamente.',
              provider,
            };
          }

          throw new Error('Respuesta o formato de API no válido');
        }

        case 'openrouter': {
          const res = await axios.get('https://openrouter.ai/api/v1/auth/key', {
            headers: { Authorization: `Bearer ${key}` },
            timeout: 6000,
          });

          if (res.status === 200) {
            return {
              success: true,
              message: '¡Conexión exitosa! La API Key de OpenRouter funciona correctamente.',
              provider,
            };
          }

          throw new Error(`Respuesta HTTP ${res.status}`);
        }

        default:
          return {
            success: false,
            message: `Proveedor no soportado: ${providerName}`,
            provider,
          };
      }
    } catch (err: unknown) {
      return {
        success: false,
        message: this.formatErrorMessage(err, providerName),
        provider,
      };
    }
  }
}
