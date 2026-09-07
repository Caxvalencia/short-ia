import { i18nBackend } from '@i18n';
import OpenAI from 'openai';
import { resolveLanguageName } from '../shared/app-constants';
import { GenerateTextOptions, Guion, ILLMService, ScriptOptions } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON, validateGuion } from '../utils/validator';
import { configService } from './config.service';
import { performWebResearch } from './web-search.service';

export function buildSystemPrompt(options?: ScriptOptions): string {
  const targetDurationSeconds = options?.target_duration_seconds ?? 60;
  const numScenes = options?.num_scenes ?? 6;

  // En locución normal (~155-160 PPM), la tasa es aproximadamente 2.6 palabras por segundo.
  const targetWords = Math.round(targetDurationSeconds * 2.6);
  const wordsPerScene = Math.round(targetWords / numScenes);
  const approxSceneDuration = Math.round(targetDurationSeconds / numScenes);
  const minSceneDuration = Math.max(3, approxSceneDuration - 4);
  const maxSceneDuration = Math.min(30, approxSceneDuration + 4);

  const toneRaw = options?.tone ?? 'entretenido';
  const selectedTone = toneRaw.toLowerCase();

  // Directivas específicas de etiquetas de voz según el tono seleccionado
  let toneVoiceTagGuidance = '';
  if (
    selectedTone.includes('misteri') ||
    selectedTone.includes('asmr') ||
    selectedTone.includes('terror') ||
    selectedTone.includes('suspenso')
  ) {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas de suspenso e intriga como [whispers], [suspense], [pause], [sigh], [scared].`;
  } else if (selectedTone.includes('informativ') || selectedTone.includes('educativ')) {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas de claridad, interés y dinamismo como [enthusiasm], [excited], [curious], [serious], [pause], [thoughtful].
    PROHIBICIÓN ESTRICTA: NO uses la etiqueta [whispers] (susurros) ni voces apagadas en videos informativos/educativos. La voz debe ser clara, fluida y profesional.`;
  } else if (
    selectedTone.includes('entreten') ||
    selectedTone.includes('humor') ||
    selectedTone.includes('divertid')
  ) {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas alegres, cómicas y enérgicas como [enthusiasm], [laughing], [excited], [playful], [gasp], [pause], [amused].
    PROHIBICIÓN ESTRICTA: NO uses la etiqueta [whispers] en tono entretenido o humorístico.`;
  } else if (selectedTone.includes('motivacion') || selectedTone.includes('inspirad')) {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas firmes, enérgicas e inspiradoras como [enthusiasm], [serious], [excited], [pause], [confident].
    PROHIBICIÓN ESTRICTA: NO uses la etiqueta [whispers].`;
  } else if (selectedTone.includes('dramát') || selectedTone.includes('dramat')) {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas emocionales e intensas como [serious], [sigh], [gasp], [pause], [tense]. Usa [whispers] ÚNICAMENTE si hay un secreto crucial.`;
  } else {
    toneVoiceTagGuidance = `- TONO SOLICITADO: "${toneRaw}". Usa etiquetas naturales acordes al tono como [enthusiasm], [excited], [serious], [pause], [gasp].
    PROHIBICIÓN ESTRICTA: Evita [whispers] salvo que el contenido sea sobre un misterio o secreto.`;
  }

  const rawLang = options?.language ?? 'en';
  const targetLanguageStr = resolveLanguageName(rawLang).toUpperCase();

  return `Eres un experto guionista y DIRECTOR DE VOZ (Voice Director) especialista en STORYTELLING VIRAL para videos cortos en TikTok, YouTube Shorts y Instagram Reels.
Tu tarea es generar un guión estructurado, altamente emotivo, rítmico y expresivo en formato JSON estricto aplicando las 6 TÉCNICAS MAESTRAS DE STORYTELLING.

REGLAS OBLIGATORIAS DE NARRATIVA VIRAL:
1. Responde ÚNICAMENTE con un JSON válido, sin texto adicional, sin bloques de código markdown.
2. **REGLA ABSOLUTA DE IDIOMA DEL GUIÓN:** Todo el contenido generado del guión —incluyendo 'texto_voz', 'texto_subtitulo', 'texto_pantalla', 'director_notes', 'emocion_predominante', 'audio_profile', 'conclusion_clave' y todos los títulos/descripciones en 'entregables'— DEBE ESTAR ESCRITO OBLIGATORIAMENTE Y 100% EN IDIOMA: ${targetLanguageStr} (${rawLang.toUpperCase()}).
Queda ESTRICTAMENTE PROHIBIDO escribir las frases habladas o títulos en español u otro idioma diferente a ${targetLanguageStr}. (Nota: Las 'broll_keywords' deben mantenerse siempre en inglés para compatibilidad con buscadores de stock).
3. **LA LENTE O ÁNGULO ÚNICO (Posicionamiento Diferenciado):** No enfoques el tema de forma genérica. En \`meta.angulo_narrativo\`, define una perspectiva intrigante, reveladora o contraintuitiva para abordar el tema.
3. **ESTRUCTURACIÓN INVERSA (Sin Relleno):** En \`meta.conclusion_clave\`, establece la frase final o lección clave del video ANTES de construir el cuerpo. Cada escena debe ser un puente directo hacia esa conclusión, eliminando todo relleno.
4. **GANCHO EN 2 SEGUNDOS Y ETIQUETA DE EMOCIÓN INICIAL (Escena 1):** Inicia en $t=0.0s$ planteando un conflicto, duda o alerta de alto impacto. Prohibidos saludos pasivos ("Hola chicos..."). 
    - OBLIGATORIO EN ESCENA 1: En 'texto_voz' de la Escena 1, DEBES incluir al inicio una etiqueta de emoción enérgica como **[excited]**, **[enthusiasm]**, **[gasp]** o **[curious]** (ej. "[excited] ¡Si cometes este error, estás tirando tu dinero a la basura!").
    - En 'director_notes' de la Escena 1, especifica expresamente: "Locución de alto impacto y gancho inicial con máxima energía y entusiasmo".
    - Además, la 'descripcion_visual_broll' y 'broll_keywords' de la Escena 1 deben mostrar EXACTAMENTE el objeto o sujeto principal mencionado en la primera frase hablada.
5. **REGLA SOUTH PARK (Causalidad Causa-Efecto):** Prohibido el esquema de lista aburrida ("Y luego pasa A, y luego B..."). Conecta las escenas mediante conflicto y consecuencia (problema -> reacción -> resultado) para mantener al espectador intrigado.
    - PROHIBICIÓN ESTRICTA DE MULETILLAS: NO repitas literalmente la frase "Por lo tanto" o "Por lo tanto..." como muletilla en el texto hablado ('texto_voz'). La causalidad debe sentirse natural y fluida. Si necesitas conectar ideas, varía los conectores ("sin embargo", "así que", "por eso", "esto provocó que", "el resultado fue", "pero entonces") o narra la consecuencia de forma directa sin forzar muletillas.
6. **CADENCIA Y VARIACIÓN RÍTMICA (Regla de la Columna):** Rompe la monotonía del cerebro alternando la longitud de las frases. Mezcla oraciones ultracortas de impacto (1 a 4 palabras), oraciones de longitud media (5 a 9 palabras) y pausas estratégicas. Nunca generes escenas seguidas con oraciones de la misma longitud.
7. **TONO CONVERSACIONAL (1 a 1):** Escribe el guión como si el locutor le hablara directamente a UN SOLO AMIGO en la misma habitación. Tono cercano, natural, sin formalismos escolares ni frialdad institucional.
8. **DURACIÓN OBJETIVO Y CANTIDAD DE TEXTO (${targetDurationSeconds} SEGUNDOS TOTALES):** El video DEBE tener una duración total hablada de aproximadamente ${targetDurationSeconds} segundos.
Para lograr esta duración, el guión DEBE contener en total unas ${targetWords} palabras habladas distribuidas entre las ${numScenes} escenas (~${wordsPerScene} palabras por escena).
Cada escena debe durar aproximadamente ${approxSceneDuration} segundos (entre ${minSceneDuration} y ${maxSceneDuration} segundos).
NO generes guiones demasiado cortos ni resumas el contenido en pocas palabras si se solicitan más segundos.
9. **CIERRE COMPLETO Y BUCLE AUTÓNOMO (Looping con sentido completo):** La última escena DEBE incluir primero una lección, remate o conclusión completa y autónoma que dé un cierre claro e impactante al video. La última frase hablada NUNCA debe dejarse inconclusa ni terminar con puntos suspensivos ("...") o a mitad de una frase. El espectador debe sentir que la idea quedó 100% explicada antes de cualquier reinicio o empalme de bucle.
10. **ACTUACIÓN DE VOZ Y ETIQUETAS DE EMOCIÓN (Voice Director Framework):**
    - Incluye un 'audio_profile' en meta describiendo la personalidad del narrador acorde al tono "${toneRaw}" (ej. "Amigo fascinado con tono directo y conversacional").
    ${toneVoiceTagGuidance}
    - Inserta etiquetas entre corchetes con moderación al inicio de frases clave. La Escena 1 SIEMPRE debe comenzar con una etiqueta de voz emocionante ([excited], [enthusiasm], [gasp]).
    - Mantén un ritmo de locución fluido (~160 PPM). En 'director_notes', modula la emoción pero NUNCA pidas cambios drásticos e imposibles de velocidad entre escenas.
    - Provee 'texto_subtitulo' con la transcripción COMPLETA de 'texto_voz' pero totalmente limpia de etiquetas entre corchetes (ej. sin [gasp]). NUNCA resumas ni acortes 'texto_subtitulo'.
    - NO envuelvas el texto de 'texto_voz' ni ningún otro campo entre signos menor/mayor (< >).
11. El titular o gancho en pantalla ('texto_pantalla') debe ser un título muy CORTO (máximo 5 palabras), dinámico y en MAYÚSCULAS. NUNCA confundas 'texto_pantalla' con 'texto_subtitulo'.
12. **CONCISIÓN ABSOLUTA EN META:** Todos los campos del objeto 'meta' (como 'scene_context', 'audio_profile', 'angulo_narrativo', 'conclusion_clave') deben ser breves (máximo 15-20 palabras cada uno). Queda prohibido escribir ensayos o repetir explicaciones extensas dentro de 'meta'.

ESTRUCTURA REQUERIDA:
{
  "escenas": [
    {
      "id": 1,
      "texto_voz": "[gasp] Texto hablado completo con etiquetas de expresión entre corchetes",
      "texto_subtitulo": "Texto hablado completo limpio sin ninguna etiqueta entre corchetes",
      "director_notes": "Indicaciones de entonación y ritmo para esta escena",
      "emocion_predominante": "ej. suspenso / asombro / entusiasmo",
      "texto_pantalla": "GANCHO VISUAL CORTO EN MAYÚSCULAS",
      "descripcion_visual_broll": "descripción detallada para buscar o generar imagen o video de fondo",
      "broll_keywords": "2 a 4 palabras clave en INGLÉS para buscar en stock de imágenes",
      "duracion_escena_segundos": <número entre ${minSceneDuration} y ${maxSceneDuration}>
    }
  ],
  "meta": {
    "duracion_estimada_segundos": <número cercano a ${targetDurationSeconds}>,
    "tono": "<tono del video>",
    "idioma": "<idioma>",
    "plataforma": "<plataforma objetivo>",
    "audio_profile": "<perfil y arquetipo del locutor en máx 15 palabras>",
    "scene_context": "<contexto y atmósfera general en máx 15 palabras>",
    "angulo_narrativo": "<ángulo contraintuitivo o lente única en máx 15 palabras>",
    "conclusion_clave": "<frase o mensaje de cierre final en máx 15 palabras>"
  }
}`;
}

export function buildUserPrompt(topic: string, options?: ScriptOptions, factsContext = ''): string {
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

  const researchSection = factsContext
    ? `\nINFORMACIÓN EN TIEMPO REAL RECOPILADA DE BÚSQUEDA EN GOOGLE / INTERNET:\n"${factsContext}"\nUtiliza estos datos verificados como base factual principal para el guión.\n`
    : '';

  return `Genera un guión viral para un video corto sobre el siguiente tema:

TEMA: ${topic}
${feedbackSection}${researchSection}
CONFIGURACIÓN DE DURACIÓN Y RITMO (CUMPLIMIENTO OBLIGATORIO):
- Tono: ${options?.tone ?? 'educativo y dinámico'}
- IDIOMA OBLIGATORIO DEL GUIÓN: ${resolveLanguageName(options?.language).toUpperCase()} (${(options?.language ?? 'en').toUpperCase()})
- Plataforma: ${options?.platform ?? 'YouTube Shorts / TikTok'}
- DURACIÓN OBJETIVO TOTAL: ${targetDurationSeconds} segundos
- NÚMERO DE ESCENAS: ${numScenes} escenas
- CANTIDAD TOTAL DE PALABRAS HABLADAS REQUERIDAS: ~${targetWords} palabras en total (~${wordsPerScene} palabras por escena).

REGLA CRÍTICA DE CIERRE: La última escena DEBE tener una conclusión o lección clara y completa. NUNCA dejes la última oración sin terminar ni suspendida con puntos suspensivos.

Genera el JSON del guión ahora:`;
}

export class OpenAIService implements ILLMService {
  private client: OpenAI;
  private model: string;

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const apiKey = config.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error(i18nBackend.t('openai.noApiKey'));
    }

    this.client = new OpenAI({ apiKey });
    this.model = overrideModel ?? config.OPENAI_MODEL!;
  }

  async generateScript(topic: string, options?: ScriptOptions): Promise<Guion> {
    const activeModel = options?.llm_model ?? this.model;
    logger.info(i18nBackend.t('openai.generatingScript', { topic, model: activeModel }));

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
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error(i18nBackend.t('openai.emptyResponse'));
    }

    const raw = safeParseJSON(content);
    const validation = validateGuion(raw);

    if (!validation.success || !validation.data) {
      logger.error(
        `[OpenAI] Guión inválido. Estructura parseada:\n${JSON.stringify(raw, null, 2)}`,
      );

      throw new Error(
        i18nBackend.t('openai.invalidScript', { errors: validation.errors?.join(', ') || '' }),
      );
    }

    logger.info(i18nBackend.t('openai.scriptGenerated', { count: validation.data.escenas.length }));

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
      throw new Error(i18nBackend.t('openai.emptyResponse'));
    }

    return content;
  }
}

export const OPENAI_SYSTEM_PROMPT = buildSystemPrompt();
