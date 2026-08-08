import { LLMProviderOption } from '@short-ia/shared';
import { ILLMService, LLMProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';

/**
 * Factory que instancia el servicio LLM correcto
 * según la configuración del sistema.
 *
 * La importación es dinámica para no fallar si faltan claves de
 * proveedores que no se van a usar.
 */
export function createLLMService(provider?: LLMProvider): ILLMService {
  const activeProvider: LLMProvider =
    provider ?? (configService.getConfig().LLM_PROVIDER as LLMProvider);

  logger.info(`[LLMFactory] Usando proveedor LLM: ${activeProvider}`);

  switch (activeProvider) {
    case LLMProviderOption.OPENAI: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAIService } = require('./openai.service') as {
        OpenAIService: new () => ILLMService;
      };

      return new OpenAIService();
    }

    case LLMProviderOption.OPENROUTER: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenRouterService } = require('./openrouter.service') as {
        OpenRouterService: new () => ILLMService;
      };

      return new OpenRouterService();
    }

    case LLMProviderOption.GEMINI:
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiService } = require('./gemini.service') as {
        GeminiService: new () => ILLMService;
      };

      return new GeminiService();
    }
  }
}

/**
 * Retorna el nombre legible del proveedor activo.
 */
export function getActiveLLMProvider(): string {
  return configService.getConfig().LLM_PROVIDER;
}
