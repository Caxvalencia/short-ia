import { AppLanguage, LLMProviderOption, resolveLanguageName } from '@short-ia/shared';
import { LLMProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';
import { createLLMService } from './llm.factory';

export interface ExistingTakeContext {
  index: number;
  label: string;
  descripcion_visual_broll: string;
}

export interface SurroundingSceneContext {
  id: number;
  texto_voz?: string;
  texto_pantalla?: string;
  descripcion_visual_broll?: string;
}

export interface GenerateBrollPromptOptions {
  topic: string;
  sceneId: number;
  texto_voz?: string;
  texto_pantalla?: string;
  takeIndex: number;
  totalTakes: number;
  existingPrompt?: string;
  promptHint?: string;
  language?: string;
  otherTakesInScene?: ExistingTakeContext[];
  previousScene?: SurroundingSceneContext;
  nextScene?: SurroundingSceneContext;
  llm_provider?: string;
  llm_model?: string;
  openrouter_model?: string;
}

export interface GeneratedBrollPromptResult {
  descripcion_visual_broll: string;
  broll_keywords: string;
}

export async function generateBrollPromptWithLLM(
  opts: GenerateBrollPromptOptions,
): Promise<GeneratedBrollPromptResult> {
  const config = configService.getConfig();
  const rawProvider = (opts.llm_provider ||
    config.LLM_PROVIDER ||
    LLMProviderOption.GEMINI) as string;
  const provider = rawProvider as LLMProvider;
  const model =
    opts.llm_model ||
    (provider === LLMProviderOption.OPENROUTER ? opts.openrouter_model : undefined);

  const rawLang = opts.language || AppLanguage.ENGLISH;
  const resolvedLang = resolveLanguageName(rawLang);

  const takeInfo =
    opts.totalTakes > 1
      ? `Toma ${opts.takeIndex + 1} de ${opts.totalTakes}`
      : 'Toma principal de la escena';

  const systemInstruction = `Eres un Director de Arte y Diseñador Visual de Cine y Publicidad especializado en generar prompts cinematográficos para modelos de Inteligencia Artificial generativa de video e imágenes (como Google Imagen 3, Veo, Midjourney, Stable Diffusion).
Tu misión es redactar una descripción visual (prompt de B-roll) sumamente atractiva, descriptiva, dinámica y cinemática que complemente a la perfección el fragmento de la escena y la toma especificada.

REGLAS CRUCIALES Y ANTI-REPETICIÓN VISUAL:
1. **REGLA ABSOLUTA DE IDIOMA:** La descripción visual ('descripcion_visual_broll') DEBE ESTAR ESCRITA OBLIGATORIAMENTE Y 100% EN IDIOMA: ${resolvedLang.toUpperCase()} (${rawLang.toUpperCase()}).
2. DIVERSIDAD VISUAL Y NO DUPLICIDAD (OBLIGATORIO): Revisa cuidadosamente las tomas ya existentes en esta escena y las escenas adyacentes. NO repitas la misma acción, el mismo sujeto haciendo exactamente lo mismo ni el mismo plano/encuadre.
   - Si la Toma 1 ya muestra a un sujeto realizando una acción física directa, la Toma 2 o siguientes DEBEN ofrecer una perspectiva diferente o complementaria (ej. animación anatómica/científica 3D explicativa, plano macro de detalle en ultra cámara lenta, ángulo holandés o contrapicado cinemático, metáfora visual o la siguiente fase de la historia).
3. CONTINUIDAD NARRATIVA: La nueva toma debe aportar dinamismo y profundizar en el mensaje del guión, funcionando armónicamente en el montaje del video corto (Short/Reel/TikTok).
4. Describe la escena con composición visual clara (ángulo de cámara, encuadre), iluminación (cinemática, contrastada, volumétrica, neón o natural), texturas, movimiento y atmósfera estética detallada en ${resolvedLang}.
5. Genera también entre 3 y 5 keywords en INGLÉS optimizadas para buscar en bancos de stock (Pexels/Pixabay) que coincidan con esta toma específica.

DEBES RESPONDER ÚNICAMENTE EN FORMATO JSON VÁLIDO con la siguiente estructura:
{
  "descripcion_visual_broll": "Descripción cinematográfica completa del visual en ${resolvedLang}...",
  "broll_keywords": "keyword1, keyword2, keyword3, keyword4"
}`;

  let otherTakesText = '';

  if (opts.otherTakesInScene && opts.otherTakesInScene.length > 0) {
    otherTakesText =
      `\nOTRAS TOMAS YA EXISTENTES EN ESTA MISMA ESCENA (¡PROHIBIDO REPETIR O COPIAR ESTOS VISUALES!):\n` +
      opts.otherTakesInScene.map((t) => `- ${t.label}: "${t.descripcion_visual_broll}"`).join('\n');
  }

  let surroundingText = '';

  if (opts.previousScene?.descripcion_visual_broll) {
    surroundingText += `\nESCENA ANTERIOR (#${opts.previousScene.id}) - Visual existente: "${opts.previousScene.descripcion_visual_broll}"`;
  }

  if (opts.nextScene?.descripcion_visual_broll) {
    surroundingText += `\nESCENA SIGUIENTE (#${opts.nextScene.id}) - Visual existente: "${opts.nextScene.descripcion_visual_broll}"`;
  }

  const userPrompt = `Genera un NUEVO prompt visual ÚNICO, VARIADO y DIFERENCIADO para la siguiente toma:
TEMA GENERAL DEL VIDEO: ${opts.topic}
IDIOMA OBLIGATORIO DEL PROMPT: ${resolvedLang.toUpperCase()} (${rawLang.toUpperCase()})
ESCENA ACTUAL: #${opts.sceneId} (${takeInfo})
TEXTO NARRADO EN VOZ DE ESTA ESCENA: "${opts.texto_voz || ''}"
TITULAR EN PANTALLA: "${opts.texto_pantalla || ''}"
${otherTakesText}
${surroundingText}
${opts.promptHint ? `\nINDICACIÓN O IDEA DEL USUARIO: "${opts.promptHint}"` : ''}

INSTRUCCIÓN: Diseña una propuesta visual fresca en idioma ${resolvedLang.toUpperCase()} que complemente la escena sin calcar ni repetir las tomas anteriores. Devuelve exclusivamente el JSON con "descripcion_visual_broll" (en ${resolvedLang}) y "broll_keywords" (en inglés).`;

  logger.info(
    `[BrollPromptGen] Generando prompt B-Roll con LLM (${provider}${model ? ` - ${model}` : ''}) para Escena ${opts.sceneId} - ${takeInfo}`,
  );

  try {
    const llmService = createLLMService(provider, model);
    const rawResponse = await llmService.generateText(userPrompt, {
      systemPrompt: systemInstruction,
      responseJson: true,
      temperature: 0.7,
      context: {
        topic: opts.topic,
        sceneId: opts.sceneId,
        takeIndex: opts.takeIndex,
      },
    });

    const parsed = safeParseJSON(rawResponse) as GeneratedBrollPromptResult | null;

    if (parsed && parsed.descripcion_visual_broll) {
      return {
        descripcion_visual_broll: parsed.descripcion_visual_broll.trim(),
        broll_keywords: (parsed.broll_keywords || '').trim(),
      };
    }
  } catch (err: any) {
    logger.warn(`[BrollPromptGen] Error con proveedor principal (${provider}): ${err.message}`);

    // Si el proveedor configurado falla y hay Gemini API Key disponible como fallback secundario
    if (provider !== LLMProviderOption.GEMINI && config.GEMINI_API_KEY) {
      try {
        logger.info('[BrollPromptGen] Intentando fallback con Gemini API...');

        const fallbackService = createLLMService(LLMProviderOption.GEMINI);
        const fbResponse = await fallbackService.generateText(userPrompt, {
          systemPrompt: systemInstruction,
          responseJson: true,
          temperature: 0.7,
        });

        const parsed = safeParseJSON(fbResponse) as GeneratedBrollPromptResult | null;

        if (parsed && parsed.descripcion_visual_broll) {
          return {
            descripcion_visual_broll: parsed.descripcion_visual_broll.trim(),
            broll_keywords: (parsed.broll_keywords || '').trim(),
          };
        }
      } catch (fbErr: any) {
        logger.warn(`[BrollPromptGen] Fallback también falló: ${fbErr.message}`);
      }
    }

    throw err;
  }

  throw new Error('No se pudo generar el prompt B-roll con ningún proveedor LLM disponible');
}
