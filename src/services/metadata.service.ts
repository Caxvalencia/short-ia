import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { EntregablesRedes, Guion } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';

export class MetadataService {
  async generateDeliverables(guion: Guion): Promise<EntregablesRedes> {
    const provider = process.env['METADATA_LLM_PROVIDER'] ?? 'openrouter';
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
    "titulo": "Título llamativo para YouTube Shorts con gancho",
    "descripcion": "Descripción del video Shorts, que incluya un breve resumen y llamados a la acción, emojis y 3-5 tags/hashtags relevantes.",
    "tags": ["tag1", "tag2", "tag3"]
  },
  "tiktok": {
    "titulo": "Título de video para TikTok (corto)",
    "descripcion": "Copy descriptivo para TikTok con tono informal, emojis y hashtags populares sobre el tema.",
    "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
  },
  "instagram": {
    "titulo": "Título para Instagram Reel",
    "descripcion": "Copy completo e inspirador para la descripción de Instagram, estructurado con saltos de línea, emojis y una lista de hashtags al final.",
    "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
  },
  "facebook": {
    "titulo": "Título de publicación para Facebook Video",
    "descripcion": "Descripción amigable y descriptiva para invitar a comentar o compartir en Facebook.",
    "tags": ["tag1", "tag2"]
  }
}

IMPORTANTE: Responde únicamente con el JSON crudo, sin bloques de código markdown ni texto adicional.`;

    if (provider === 'openai') {
      const apiKey = process.env['OPENAI_API_KEY'];
      if (!apiKey) throw new Error('OPENAI_API_KEY no está configurada para metadatos');
      const modelName = process.env['METADATA_OPENAI_MODEL'] ?? 'gpt-4o-mini';
      const client = new OpenAI({ apiKey });
      const response = await client.chat.completions.create({
        model: modelName,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });
      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('Respuesta vacía de OpenAI');
      return safeParseJSON(content) as EntregablesRedes;
    } else if (provider === 'gemini') {
      const apiKey = process.env['GEMINI_API_KEY'];
      if (!apiKey) throw new Error('GEMINI_API_KEY no está configurada para metadatos');
      const modelName = process.env['METADATA_GEMINI_MODEL'] ?? 'gemini-2.0-flash';
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
      });
      const result = await model.generateContent(prompt);
      const content = result.response.text();
      if (!content) throw new Error('Respuesta vacía de Gemini');
      return safeParseJSON(content) as EntregablesRedes;
    } else {
      // Default: openrouter
      const apiKey = process.env['OPEN_ROUTER_API_KEY'];
      if (!apiKey) throw new Error('OPEN_ROUTER_API_KEY no está configurada para metadatos');
      const modelName = process.env['METADATA_OPENROUTER_MODEL'] ?? 'google/gemini-2.5-flash';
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
      if (!content) throw new Error('Respuesta vacía de OpenRouter');
      return safeParseJSON(content) as EntregablesRedes;
    }
  }
}

export const metadataService = new MetadataService();
