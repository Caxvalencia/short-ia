import { GoogleGenerativeAI } from '@google/generative-ai';
import { Provider } from '@short-ia/shared';
import OpenAI from 'openai';
import { EntregablesRedes, Guion } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';

export class MetadataService {
  async generateDeliverables(guion: Guion): Promise<EntregablesRedes> {
    const config = configService.getConfig();
    const provider = config.METADATA_LLM_PROVIDER;

    logger.info(`[MetadataService] Generando entregables usando proveedor: ${provider}`);

    const prompt = `Eres un experto copywriter de redes sociales. Basándote en el siguiente guión de video corto (Short/Reel/TikTok), genera un objeto JSON que contenga los entregables de publicación para YouTube, TikTok, Instagram y Facebook.

GUIÓN DE VIDEO:
Tema: ${guion.meta.tono}
Tono del video: ${guion.meta.tono}
Escenas del video:
${guion.escenas.map((e) => `- Escena ${e.id}: [Voz: ${e.texto_voz}] [Texto Pantalla: ${e.texto_pantalla}]`).join('\n')}

Debes responder ÚNICAMENTE con un objeto JSON válido que siga exactamente este formato:
{
  "youtube": {
    "title": "Título llamativo para YouTube Short (máx 100 chars con emojis)",
    "description": "Descripción optimizada SEO con enlaces y hashtags",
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

IMPORTANTE: Responde únicamente con el JSON crudo, sin bloques de código markdown ni texto adicional.`;

    if (provider === Provider.OPENAI) {
      const apiKey = config.OPENAI_API_KEY;

      if (!apiKey) {
        throw new Error('OPENAI_API_KEY no está configurada para metadatos');
      }

      const modelName = config.METADATA_OPENAI_MODEL!;
      const client = new OpenAI({ apiKey });

      const response = await client.chat.completions.create({
        model: modelName,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error('Respuesta vacía de OpenAI');
      }

      return safeParseJSON(content) as EntregablesRedes;
    }

    if (provider === Provider.GEMINI) {
      const apiKey = config.GEMINI_API_KEY;

      if (!apiKey) {
        throw new Error('GEMINI_API_KEY no está configurada para metadatos');
      }

      const modelName = config.METADATA_GEMINI_MODEL || 'gemini-2.0-flash';
      const genAI = new GoogleGenerativeAI(apiKey);

      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      });

      const result = await model.generateContent(prompt);
      const content = result.response.text();

      if (!content) {
        throw new Error('Respuesta vacía de Gemini');
      }

      return safeParseJSON(content) as EntregablesRedes;
    }

    // Default: openrouter
    const apiKey = config.OPEN_ROUTER_API_KEY;
    const modelName = config.METADATA_OPENROUTER_MODEL!;

    if (!apiKey) {
      throw new Error('OPEN_ROUTER_API_KEY no está configurada para metadatos');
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
      throw new Error('Respuesta vacía de OpenRouter');
    }

    return safeParseJSON(content) as EntregablesRedes;
  }
}

export const metadataService = new MetadataService();
