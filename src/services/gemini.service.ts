import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { createJobLogger, logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { buildSystemPrompt } from './openai.service';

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
              'Texto completo de la voz en off incluyendo etiquetas de expresión y emoción entre corchetes como [gasp], [sigh], [whispers], [enthusiasm], [pause], o etiquetas creadas a medida entre corchetes (ej. [susurro misterioso], [grito de asombro], [pausa dramática])',
          },
          texto_subtitulo: {
            type: SchemaType.STRING,
            description:
              'Texto hablado limpio sin las etiquetas expresivas entre corchetes, para subtítulos',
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
            description: 'Texto corto en mayúsculas para mostrar en pantalla, máximo 6 palabras',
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

  constructor() {
    const apiKey = process.env['GEMINI_API_KEY'];
    if (!apiKey) throw new Error('GEMINI_API_KEY no está configurada');
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.textModel = process.env['GEMINI_TEXT_MODEL'] ?? 'gemini-2.5-flash';
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    const log = options?.jobId ? createJobLogger(options.jobId, 'PASO-1') : logger;

    log.info(
      `[Gemini] Iniciando generación de guión para el tema: "${topic}" usando modelo ${this.textModel}`,
    );

    let factsContext = '';

    if (options?.web_search) {
      log.info(
        `[Búsqueda Web] 🌐 La opción de búsqueda en internet (Google Search Grounding) está ACTIVADA.`,
      );
      try {
        log.info(
          `[Búsqueda Web] 🔎 Fase 1: Realizando búsqueda en Google para verificar información sobre: "${topic}"...`,
        );
        const researchModel = this.genAI.getGenerativeModel({
          model: this.textModel,
          systemInstruction:
            'Eres un investigador experto. Busca información verídica, actual e histórica en internet sobre el tema y devuelve un informe conciso con hechos clave y fechas verificadas que respalden el tema.',
          tools: [{ googleSearch: {} }] as any,
        });
        const researchResult = await researchModel.generateContent(
          `Investiga en internet sobre el tema: "${topic}". Obtén hechos clave, cifras y fechas importantes.`,
        );
        factsContext = researchResult.response.text() || '';
        log.info(
          `[Búsqueda Web] ✅ Búsqueda completada. Hechos recopilados de internet (primeros 200 caracteres):\n"${factsContext.substring(0, 200)}..."`,
        );
        log.info(
          `[Búsqueda Web] 🧠 Fase 2: Redactando guión estructurado final inyectando datos verificados.`,
        );
      } catch (researchErr) {
        log.error(
          `[Búsqueda Web] ❌ Error durante la fase de investigación en internet: ${researchErr}. Continuando generación con conocimiento interno.`,
        );
      }
    } else {
      log.info(
        `[Búsqueda Web] 💤 Búsqueda en internet desactivada. Generando guión directamente con conocimiento base.`,
      );
    }

    const systemPrompt = buildSystemPrompt(options);

    const model = this.genAI.getGenerativeModel({
      model: this.textModel,
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: GUION_RESPONSE_SCHEMA,
        temperature: 0.3,
        maxOutputTokens: 8192,
      },
    });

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

    const userPrompt = `Genera un guión viral para un video corto sobre el siguiente tema:
    
TEMA: ${topic}
${factsContext ? `\nDATOS DE INVESTIGACIÓN RESPALDADOS (Verificados por internet):\n${factsContext}\n` : ''}${feedbackSection}
CONFIGURACIÓN DE DURACIÓN Y RITMO (CUMPLIMIENTO OBLIGATORIO):
- Tono: ${options?.tone ?? 'educativo y dinámico'}
- Idioma: ${options?.language ?? 'español'}
- Plataforma: ${options?.platform ?? 'YouTube Shorts / TikTok'}
- DURACIÓN OBJETIVO TOTAL: ${targetDurationSeconds} segundos
- NÚMERO DE ESCENAS: ${numScenes} escenas
- CANTIDAD TOTAL DE PALABRAS HABLADAS REQUERIDAS: ~${targetWords} palabras en total (~${wordsPerScene} palabras por escena).

REGLA CRÍTICA DE CIERRE: La última escena DEBE tener una conclusión o lección clara y completa. NUNCA dejes la última oración sin terminar ni suspendida con puntos suspensivos.

Genera el JSON del guión ahora:`;

    const result = await model.generateContent(userPrompt);
    const content = result.response.text();

    if (!content) throw new Error('[Gemini] Respuesta vacía del modelo');

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      log.error(`[Gemini] Guión inválido. Estructura parseada:\n${JSON.stringify(raw, null, 2)}`);

      throw new Error(`[Gemini] Guión inválido: ${validation.errors?.join(', ')}`);
    }

    logger.info(`[Gemini] Guión generado: ${validation.data.escenas.length} escenas`);

    return validation.data;
  }
}
