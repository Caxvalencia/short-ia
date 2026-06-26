import {
  ILLMService,
  LLMProvider,
} from '../types/script.types';
import { logger } from '../utils/logger';

/**
 * Factory que instancia el servicio LLM correcto
 * según la variable de entorno LLM_PROVIDER.
 *
 * La importación es dinámica para no fallar si faltan claves de
 * proveedores que no se van a usar.
 */
export function createLLMService(provider?: LLMProvider): ILLMService {
  const activeProvider: LLMProvider =
    (provider ?? (process.env['LLM_PROVIDER'] as LLMProvider)) ?? 'gemini';

  logger.info(`[LLMFactory] Usando proveedor LLM: ${activeProvider}`);

  switch (activeProvider) {
    case 'openai': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAIService } = require('./openai.service') as {
        OpenAIService: new () => ILLMService;
      };
      return new OpenAIService();
    }

    case 'openrouter': {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenRouterService } = require('./openrouter.service') as {
        OpenRouterService: new () => ILLMService;
      };
      return new OpenRouterService();
    }

    case 'gemini':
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
  return process.env['LLM_PROVIDER'] ?? 'gemini';
}
