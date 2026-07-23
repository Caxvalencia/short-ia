import OpenAI from 'openai';
import { Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';

const SYSTEM_PROMPT = `Eres un experto guionista de videos cortos virales para TikTok, YouTube Shorts y Reels.
Tu tarea es generar un guión estructurado y atractivo en formato JSON estricto.

REGLAS OBLIGATORIAS:
1. Responde ÚNICAMENTE con un JSON válido, sin texto adicional, sin bloques de código markdown.
2. El JSON debe seguir exactamente la estructura requerida.
3. El tono debe ser directo, dinámico y enganchador desde la primera frase.
4. **GANCHO EN 2 SEGUNDOS (Escena 1):** La primera escena debe capturar la atención de inmediato (primeros 2 segundos) usando una pregunta directa, una alerta intrigante o un dato con un número sorprendente/imposible.
5. **ESTRUCTURA DE 3 ACTOS (Sin Relleno):** Divide el video en Planteamiento (gancho rápido), Nudo (desarrollo de una sola idea de valor clara, sin rodeos) y Desenlace (bucle + llamado).
6. **CORTES RÁPIDOS:** Cada escena debe durar preferiblemente entre 3 y 5 segundos (máximo 6 segundos) para evitar planos visuales estáticos y aburridos.
7. **FINAL EN BUCLE PERFECTO (Looping):** La última frase de la última escena debe conectar de manera natural e impecable con el inicio de la primera escena, de modo que el video empiece de nuevo sin que se note el corte (invitando al replay infinito).
8. Los subtítulos (texto_pantalla) deben ser muy CORTOS (máximo 5 palabras), dinámicos y en MAYÚSCULAS.
9. Las descripciones de B-roll deben ser detalladas y específicas para búsqueda de stock o generación de imágenes.

ESTRUCTURA REQUERIDA:
{
  "meta": {
    "duracion_estimada_segundos": <número entre 30 y 45>,
    "tono": "<tono del video>",
    "idioma": "<idioma>",
    "plataforma": "<plataforma objetivo>"
  },
  "escenas": [
    {
      "id": 1,
      "texto_voz": "<texto completo que se locutará, mínimo 15 palabras>",
      "texto_pantalla": "<SUBTÍTULO CORTO EN MAYÚSCULAS>",
      "descripcion_visual_broll": "<descripción detallada para buscar/generar imagen o video de fondo>",
      "broll_keywords": "<2 a 4 palabras clave en INGLÉS para buscar en stock de imágenes, e.g. 'cyberpunk neon'>",
      "duracion_escena_segundos": <número entre 3 y 6>
    }
  ]
}`;

export class OpenAIService implements ILLMService {
  private client: OpenAI;
  private model: string;

  constructor() {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada');
    this.client = new OpenAI({ apiKey });
    this.model = process.env['OPENAI_MODEL'] ?? 'gpt-4o';
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    logger.info(`[OpenAI] Generando guión para: "${topic}"`, { model: this.model });

    const feedbackSection = options?.feedback
      ? `\nREGENERACIÓN POR CORRECCIÓN DE ERROR:
El usuario ha detectado un error en el guión anterior y ha dado el siguiente feedback: "${options.feedback}"
Por favor, reescribe el guión corrigiendo el error indicado y manteniendo la estructura y los demás elementos que estaban bien.
`
      : '';

    const userPrompt = `Genera un guión viral para un video corto sobre el siguiente tema:

TEMA: ${topic}
${feedbackSection}
CONFIGURACIÓN:
- Tono: ${options?.tone ?? 'educativo y dinámico'}
- Idioma: ${options?.language ?? 'español'}
- Plataforma: ${options?.platform ?? 'YouTube Shorts / TikTok'}
- Duración objetivo: ${options?.target_duration_seconds ?? 60} segundos
- Número de escenas: ${options?.num_scenes ?? 6} escenas

Genera el JSON del guión ahora:`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('[OpenAI] Respuesta vacía del modelo');

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      throw new Error(`[OpenAI] Guión inválido: ${validation.errors?.join(', ')}`);
    }

    logger.info(`[OpenAI] Guión generado: ${validation.data.escenas.length} escenas`);
    return validation.data;
  }
}

export const OPENAI_SYSTEM_PROMPT = SYSTEM_PROMPT;
