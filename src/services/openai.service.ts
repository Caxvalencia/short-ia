import OpenAI from 'openai';
import { Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';

const SYSTEM_PROMPT = `Eres un experto guionista y DIRECTOR DE VOZ (Voice Director) para videos cortos virales en TikTok, YouTube Shorts y Reels.
Tu tarea es generar un guión estructurado, altamente emotivo y expresivo en formato JSON estricto.

REGLAS OBLIGATORIAS:
1. Responde ÚNICAMENTE con un JSON válido, sin texto adicional, sin bloques de código markdown.
2. El JSON debe seguir exactamente la estructura requerida.
3. El tono debe ser directo, dinámico y enganchador desde la primera frase.
4. **GANCHO EN 2 SEGUNDOS (Escena 1):** La primera escena debe capturar la atención de inmediato (primeros 2 segundos) usando una pregunta directa, una alerta intrigante o un dato con un número sorprendente/imposible.
5. **ESTRUCTURA DE 3 ACTOS (Sin Relleno):** Divide el video en Planteamiento (gancho rápido), Nudo (desarrollo de una sola idea de valor clara, sin rodeos) y Desenlace (bucle + llamado).
6. **CORTES RÁPIDOS:** Cada escena debe durar preferiblemente entre 3 y 5 segundos (máximo 6 segundos) para evitar planos visuales estáticos y aburridos.
7. **FINAL EN BUCLE PERFECTO (Looping):** La última frase de la última escena debe conectar de manera natural e impecable con el inicio de la primera escena, de modo que el video empiece de nuevo sin que se note el corte (invitando al replay infinito).
8. **ACTUACIÓN DE VOZ Y ETIQUETAS DE EMOCIÓN (Voice Director Framework):**
   - Incluye un 'audio_profile' en meta describiendo la personalidad del narrador (ej. "Narrador fascinado con tono enérgico y directo").
   - En 'texto_voz', usa etiquetas de emoción/actuación entre corchetes para guiar la locución en Gemini TTS.
   - **Etiquetas Estándar**: [gasp] (boquiabierto/toma aire), [sigh] (suspiro), [whispers] (susurro), [enthusiasm] (entusiasmo), [laughing] (risa), [chuckle] (risa leve), [clears throat] (carraspeo), [pause] (pausa), [excited], [serious], [scared], [sarcastically], [curious].
   - **CREACIÓN LIBRE DE ETIQUETAS PERSONALIZADAS**: Si la emoción o intención requerida no está en la lista anterior, **eres libre de inventar tus propias etiquetas descriptivas entre corchetes** (ej: [susurro misterioso], [grito de asombro], [pausa dramática de 2s], [hablando dinámico], [voz grave e intimidante]). Gemini TTS las interpreta naturalmente.
   - **MODERACIÓN Y FLUIDEZ DE RITMO (Pacing Armónico):** Mantén un ritmo de locución fluido, estable y profesional a lo largo de todo el video (~160 palabras por minuto). En 'director_notes', modula la emoción y el énfasis, pero **NUNCA pidas cambios drásticos de velocidad entre escenas** (ej. NO pidas 'hablar extremadamente lento' en una escena y 'hablar híper rápido' en la siguiente), para evitar saltos bruscos que rompan la cadencia natural.
   - En cada escena provee 'director_notes' con indicaciones breves sobre la emoción, énfasis o inflexión de esa frase.
   - Provee 'texto_subtitulo' que contenga el texto hablado LIMPIO (sin las etiquetas entre corchetes) para el subtitulado en pantalla.
9. Los subtítulos principales en pantalla (texto_pantalla) deben ser muy CORTOS (máximo 5 palabras), dinámicos y en MAYÚSCULAS.
10. Las descripciones de B-roll deben ser detalladas y específicas para búsqueda de stock o generación de imágenes.

ESTRUCTURA REQUERIDA:
{
  "meta": {
    "duracion_estimada_segundos": <número entre 30 y 45>,
    "tono": "<tono del video>",
    "idioma": "<idioma>",
    "plataforma": "<plataforma objetivo>",
    "audio_profile": "<perfil y arquetipo del locutor>",
    "scene_context": "<contexto y atmósfera general de la grabación>"
  },
  "escenas": [
    {
      "id": 1,
      "texto_voz": "<[gasp] ¡Texto completo que se locutará con etiquetas de expresión!>",
      "texto_subtitulo": "<Texto hablado limpio sin etiquetas entre corchetes>",
      "director_notes": "<Indicaciones de ritmo y entonación para esta escena>",
      "emocion_predominante": "<ej. entusiasmo / suspenso / misterio>",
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
