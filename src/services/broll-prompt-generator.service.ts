import { GoogleGenerativeAI } from '@google/generative-ai';
import { LLMProviderOption } from '@short-ia/shared';
import OpenAI from 'openai';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';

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
}

export interface GeneratedBrollPromptResult {
  descripcion_visual_broll: string;
  broll_keywords: string;
}

export async function generateBrollPromptWithLLM(
  opts: GenerateBrollPromptOptions,
): Promise<GeneratedBrollPromptResult> {
  const config = configService.getConfig();
  const provider = (config.LLM_PROVIDER as string) || LLMProviderOption.GEMINI;

  const takeInfo =
    opts.totalTakes > 1
      ? `Toma ${opts.takeIndex + 1} de ${opts.totalTakes}`
      : 'Toma principal de la escena';

  const systemInstruction = `Eres un Director de Arte y Diseñador Visual de Cine y Publicidad especializado en generar prompts cinematográficos para modelos de Inteligencia Artificial generativa de video e imágenes (como Google Imagen 3, Veo, Midjourney, Stable Diffusion).
Tu misión es redactar una descripción visual (prompt de B-roll) sumamente atractiva, descriptiva, dinámica y cinemática que complemente a la perfección el fragmento de la escena y la toma especificada.

REGLAS PARA EL PROMPT VISUAL (descripcion_visual_broll):
1. Describe la escena con composición visual clara (primer plano, vista aérea, plano medio, ángulo holandés, macro, etc.), iluminación (cinemática, luz de neón, luz suave natural, contraluz, sombras dramáticas), acción o movimiento de cámara, estilo y atmósfera.
2. Si es una toma secundaria (Toma 2, Toma 3, etc.), proporciona una variación visual o la siguiente acción lógica que continúe la historia visual sin repetir exactamente la toma anterior.
3. El prompt debe ser en español descriptivo y rico en detalles visuales.
4. Genera también entre 3 y 5 keywords en INGLÉS optimizadas para buscar en bancos de stock (Pexels/Pixabay).

DEBES RESPONDER ÚNICAMENTE EN FORMATO JSON VÁLIDO con la siguiente estructura:
{
  "descripcion_visual_broll": "Descripción cinematográfica completa del visual...",
  "broll_keywords": "keyword1, keyword2, keyword3, keyword4"
}`;

  const userPrompt = `Genera el prompt visual para la siguiente toma:
TEMA DEL VIDEO: ${opts.topic}
ESCENA: #${opts.sceneId} (${takeInfo})
TEXTO NARRADO EN VOZ: "${opts.texto_voz || ''}"
TITULAR EN PANTALLA: "${opts.texto_pantalla || ''}"
${opts.existingPrompt ? `PROMPT VISUAL EXISTENTE: "${opts.existingPrompt}"` : ''}
${opts.promptHint ? `INDICACIÓN O IDEA DEL USUARIO: "${opts.promptHint}"` : ''}

Recuerda: Devuelve exclusivamente el JSON con "descripcion_visual_broll" y "broll_keywords".`;

  logger.info(
    `[BrollPromptGen] Generando prompt B-Roll con LLM (${provider}) para Escena ${opts.sceneId} - ${takeInfo}`,
  );

  // 1. Intentar con OpenAI si está seleccionado
  if (provider === LLMProviderOption.OPENAI && config.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });
      const response = await openai.chat.completions.create({
        model: config.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });
      const content = response.choices[0]?.message?.content || '{}';
      const parsed = safeParseJSON(content) as GeneratedBrollPromptResult | null;
      if (parsed && parsed.descripcion_visual_broll) {
        return {
          descripcion_visual_broll: parsed.descripcion_visual_broll.trim(),
          broll_keywords: (parsed.broll_keywords || '').trim(),
        };
      }
    } catch (err) {
      logger.warn(`[BrollPromptGen] Fallo con OpenAI: ${String(err)}`);
    }
  }

  // 2. Intentar con OpenRouter si está seleccionado
  if (provider === LLMProviderOption.OPENROUTER && config.OPEN_ROUTER_API_KEY) {
    try {
      const openrouter = new OpenAI({
        apiKey: config.OPEN_ROUTER_API_KEY,
        baseURL: 'https://openrouter.ai/api/v1',
      });
      const response = await openrouter.chat.completions.create({
        model: config.OPEN_ROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });
      const content = response.choices[0]?.message?.content || '{}';
      const parsed = safeParseJSON(content) as GeneratedBrollPromptResult | null;
      if (parsed && parsed.descripcion_visual_broll) {
        return {
          descripcion_visual_broll: parsed.descripcion_visual_broll.trim(),
          broll_keywords: (parsed.broll_keywords || '').trim(),
        };
      }
    } catch (err) {
      logger.warn(`[BrollPromptGen] Fallo con OpenRouter: ${String(err)}`);
    }
  }

  // 3. Gemini (predeterminado o fallback)
  if (config.GEMINI_API_KEY) {
    const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: config.GEMINI_TEXT_MODEL || 'gemini-2.5-flash',
      systemInstruction: systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });
    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    const parsed = safeParseJSON(text) as GeneratedBrollPromptResult | null;

    if (parsed && parsed.descripcion_visual_broll) {
      return {
        descripcion_visual_broll: parsed.descripcion_visual_broll.trim(),
        broll_keywords: (parsed.broll_keywords || '').trim(),
      };
    }
  }

  throw new Error('No se pudo generar el prompt B-roll con ningún proveedor LLM disponible');
}
