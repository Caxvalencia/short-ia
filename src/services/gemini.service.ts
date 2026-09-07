import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { i18nBackend } from '@i18n';
import { GenerateTextOptions, Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { createJobLogger, logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { configService } from './config.service';
import { buildSystemPrompt, buildUserPrompt } from './openai.service';
import { performWebResearch } from './web-search.service';

const GUION_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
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
            description:
              'Texto completo hablado de la narración en voz en off incluyendo etiquetas de expresión entre corchetes (ej. [enthusiasm], [excited], [gasp], [pause]). NO incluir corchetes angulares < > alrededor del texto.',
          },
          texto_subtitulo: {
            type: SchemaType.STRING,
            description:
              'Transcripción COMPLETA de texto_voz pero totalmente limpia de etiquetas entre corchetes. NUNCA resumas ni acortes este texto.',
          },
          director_notes: {
            type: SchemaType.STRING,
            description:
              'Instrucciones específicas de locución, ritmo y entonación para esta escena',
          },
          emocion_predominante: {
            type: SchemaType.STRING,
            description: 'Emoción principal de la escena (e.g. suspenso, entusiasmo, asombro)',
          },
          texto_pantalla: {
            type: SchemaType.STRING,
            description:
              'Titular o gancho visual corto en MAYÚSCULAS para mostrar en pantalla (máximo 5 palabras). No confundir con texto_subtitulo.',
          },
          descripcion_visual_broll: {
            type: SchemaType.STRING,
            description: 'Descripción detallada para buscar o generar el video/imagen de fondo',
          },
          broll_keywords: {
            type: SchemaType.STRING,
            description:
              '2 a 4 palabras clave en INGLÉS optimizadas para buscar en sitios de stock de imágenes (e.g. "cyberpunk neon hacking")',
          },
          duracion_escena_segundos: {
            type: SchemaType.INTEGER,
            description: 'Duración de esta escena en segundos, entre 3 y 30',
          },
        },
        required: [
          'id',
          'texto_voz',
          'texto_pantalla',
          'descripcion_visual_broll',
          'broll_keywords',
          'duracion_escena_segundos',
        ],
      },
    },
    meta: {
      type: SchemaType.OBJECT,
      properties: {
        duracion_estimada_segundos: {
          type: SchemaType.INTEGER,
          description: 'Duración estimada total del video en segundos, entre 15 y 180',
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
        audio_profile: {
          type: SchemaType.STRING,
          description:
            'Perfil y arquetipo del locutor en MÁXIMO 15 palabras (e.g. Narrador dinámico con tono directo)',
        },
        scene_context: {
          type: SchemaType.STRING,
          description: 'Contexto y atmósfera ambiental del video en MÁXIMO 15 palabras',
        },
        angulo_narrativo: {
          type: SchemaType.STRING,
          description: 'Lente o ángulo único contraintuitivo en MÁXIMO 15 palabras',
        },
        conclusion_clave: {
          type: SchemaType.STRING,
          description: 'Frase o lección final definida previamente en MÁXIMO 15 palabras',
        },
      },
      required: ['duracion_estimada_segundos', 'tono'],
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
  required: ['escenas', 'meta'],
};

export class GeminiService implements ILLMService {
  private genAI: GoogleGenerativeAI;
  private textModel: string;

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const apiKey = config.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error(i18nBackend.t('gemini.noApiKey'));
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.textModel = overrideModel ?? config.GEMINI_TEXT_MODEL!;
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    const log = options?.jobId ? createJobLogger(options.jobId, 'PASO-1') : logger;
    const activeModel = options?.llm_model ?? this.textModel;

    log.info(i18nBackend.t('gemini.generatingScript', { topic, model: activeModel }));

    let factsContext = '';
    if (options?.web_search) {
      factsContext = await performWebResearch(topic, options.jobId);
    }

    const systemPrompt = buildSystemPrompt(options);
    const userPrompt = buildUserPrompt(topic, options, factsContext);

    const candidateModels = [activeModel];
    if (activeModel.includes('3.7') && !candidateModels.includes('gemini-2.5-flash')) {
      candidateModels.push('gemini-2.5-flash');
    }

    let content = '';
    let lastError: any = null;

    for (const mName of candidateModels) {
      try {
        const model = this.genAI.getGenerativeModel({
          model: mName,
          systemInstruction: systemPrompt,
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: GUION_RESPONSE_SCHEMA,
            temperature: 0.3,
            maxOutputTokens: 8192,
          },
        });

        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            const result = await model.generateContent(userPrompt);
            content = result.response.text();
            if (content) break;
          } catch (err: any) {
            lastError = err;
            const errMsg = err?.message || String(err);
            const isCapacityError =
              errMsg.includes('503') ||
              errMsg.includes('high demand') ||
              errMsg.includes('429') ||
              errMsg.includes('ResourceExhausted');

            if (isCapacityError && attempt < 2) {
              log.warn(
                i18nBackend.t('gemini.highDemandRetry', {
                  model: mName,
                  seconds: '1.5',
                  attempt: String(attempt + 1),
                  maxAttempts: '2',
                }),
              );

              await new Promise((r) => setTimeout(r, 1500));

              continue;
            }

            throw err;
          }
        }

        if (content) {
          if (mName !== activeModel) {
            log.info(i18nBackend.t('gemini.fallbackSuccess', { model: mName }));
          }

          break;
        }
      } catch (err: any) {
        lastError = err;

        log.warn(i18nBackend.t('gemini.modelUnavailable', { model: mName }));
      }
    }

    if (!content) {
      if (lastError) throw lastError;

      throw new Error(i18nBackend.t('gemini.invalidJson'));
    }

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      log.error(
        i18nBackend.t('gemini.invalidParsedStructure', {
          structure: JSON.stringify(raw, null, 2),
        }),
      );

      throw new Error(
        i18nBackend.t('gemini.invalidScript', { errors: validation.errors?.join(', ') || '' }),
      );
    }

    log.info(i18nBackend.t('gemini.scriptGenerated', { count: validation.data.escenas.length }));

    return validation.data;
  }

  async generateText(prompt: string, options?: GenerateTextOptions): Promise<string> {
    const activeModel = options?.model ?? this.textModel;
    const generationConfig: any = {
      temperature: options?.temperature ?? 0.7,
    };

    if (options?.responseJson) {
      generationConfig.responseMimeType = 'application/json';
    }

    if (options?.maxTokens) {
      generationConfig.maxOutputTokens = options.maxTokens;
    }

    const candidateModels = [activeModel];

    if (activeModel.includes('3.7') && !candidateModels.includes('gemini-2.5-flash')) {
      candidateModels.push('gemini-2.5-flash');
    }

    let lastError: any = null;

    for (const mName of candidateModels) {
      try {
        const model = this.genAI.getGenerativeModel({
          model: mName,
          systemInstruction: options?.systemPrompt,
          generationConfig,
        });

        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            const result = await model.generateContent(prompt);
            const text = result.response.text();

            if (text) {
              return text;
            }
          } catch (err: any) {
            lastError = err;

            const errMsg = err?.message || String(err);
            const isCapacityError =
              errMsg.includes('503') ||
              errMsg.includes('high demand') ||
              errMsg.includes('429') ||
              errMsg.includes('ResourceExhausted');

            if (isCapacityError && attempt < 2) {
              await new Promise((r) => setTimeout(r, 1500));

              continue;
            }

            throw err;
          }
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (lastError) {
      throw lastError;
    }

    throw new Error('Gemini devolvió una respuesta vacía');
  }
}
