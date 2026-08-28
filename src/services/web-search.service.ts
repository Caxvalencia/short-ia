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
    logger.warn(i18nBackend.t('webSearch.noApiKey'));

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
      log.info(i18nBackend.t('webSearch.completed', { length: factsContext.length }));
    } else {
      log.warn(i18nBackend.t('webSearch.emptyResponse'));
    }

    return factsContext;
  } catch (error: any) {
    log.error(i18nBackend.t('webSearch.error', { error: error?.message || error }));

    return '';
  }
}
