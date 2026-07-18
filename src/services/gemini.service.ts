import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { ILLMService, Guion, ScriptOptions } from '../types/script.types';
import { validateGuion, safeParseJSON } from '../utils/validator';
import { logger } from '../utils/logger';
import { OPENAI_SYSTEM_PROMPT } from './openai.service';

const GUION_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    meta: {
      type: SchemaType.OBJECT,
      properties: {
        duracion_estimada_segundos: {
          type: SchemaType.INTEGER,
          description: 'Duración estimada total del video en segundos, entre 30 y 90',
        },
        tono: {
          type: SchemaType.STRING,
          description: 'Tono del video (e.g. educativo y dinámico)',
        },
        idioma: {
          type: SchemaType.STRING,
          description: 'Idioma del guión (e.g. español)',
        },
        plataforma: {
          type: SchemaType.STRING,
          description: 'Plataforma objetivo (e.g. YouTube Shorts / TikTok)',
        },
      },
      required: ['duracion_estimada_segundos', 'tono'],
    },
    escenas: {
      type: SchemaType.ARRAY,
      description: 'Lista de escenas estructuradas del video',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: {
            type: SchemaType.INTEGER,
            description: 'Identificador único y secuencial de la escena (1, 2, 3...)',
          },
          texto_voz: {
            type: SchemaType.STRING,
            description: 'Texto completo de la voz en off para esta escena, mínimo 15 palabras',
          },
          texto_pantalla: {
            type: SchemaType.STRING,
            description: 'Texto corto en mayúsculas para mostrar en pantalla, máximo 6 palabras',
          },
          descripcion_visual_broll: {
            type: SchemaType.STRING,
            description: 'Descripción detallada para buscar o generar el video/imagen de fondo',
          },
          duracion_escena_segundos: {
            type: SchemaType.INTEGER,
            description: 'Duración de esta escena en segundos, entre 3 y 15',
          },
        },
        required: [
          'id',
          'texto_voz',
          'texto_pantalla',
          'descripcion_visual_broll',
          'duracion_escena_segundos',
        ],
      },
    },
    entregables: {
      type: SchemaType.OBJECT,
      properties: {
        youtube: {
          type: SchemaType.OBJECT,
          properties: {
            titulo: { type: SchemaType.STRING },
            descripcion: { type: SchemaType.STRING },
            tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            hashtags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          },
          required: ['titulo', 'descripcion'],
        },
        tiktok: {
          type: SchemaType.OBJECT,
          properties: {
            titulo: { type: SchemaType.STRING },
            descripcion: { type: SchemaType.STRING },
            tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            hashtags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          },
          required: ['titulo', 'descripcion'],
        },
        instagram: {
          type: SchemaType.OBJECT,
          properties: {
            titulo: { type: SchemaType.STRING },
            descripcion: { type: SchemaType.STRING },
            tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            hashtags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          },
          required: ['titulo', 'descripcion'],
        },
        facebook: {
          type: SchemaType.OBJECT,
          properties: {
            titulo: { type: SchemaType.STRING },
            descripcion: { type: SchemaType.STRING },
            tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            hashtags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          },
          required: ['titulo', 'descripcion'],
        },
      },
    },
  },
  required: ['meta', 'escenas'],
};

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

    const modelOptions: any = {
      model: this.textModel,
      systemInstruction: OPENAI_SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: GUION_RESPONSE_SCHEMA,
        temperature: 0.8,
        maxOutputTokens: 4000,
      },
    };

    if (options?.web_search) {
      logger.info(`[Gemini] Activando Google Search Grounding para búsqueda en internet.`);
      modelOptions.tools = [{ googleSearch: {} }];
    }

    const model = this.genAI.getGenerativeModel(modelOptions);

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
