import { GeminiTtsModels, TTSProviderOption } from '@short-ia/shared';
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
    case TTSProviderOption.ELEVENLABS: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ElevenLabsService } = require('./elevenlabs.service') as {
        ElevenLabsService: new () => ITTSService;
      };

      return new ElevenLabsService();
    }

    case TTSProviderOption.OPENAI: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAITTSService } = require('./openai-tts.service') as {
        OpenAITTSService: new () => ITTSService;
      };

      return new OpenAITTSService();
    }

    case TTSProviderOption.GEMINI_2_5_FLASH: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService(GeminiTtsModels.FLASH_TTS_2_5);
    }

    case TTSProviderOption.GEMINI_2_5_PRO: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService(GeminiTtsModels.PRO_TTS_2_5);
    }

    case TTSProviderOption.GEMINI_3_1_FLASH_PREVIEW: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService(GeminiTtsModels.FLASH_TTS_3_1_PREVIEW);
    }

    case TTSProviderOption.GEMINI:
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
