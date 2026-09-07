import { i18nBackend } from '@i18n';
import { resolveLanguageName } from '@short-ia/shared';
import { EntregablesRedes, Guion, LLMProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';
import { createLLMService } from './llm.factory';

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

    const llmService = createLLMService(provider as LLMProvider);
    const content = await llmService.generateText(prompt, {
      responseJson: true,
      temperature: 0.7,
      context: { guion },
    });

    if (!content) {
      throw new Error(i18nBackend.t('metadata.emptyGeminiResponse'));
    }

    const rawDeliverables = safeParseJSON(content) as EntregablesRedes;

    return this.cleanDeliverables(rawDeliverables);
  }
}

export const metadataService = new MetadataService();
