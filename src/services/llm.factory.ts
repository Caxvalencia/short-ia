import { i18nBackend } from '@i18n';
import { LLMProviderOption, Provider } from '@short-ia/shared';
import { ILLMService, LLMProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';
import { FlowTaskPlatform } from './flow-bridge.service';

/**
 * Factory que instancia el servicio LLM correcto
 * según la configuración del sistema.
 *
 * La importación es dinámica para no fallar si faltan claves de
 * proveedores que no se van a usar.
 */
export function createLLMService(provider?: LLMProvider, model?: string): ILLMService {
  const activeProvider: LLMProvider =
    provider ?? (configService.getConfig().LLM_PROVIDER as LLMProvider);

  logger.info(
    i18nBackend.t('llmFactory.usingProvider', {
      provider: activeProvider,
      model: model ? ` (${model})` : '',
    }),
  );

  switch (activeProvider) {
    case LLMProviderOption.OPENAI: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAIService } = require('./openai.service') as {
        OpenAIService: new (overrideModel?: string) => ILLMService;
      };

      return new OpenAIService(model);
    }

    case LLMProviderOption.OPENROUTER: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenRouterService } = require('./openrouter.service') as {
        OpenRouterService: new (overrideModel?: string) => ILLMService;
      };

      return new OpenRouterService(model);
    }

    case LLMProviderOption.GEMINI_WEB: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ExtensionLLMService } = require('./extension-llm.service') as {
        ExtensionLLMService: new (platform: FlowTaskPlatform) => ILLMService;
      };

      return new ExtensionLLMService(Provider.GEMINI_WEB);
    }

    case LLMProviderOption.CHATGPT_WEB: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ExtensionLLMService } = require('./extension-llm.service') as {
        ExtensionLLMService: new (platform: FlowTaskPlatform) => ILLMService;
      };

      return new ExtensionLLMService(Provider.CHATGPT_WEB);
    }

    case LLMProviderOption.GEMINI:
    default: {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { GeminiService } = require('./gemini.service') as {
        GeminiService: new (overrideModel?: string) => ILLMService;
      };

      return new GeminiService(model);
    }
  }
}

/**
 * Retorna el nombre legible del proveedor activo.
 */
export function getActiveLLMProvider(): string {
  return configService.getConfig().LLM_PROVIDER;
}

/**
 * Genera texto o JSON utilizando de forma centralizada el proveedor y modelo LLM configurado.
 */
export async function generateTextWithCentralLLM(
  prompt: string,
  options?: import('../types/script.types').GenerateTextOptions & {
    provider?: LLMProvider;
    model?: string;
  },
): Promise<string> {
  const service = createLLMService(options?.provider, options?.model);

  return service.generateText(prompt, options);
}
