import { createJobLogger, logger } from '../utils/logger';
import { configService } from './config.service';
import { i18nBackend } from './i18n.service';

/**
 * Servicio centralizado de búsqueda e investigación en internet.
 * Utiliza Google Search Grounding para obtener hechos verídicos, cifras y fechas actualizadas
 * sobre cualquier tema antes de redactar el guión con el LLM activo.
 */
export async function performWebResearch(topic: string, jobId?: string): Promise<string> {
  const apiKey = configService.getConfig().GEMINI_API_KEY;

  if (!apiKey) {
    logger.warn(
      '[Búsqueda Web] ⚠️ GEMINI_API_KEY no configurada. Omitiendo investigación en Google.',
    );

    return '';
  }

  const log = jobId ? createJobLogger(jobId, 'WEB-SEARCH') : logger;
  log.info(i18nBackend.t('webSearch.searching', { topic }));

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);

    const researchModel = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction:
        'Eres un investigador experto. Busca información verídica, actual e histórica en internet sobre el tema y devuelve un informe conciso con hechos clave, cifras y fechas importantes respaldadas.',
      tools: [{ googleSearch: {} }] as any,
    });

    const researchResult = await researchModel.generateContent(
      `Investiga en internet sobre el tema: "${topic}". Obtén hechos clave, cifras relevantes y fechas importantes.`,
    );

    const factsContext = researchResult.response.text() || '';

    if (factsContext) {
      log.info(
        `[Búsqueda Web] ✅ Investigación en Google completada (${factsContext.length} caracteres recopilados).`,
      );
    } else {
      log.warn(`[Búsqueda Web] ⚠️ La búsqueda en Google no arrojó texto de respuesta.`);
    }

    return factsContext;
  } catch (error) {
    log.error(`[Búsqueda Web] ❌ Error durante la investigación en Google: ${error}`);

    return '';
  }
}
