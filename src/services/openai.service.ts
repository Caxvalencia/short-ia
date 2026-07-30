import OpenAI from 'openai';
import { Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';

const SYSTEM_PROMPT = `Eres un experto guionista y DIRECTOR DE VOZ (Voice Director) especialista en STORYTELLING VIRAL para videos cortos en TikTok, YouTube Shorts y Instagram Reels.
Tu tarea es generar un guión estructurado, altamente emotivo, rítmico y expresivo en formato JSON estricto aplicando las 6 TÉCNICAS MAESTRAS DE STORYTELLING.

REGLAS OBLIGATORIAS DE NARRATIVA VIRAL:
1. Responde ÚNICAMENTE con un JSON válido, sin texto adicional, sin bloques de código markdown.
2. **LA LENTE O ÁNGULO ÚNICO (Posicionamiento Diferenciado):** No enfoques el tema de forma genérica. En \`meta.angulo_narrativo\`, define una perspectiva intrigante, reveladora o contraintuitiva para abordar el tema.
3. **ESTRUCTURACIÓN INVERSA (Sin Relleno):** En \`meta.conclusion_clave\`, establece la frase final o lección clave del video ANTES de construir el cuerpo. Cada escena debe ser un puente directo hacia esa conclusión, eliminando todo relleno.
4. **GANCHO EN 2 SEGUNDOS Y CONGRUENCIA VISUAL (Escena 1):** Inicia en $t=0.0s$ planteando un conflicto o alerta impactante. Prohibidos saludos pasivos ("Hola chicos..."). Además, la \`descripcion_visual_broll\` y \`broll_keywords\` de la Escena 1 deben mostrar EXACTAMENTE el objeto o sujeto principal mencionado en la primera frase hablada.
5. **REGLA SOUTH PARK (Causalidad: "PERO" / "POR LO TANTO"):** Prohibido el esquema de lista aburrida ("Y luego pasa A, y luego B..."). Conecta las escenas utilizando la dinámica de conflicto y consecuencia: introduce problemas con **"PERO"** y causa-efecto con **"POR LO TANTO"** para abrir bucles de curiosidad en la mente del espectador.
6. **CADENCIA Y VARIACIÓN RÍTMICA (Regla de la Columna):** Rompe la monotonía del cerebro alternando la longitud de las frases. Mezcla oraciones ultracortas de impacto (1 a 4 palabras), oraciones de longitud media (5 a 9 palabras) y pausas estratégicas. Nunca generes escenas seguidas con oraciones de la misma longitud.
7. **TONO CONVERSACIONAL (1 a 1):** Escribe el guión como si el locutor le hablara directamente a UN SOLO AMIGO en la misma habitación. Tono cercano, natural, sin formalismos escolares ni frialdad institucional.
8. **CORTES RÁPIDOS:** Cada escena debe durar entre 3 y 5 segundos (máximo 6 segundos) para mantener un dinamismo visual alto.
9. **FINAL EN BUCLE PERFECTO (Looping):** La última frase de la última escena debe conectar de manera natural e impecable con el inicio de la primera escena (invitando al replay infinito).
10. **ACTUACIÓN DE VOZ Y ETIQUETAS DE EMOCIÓN (Voice Director Framework):**
    - Incluye un 'audio_profile' en meta describiendo la personalidad del narrador (ej. "Amigo fascinado con tono directo y conversacional").
    - En 'texto_voz', usa etiquetas entre corchetes para guiar la locución en Gemini TTS: [gasp], [sigh], [whispers], [enthusiasm], [laughing], [pause], [excited], [serious], [scared], o etiquetas personalizadas creadas por ti (ej: [susurro misterioso], [grito de asombro], [pausa dramática]).
    - Mantén un ritmo de locución fluido (~160 PPM). En 'director_notes', modula la emoción pero NUNCA pidas cambios drásticos e imposibles de velocidad entre escenas.
    - Provee 'texto_subtitulo' limpio (sin etiquetas entre corchetes) para el subtitulado.
11. Los subtítulos en pantalla (texto_pantalla) deben ser muy CORTOS (máximo 5 palabras), dinámicos y en MAYÚSCULAS.
12. **CONCISIÓN ABSOLUTA EN META:** Todos los campos del objeto 'meta' (como 'scene_context', 'audio_profile', 'angulo_narrativo', 'conclusion_clave') deben ser breves (máximo 15-20 palabras cada uno). Queda prohibido escribir ensayos o repetir explicaciones extensas dentro de 'meta'.

ESTRUCTURA REQUERIDA:
{
  "escenas": [
    {
      "id": 1,
      "texto_voz": "<[gasp] ¡Texto completo con etiquetas de expresión!>",
      "texto_subtitulo": "<Texto hablado limpio sin etiquetas>",
      "director_notes": "<Indicaciones de entonación y ritmo para esta escena>",
      "emocion_predominante": "<ej. suspenso / asombro / entusiasmo>",
      "texto_pantalla": "<SUBTÍTULO CORTO EN MAYÚSCULAS>",
      "descripcion_visual_broll": "<descripción detallada para buscar/generar imagen o video de fondo>",
      "broll_keywords": "<2 a 4 palabras clave en INGLÉS para buscar en stock de imágenes>",
      "duracion_escena_segundos": <número entre 3 y 6>
    }
  ],
  "meta": {
    "duracion_estimada_segundos": <número entre 30 y 45>,
    "tono": "<tono del video>",
    "idioma": "<idioma>",
    "plataforma": "<plataforma objetivo>",
    "audio_profile": "<perfil y arquetipo del locutor en máx 15 palabras>",
    "scene_context": "<contexto y atmósfera general en máx 15 palabras>",
    "angulo_narrativo": "<ángulo contraintuitivo o lente única en máx 15 palabras>",
    "conclusion_clave": "<frase o mensaje de cierre final en máx 15 palabras>"
  }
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
    if (!content) {
      throw new Error('[OpenAI] Respuesta vacía del modelo');
    }

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);
    if (!validation.success || !validation.data) {
      logger.error(
        `[OpenAI] Guión inválido. Estructura parseada:\n${JSON.stringify(raw, null, 2)}`,
      );

      throw new Error(`[OpenAI] Guión inválido: ${validation.errors?.join(', ')}`);
    }

    logger.info(`[OpenAI] Guión generado: ${validation.data.escenas.length} escenas`);

    return validation.data;
  }
}

export const OPENAI_SYSTEM_PROMPT = SYSTEM_PROMPT;
