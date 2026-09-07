import { i18nBackend } from '@i18n';
import { Provider } from '@short-ia/shared';
import { GenerateTextOptions, Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { flowBridgeService, FlowTaskPlatform } from './flow-bridge.service';
import { buildSystemPrompt, buildUserPrompt } from './openai.service';
import { performWebResearch } from './web-search.service';

/**
 * Servicio de LLM ejecutado a través del navegador mediante Short-IA Web Bridge (extensión de Chrome).
 * Utiliza la sesión activa del usuario en Gemini Chat (gemini.google.com) o ChatGPT (chatgpt.com),
 * permitiendo generar guiones de alta calidad sin necesidad de API Keys ni costes de tokens.
 */
export class ExtensionLLMService implements ILLMService {
  private platform: FlowTaskPlatform;

  constructor(platform: FlowTaskPlatform = Provider.GEMINI_WEB) {
    this.platform = platform;
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    logger.info(
      `[ExtensionLLM] Iniciando generación de guión para tema: "${topic}" vía extensión (${this.platform})...`,
    );

    let factsContext = '';
    if (options?.web_search) {
      factsContext = await performWebResearch(topic, options.jobId);
    }

    const systemPrompt = buildSystemPrompt(options);
    const userPrompt = buildUserPrompt(topic, options, factsContext);

    // Prompt enriquecido para exigir respuesta JSON estricta desde chats web
    const fullPrompt = `${systemPrompt}\n\n=========================================\nINSTRUCCIÓN CRÍTICA DE FORMATO:\nDevuelve EXCLUSIVAMENTE el objeto JSON válido que describe el guión. Encapsúlalo dentro de un bloque \`\`\`json ... \`\`\`. No incluyas introducciones, saludos ni explicaciones antes o después del JSON.\n=========================================\n\n${userPrompt}`;

    const rawResponse = await flowBridgeService.enqueueText(fullPrompt, this.platform, {
      topic,
      targetDuration: options?.target_duration_seconds,
    });

    const parsed = safeParseJSON(rawResponse);
    const validation = validateGuion(parsed);

    if (!validation.success || !validation.data) {
      logger.error(
        `[ExtensionLLM] Error al validar guión generado por extensión:\n${JSON.stringify(rawResponse, null, 2)}`,
      );

      throw new Error(
        i18nBackend.t('openai.invalidScript', { errors: validation.errors?.join(', ') || '' }),
      );
    }

    logger.info(
      `[ExtensionLLM] Guión generado con éxito por la extensión: ${validation.data.escenas.length} escenas ✓`,
    );

    return validation.data;
  }

  async generateText(prompt: string, options?: GenerateTextOptions): Promise<string> {
    logger.info(
      `[ExtensionLLM] Solicitando generación de texto vía extensión (${this.platform})...`,
    );

    let fullPrompt = '';

    if (options?.systemPrompt) {
      fullPrompt += `${options.systemPrompt}\n\n`;
    }

    if (options?.responseJson) {
      fullPrompt += `=========================================\nINSTRUCCIÓN CRÍTICA DE FORMATO:\nDevuelve EXCLUSIVAMENTE el objeto JSON válido solicitado dentro de un bloque \`\`\`json ... \`\`\`. No incluyas introducciones, saludos ni explicaciones antes o después del JSON.\n=========================================\n\n`;
    }

    fullPrompt += prompt;

    return await flowBridgeService.enqueueText(fullPrompt, this.platform, options?.context);
  }

  async generateRawText(prompt: string, context?: any): Promise<string> {
    return this.generateText(prompt, { responseJson: true, context });
  }
}
