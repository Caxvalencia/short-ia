import { ITTSService, TTSProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';

/**
 * Factory que instancia el servicio TTS correcto
 * según la configuración del sistema.
 *
 * La importación es dinámica para no fallar si faltan dependencias
 * de proveedores que no se van a usar.
 */
export function createTTSService(provider?: TTSProvider): ITTSService {
  const activeProvider: TTSProvider =
    provider ?? (configService.getConfig().TTS_PROVIDER as TTSProvider);

  logger.info(`[TTSFactory] Usando proveedor TTS: ${activeProvider}`);

  switch (activeProvider) {
    case 'elevenlabs': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ElevenLabsService } = require('./elevenlabs.service') as {
        ElevenLabsService: new () => ITTSService;
      };

      return new ElevenLabsService();
    }

    case 'openai': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAITTSService } = require('./openai-tts.service') as {
        OpenAITTSService: new () => ITTSService;
      };

      return new OpenAITTSService();
    }

    case 'gemini-2.5-flash-tts': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService('gemini-2.5-flash-preview-tts');
    }

    case 'gemini-2.5-pro-tts': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService('gemini-2.5-pro-preview-tts');
    }

    case 'gemini-3.1-flash-tts-preview': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService('gemini-3.1-flash-tts-preview');
    }

    case 'gemini':
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new () => ITTSService;
      };

      return new GeminiTTSService();
    }
  }
}

/**
 * Retorna el nombre del proveedor TTS activo.
 */
export function getActiveTTSProvider(): string {
  return configService.getConfig().TTS_PROVIDER;
}
