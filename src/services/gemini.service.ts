import { GoogleGenerativeAI } from '@google/generative-ai';
import { ILLMService, Guion, ScriptOptions } from '../types/script.types';
import { validateGuion, safeParseJSON } from '../utils/validator';
import { logger } from '../utils/logger';
import { OPENAI_SYSTEM_PROMPT } from './openai.service';

export class GeminiService implements ILLMService {
  private genAI: GoogleGenerativeAI;
  private textModel: string;

  constructor() {
    const apiKey = process.env['GEMINI_API_KEY'];
    if (!apiKey) throw new Error('GEMINI_API_KEY no está configurada');
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.textModel = process.env['GEMINI_TEXT_MODEL'] ?? 'gemini-2.5-flash';
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    logger.info(`[Gemini] Generando guión para: "${topic}"`, { model: this.textModel });

    const model = this.genAI.getGenerativeModel({
      model: this.textModel,
      systemInstruction: OPENAI_SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.8,
        maxOutputTokens: 4000,
      },
    });

    const userPrompt = `Genera un guión viral para un video corto sobre el siguiente tema:

TEMA: ${topic}

CONFIGURACIÓN:
- Tono: ${options?.tone ?? 'educativo y dinámico'}
- Idioma: ${options?.language ?? 'español'}
- Plataforma: ${options?.platform ?? 'YouTube Shorts / TikTok'}
- Duración objetivo: ${options?.target_duration_seconds ?? 60} segundos
- Número de escenas: ${options?.num_scenes ?? 6} escenas

Genera el JSON del guión ahora:`;

    const result = await model.generateContent(userPrompt);
    const content = result.response.text();

    if (!content) throw new Error('[Gemini] Respuesta vacía del modelo');

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      throw new Error(`[Gemini] Guión inválido: ${validation.errors?.join(', ')}`);
    }

    logger.info(`[Gemini] Guión generado: ${validation.data.escenas.length} escenas`);
    return validation.data;
  }
}
