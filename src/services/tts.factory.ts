import { TTSProviderOption } from '@short-ia/shared';
import { ITTSService, TTSProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';

/**
 * Factory que instancia el servicio TTS correcto
 * según la configuración del sistema o parámetros solicitados.
 *
 * La importación es dinámica para no fallar si faltan dependencias
 * de proveedores que no se van a usar.
 */
export function createTTSService(provider?: TTSProvider, model?: string): ITTSService {
  const activeProvider: TTSProvider =
    provider ?? (configService.getConfig().TTS_PROVIDER as TTSProvider);

  logger.info(`[TTSFactory] Usando proveedor TTS: ${activeProvider}`);

  switch (activeProvider) {
    case TTSProviderOption.ELEVENLABS: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ElevenLabsService } = require('./elevenlabs.service') as {
        ElevenLabsService: new (model?: string) => ITTSService;
      };

      return new ElevenLabsService(model);
    }

    case TTSProviderOption.OPENAI: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAITTSService } = require('./openai-tts.service') as {
        OpenAITTSService: new (model?: string) => ITTSService;
      };

      return new OpenAITTSService(model);
    }

    case TTSProviderOption.GEMINI:
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiTTSService } = require('./gemini-tts.service') as {
        GeminiTTSService: new (model?: string) => ITTSService;
      };

      return new GeminiTTSService(model);
    }
  }
}

/**
 * Retorna el nombre del proveedor TTS activo.
 */
export function getActiveTTSProvider(): string {
  return configService.getConfig().TTS_PROVIDER;
}
