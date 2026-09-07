import { i18nBackend } from '@i18n';
import OpenAI from 'openai';
import { GenerateTextOptions, Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { buildSystemPrompt, buildUserPrompt } from './openai.service';
import { performWebResearch } from './web-search.service';

/**
 * OpenRouter es compatible con la API de OpenAI,
 * simplemente usa una base URL diferente y soporta cientos de modelos.
 */
import { configService } from './config.service';

export class OpenRouterService implements ILLMService {
  private client: OpenAI;
  private model: string;

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const apiKey = config.OPEN_ROUTER_API_KEY;

    if (!apiKey) {
      throw new Error(i18nBackend.t('openrouter.noApiKey'));
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
      defaultHeaders: {
        'HTTP-Referer': 'https://short-ia.app',
        'X-Title': 'Short-IA',
      },
    });

    this.model = overrideModel ?? config.OPEN_ROUTER_MODEL!;
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    const activeModel = options?.llm_model || options?.openrouter_model || this.model;

    logger.info(i18nBackend.t('openrouter.generatingScript', { topic, model: activeModel }));

    let factsContext = '';
    if (options?.web_search) {
      factsContext = await performWebResearch(topic, options.jobId);
    }

    const systemPrompt = buildSystemPrompt(options);
    const userPrompt = buildUserPrompt(topic, options, factsContext);

    const response = await this.client.chat.completions.create({
      model: activeModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],

      temperature: 0.8,
      max_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error(i18nBackend.t('openrouter.emptyResponse'));
    }

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);

    if (!validation.success || !validation.data) {
      logger.error(
        `[OpenRouter] Guión inválido. Estructura parseada:\n${JSON.stringify(raw, null, 2)}`,
      );

      throw new Error(
        i18nBackend.t('openrouter.invalidScript', { errors: validation.errors?.join(', ') || '' }),
      );
    }

    logger.info(
      i18nBackend.t('openrouter.scriptGenerated', { count: validation.data.escenas.length }),
    );

    return validation.data;
  }

  async generateText(prompt: string, options?: GenerateTextOptions): Promise<string> {
    const activeModel = options?.model ?? this.model;
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

    if (options?.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }

    messages.push({ role: 'user', content: prompt });

    const response = await this.client.chat.completions.create({
      model: activeModel,
      messages,
      ...(options?.responseJson ? { response_format: { type: 'json_object' } } : {}),
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 4000,
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error(i18nBackend.t('openrouter.emptyResponse'));
    }

    return content;
  }
}
