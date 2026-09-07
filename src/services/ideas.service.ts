import { i18nBackend } from '@i18n';
import { DEFAULT_LLM_PROVIDER, Provider, resolveLanguageName } from '@short-ia/shared';
import { LLMProvider } from '../types/script.types';
import { logger } from '../utils/logger';
import { safeParseJSON } from '../utils/validator';
import { configService } from './config.service';
import { createLLMService } from './llm.factory';

export interface VideoIdea {
  id: number;
  titulo_sugerido: string;
  tema_cientifico: string;
  gancho_0_3s: string;
  explicacion_narrada: string;
  apoyo_visual_sugerido: string;
  cierre_o_cta: string;
}

export interface GenerateIdeasOptions {
  topic?: string;
  count?: number;
  language?: string;
  llm_provider?: string;
  llm_model?: string;
  openrouter_model?: string;
}

export class IdeasService {
  buildPrompt(options: GenerateIdeasOptions): string {
    const rawCount =
      options.count !== undefined && !isNaN(options.count) ? Number(options.count) : 5;
    const count = Math.min(Math.max(rawCount, 1), 10);
    const targetLanguage = resolveLanguageName(options.language || 'español');
    const specificTopic = options.topic?.trim();

    const ideasLabel = count === 1 ? '1 idea' : `${count} ideas`;

    return `Actúa como un divulgador científico experto y guionista profesional de YouTube Shorts / TikTok.

Tu tarea es generar exactamente ${ideasLabel} de contenido científico de alto impacto listas para narrar en voz en off (sin depender de que el usuario interactúe con la pantalla o escuche audios raros).

${
  specificTopic
    ? `ENFOQUE TEMÁTICO O NICHO SOLICITADO: "${specificTopic}"
Desarrolla ${count === 1 ? 'la idea' : `las ${count} ideas`} explorando ángulos curiosos, impactantes y contraintuitivos sobre esta área temática.`
    : `ENFOQUE TEMÁTICO: Fenómenos científicos variados, asombrosos y contraintuitivos (física extrema, biología oculta, neurociencia, astrofísica real, geología fascinante).`
}

IDIOMA OBLIGATORIO DE SALIDA: ${targetLanguage.toUpperCase()}
Todos los textos (título, tema, gancho, explicación, apoyo visual y cierre) DEBEN estar redactados de forma nativa y fluida en idioma "${targetLanguage}".

### Criterios estrictos para los temas:
1. **Rigor y Veracidad:** La base científica debe ser 100% real, verificable en literatura científica y libre de mitos populares o datos desmentidos.
2. **Cero Clichés:** Evita temas trillados (como el mito del 10% del cerebro, nitrógeno líquido genérico, o la paradoja de Fermi superficial). Prioriza fenómenos contraintuitivos, descubrimientos curiosos, biología extrema, astrofísica real, geología o neurociencia.
3. **Estructura Narrada:** Pensado para ser contado con la voz, con un gancho demoledor en los primeros 3 segundos y una explicación concisa y accesible sin perder precisión técnica.

### Formato de salida:
Debes responder ÚNICAMENTE con un bloque de código JSON válido (sin texto introductorio, sin explicaciones antes ni después del bloque JSON).

Usa exactamente el siguiente esquema JSON (un arreglo de ${count} objetos):

[
  {
    "id": 1,
    "titulo_sugerido": "Título magnético con emojis",
    "tema_cientifico": "Concepto o fenómeno exacto (ej. Termodinámica en microgravedad, Efecto Cherenkov, etc.)",
    "gancho_0_3s": "Frase de apertura hablada para captar atención inmediata",
    "explicacion_narrada": "Guion breve y claro explicando el porqué científico del fenómeno en 40-60 palabras",
    "apoyo_visual_sugerido": "Descripción del B-roll, animaciones o tomas reales que ilustran la voz",
    "cierre_o_cta": "Frase de remate o pregunta para motivar comentarios"
  }
]`;
  }

  async generateIdeas(options: GenerateIdeasOptions = {}): Promise<VideoIdea[]> {
    const config = configService.getConfig();
    const provider = (options.llm_provider ||
      config.LLM_PROVIDER ||
      DEFAULT_LLM_PROVIDER) as LLMProvider;
    const model =
      provider === Provider.OPENROUTER
        ? options.openrouter_model || options.llm_model
        : options.llm_model;

    logger.info(i18nBackend.t('ideas.generating', { provider: provider || 'gemini' }));

    const prompt = this.buildPrompt(options);
    const llmService = createLLMService(provider, model);

    const rawContent = await llmService.generateText(prompt, {
      responseJson: true,
      temperature: 0.7,
      context: { topic: options.topic },
    });

    if (!rawContent) {
      throw new Error(i18nBackend.t('ideas.emptyResponse'));
    }

    const parsed = safeParseJSON(rawContent);

    if (Array.isArray(parsed)) {
      return parsed.map((item, index) => ({
        id: typeof item.id === 'number' ? item.id : index + 1,
        titulo_sugerido: item.titulo_sugerido || item.title || '',
        tema_cientifico: item.tema_cientifico || item.scientific_topic || '',
        gancho_0_3s: item.gancho_0_3s || item.hook || '',
        explicacion_narrada: item.explicacion_narrada || item.explanation || '',
        apoyo_visual_sugerido: item.apoyo_visual_sugerido || item.visual_support || '',
        cierre_o_cta: item.cierre_o_cta || item.cta || '',
      }));
    }

    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as any).ideas)) {
      return (parsed as any).ideas.map((item: any, index: number) => ({
        id: typeof item.id === 'number' ? item.id : index + 1,
        titulo_sugerido: item.titulo_sugerido || item.title || '',
        tema_cientifico: item.tema_cientifico || item.scientific_topic || '',
        gancho_0_3s: item.gancho_0_3s || item.hook || '',
        explicacion_narrada: item.explicacion_narrada || item.explanation || '',
        apoyo_visual_sugerido: item.apoyo_visual_sugerido || item.visual_support || '',
        cierre_o_cta: item.cierre_o_cta || item.cta || '',
      }));
    }

    throw new Error(i18nBackend.t('ideas.invalidFormat'));
  }
}

export const ideasService = new IdeasService();
