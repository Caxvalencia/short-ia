import { GoogleGenerativeAI } from '@google/generative-ai';
import { i18nBackend } from '@i18n';
import {
  DEFAULT_GEMINI_TEXT_MODEL,
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPEN_ROUTER_MODEL,
  Provider,
  resolveLanguageName,
} from '@short-ia/shared';
import OpenAI from 'openai';
import { EntregablesRedes, Guion } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';

export class MetadataService {
  private cleanText(text?: string): string {
    if (!text) return '';

    return (
      text
        // 1. Eliminar líneas completas que son llamadas a enlaces placeholder (ej: "🔗 Más sobre...: [Tu enlace aquí]")
        .replace(
          /(?:^|\n)\s*(?:[🔗👉➡️🌐]|enlace:?|link:?|más info:?|haz clic|visita|descubre más)[^\n]*\[[^\]]*\]\s*(?=\n|$)/gi,
          '',
        )
        // 2. Eliminar marcadores individuales entre corchetes tipo [Tu enlace aquí], [Link aquí], [Tu URL aquí]
        .replace(/\[(?:tu|su)?\s*(?:enlace|link|url|sitio|página)[^\]]*\]/gi, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    );
  }

  private cleanDeliverables(deliverables: EntregablesRedes): EntregablesRedes {
    const result: EntregablesRedes = {};

    for (const key of ['youtube', 'tiktok', 'instagram', 'facebook'] as const) {
      const item = deliverables[key] as any;

      if (item) {
        result[key] = {
          ...item,
          titulo: this.cleanText(item.titulo || item.title),
          title: this.cleanText(item.title || item.titulo),
          descripcion: this.cleanText(
            item.descripcion || item.description || item.caption || item.post_text,
          ),
          description: this.cleanText(
            item.description || item.descripcion || item.caption || item.post_text,
          ),
          caption: this.cleanText(
            item.caption || item.descripcion || item.description || item.post_text,
          ),
          post_text: this.cleanText(
            item.post_text || item.descripcion || item.description || item.caption,
          ),
        };
      }
    }

    return result;
  }

  async generateDeliverables(guion: Guion, topic?: string): Promise<EntregablesRedes> {
    const config = configService.getConfig();
    const provider = config.LLM_PROVIDER;

    logger.info(i18nBackend.t('metadata.generating', { provider }));

    const targetLanguage = resolveLanguageName(
      guion.meta.idioma || (guion.options as any)?.idioma || (guion.options as any)?.language,
    );

    const scriptTopic =
      topic || guion.meta.scene_context || guion.meta.angulo_narrativo || guion.meta.tono;

    const prompt = `Eres un experto copywriter de redes sociales de clase mundial.
Basándote en el siguiente guión de video corto (Short/Reel/TikTok), genera un objeto JSON que contenga los entregables de publicación para YouTube, TikTok, Instagram y Facebook.

IDIOMA OBLIGATORIO DE SALIDA: ${targetLanguage.toUpperCase()}
Todos los títulos, descripciones, captions, posts y hashtags que generes DEBEN estar redactados de forma nativa, persuasiva y coherente en idioma "${targetLanguage}".

GUIÓN DE VIDEO:
Tema del video: ${scriptTopic}
Tono del video: ${guion.meta.tono}
${guion.meta.angulo_narrativo ? `Ángulo narrativo: ${guion.meta.angulo_narrativo}\n` : ''}Escenas del video:
${guion.escenas.map((scene) => `- Escena ${scene.id}: [Voz: ${scene.texto_voz}] [Texto Pantalla: ${scene.texto_pantalla}]`).join('\n')}

Debes responder ÚNICAMENTE con un objeto JSON válido que siga exactamente este formato:
{
  "youtube": {
    "title": "Título llamativo para YouTube Short (máx 100 chars con emojis)",
    "description": "Descripción persuasiva y optimizada para SEO con resumen del contenido y hashtags",
    "tags": ["tag1", "tag2"]
  },
  "tiktok": {
    "caption": "Caption enganchador con hashtags en tendencia",
    "hashtags": ["#hashtag1", "#hashtag2"]
  },
  "instagram": {
    "caption": "Caption estilizado con emojis y llamado a la acción",
    "hashtags": ["#hashtag1", "#hashtag2"]
  },
  "facebook": {
    "post_text": "Texto descriptivo para la publicación de Reels de Facebook",
    "tags": ["tag1", "tag2"]
  }
}

REGLAS ESTRICTAS DE CONTENIDO:
1. IDIOMA: Todo el contenido devuelto debe estar exclusivamente en "${targetLanguage}".
2. PROHIBICIÓN ABSOLUTA DE PLACEHOLDERS DE ENLACE: NUNCA incluyas textos de relleno ni marcadores como "[Tu enlace aquí]", "[Link aquí]", "[Inserta tu enlace]", "[Tu URL]", ni ninguna frase entre corchetes relativa a enlaces ficticios. Las descripciones y copys deben estar 100% listas para publicar sin requerir edición manual.
3. Cada texto debe estar completamente adaptado al tono del video y captar la atención de la audiencia en los primeros 3 segundos.
4. Incluye hashtags relevantes directamente integrados o al final de la descripción.

IMPORTANTE: Responde únicamente con el JSON crudo, sin bloques de código markdown ni texto adicional.`;

    let rawDeliverables: EntregablesRedes;

    if (provider === Provider.OPENAI) {
      const apiKey = config.OPENAI_API_KEY;

      if (!apiKey) {
        throw new Error(i18nBackend.t('metadata.noOpenAiKey'));
      }

      const modelName = config.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;
      const client = new OpenAI({ apiKey });

      const response = await client.chat.completions.create({
        model: modelName,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error(i18nBackend.t('metadata.emptyOpenAiResponse'));
      }

      rawDeliverables = safeParseJSON(content) as EntregablesRedes;
    } else if (provider === Provider.GEMINI) {
      const apiKey = config.GEMINI_API_KEY;

      if (!apiKey) {
        throw new Error(i18nBackend.t('metadata.noGeminiKey'));
      }

      const modelName = config.GEMINI_TEXT_MODEL || DEFAULT_GEMINI_TEXT_MODEL;
      const genAI = new GoogleGenerativeAI(apiKey);

      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      });

      const result = await model.generateContent(prompt);
      const content = result.response.text();

      if (!content) {
        throw new Error(i18nBackend.t('metadata.emptyGeminiResponse'));
      }

      rawDeliverables = safeParseJSON(content) as EntregablesRedes;
    } else if (provider === Provider.GEMINI_WEB || provider === Provider.CHATGPT_WEB) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { ExtensionLLMService } = require('./extension-llm.service');
      const extService = new ExtensionLLMService(provider);
      const content = await extService.generateRawText(prompt, { guion });

      if (!content) {
        throw new Error(i18nBackend.t('metadata.emptyGeminiResponse'));
      }

      rawDeliverables = safeParseJSON(content) as EntregablesRedes;
    } else {
      // Default: openrouter
      const apiKey = config.OPEN_ROUTER_API_KEY;
      const modelName = config.OPEN_ROUTER_MODEL || DEFAULT_OPEN_ROUTER_MODEL;

      if (!apiKey) {
        throw new Error(i18nBackend.t('metadata.noOpenRouterKey'));
      }

      const client = new OpenAI({
        apiKey,
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
          'HTTP-Referer': 'https://short-ia.app',
          'X-Title': 'Short-IA',
        },
      });

      const response = await client.chat.completions.create({
        model: modelName,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error(i18nBackend.t('metadata.emptyOpenRouterResponse'));
      }

      rawDeliverables = safeParseJSON(content) as EntregablesRedes;
    }

    return this.cleanDeliverables(rawDeliverables);
  }
}

export const metadataService = new MetadataService();
