import OpenAI from 'openai';
import { resolveLanguageName } from '../shared/app-constants';
import { Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { buildSystemPrompt } from './openai.service';
import { performWebResearch } from './web-search.service';

/**
 * OpenRouter es compatible con la API de OpenAI,
 * simplemente usa una base URL diferente y soporta cientos de modelos.
 */
import { configService } from './config.service';

export class OpenRouterService implements ILLMService {
  private client: OpenAI;
  private model: string;

  constructor() {
    const config = configService.getConfig();
    const apiKey = config.OPEN_ROUTER_API_KEY;

    if (!apiKey) {
      throw new Error('OPEN_ROUTER_API_KEY no está configurada');
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
      defaultHeaders: {
        'HTTP-Referer': 'https://short-ia.app',
        'X-Title': 'Short-IA',
      },
    });

    this.model = config.OPEN_ROUTER_MODEL!;
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    const activeModel = options?.openrouter_model || this.model;

    logger.info(`[OpenRouter] Generando guión para: "${topic}"`, { model: activeModel });

    const targetDurationSeconds = options?.target_duration_seconds ?? 60;
    const numScenes = options?.num_scenes ?? 6;
    const targetWords = Math.round(targetDurationSeconds * 2.6);
    const wordsPerScene = Math.round(targetWords / numScenes);

    const feedbackSection = options?.feedback
      ? `\nREGENERACIÓN POR CORRECCIÓN DE ERROR:
El usuario ha detectado un error en el guión anterior y ha dado el siguiente feedback: "${options.feedback}"
Por favor, reescribe el guión corrigiendo el error indicado y manteniendo la estructura y los demás elementos que estaban bien.
`
      : '';

    let factsContext = '';
    if (options?.web_search) {
      factsContext = await performWebResearch(topic, options.jobId);
    }

    const researchSection = factsContext
      ? `\nINFORMACIÓN EN TIEMPO REAL RECOPILADA DE BÚSQUEDA EN GOOGLE:\n"${factsContext}"\nUtiliza estos datos verificados como base factual principal para el guión.\n`
      : '';

    const systemPrompt = buildSystemPrompt(options);

    const userPrompt = `Genera un guión viral para un video corto sobre el siguiente tema:

TEMA: ${topic}
${feedbackSection}
${researchSection}
CONFIGURACIÓN DE DURACIÓN Y RITMO (CUMPLIMIENTO OBLIGATORIO):
- Tono: ${options?.tone ?? 'educativo y dinámico'}
- IDIOMA OBLIGATORIO DEL GUIÓN: ${resolveLanguageName(options?.language).toUpperCase()} (${(options?.language ?? 'en').toUpperCase()})
- Plataforma: ${options?.platform ?? 'YouTube Shorts / TikTok'}
- DURACIÓN OBJETIVO TOTAL: ${targetDurationSeconds} segundos
- NÚMERO DE ESCENAS: ${numScenes} escenas
- CANTIDAD TOTAL DE PALABRAS HABLADAS REQUERIDAS: ~${targetWords} palabras en total (~${wordsPerScene} palabras por escena).

REGLA CRÍTICA DE CIERRE: La última escena DEBE tener una conclusión o lección clara y completa. NUNCA dejes la última oración sin terminar ni suspendida con puntos suspensivos.

IMPORTANTE: Responde ÚNICAMENTE con el JSON puro, sin bloques de código markdown ni texto adicional.
Genera el JSON del guión ahora:`;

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
    if (!content) throw new Error('[OpenRouter] Respuesta vacía del modelo');

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      logger.error(
        `[OpenRouter] Guión inválido. Estructura parseada:\n${JSON.stringify(raw, null, 2)}`,
      );

      throw new Error(`[OpenRouter] Guión inválido: ${validation.errors?.join(', ')}`);
    }

    logger.info(`[OpenRouter] Guión generado: ${validation.data.escenas.length} escenas`, {
      model: this.model,
    });

    return validation.data;
  }
}
