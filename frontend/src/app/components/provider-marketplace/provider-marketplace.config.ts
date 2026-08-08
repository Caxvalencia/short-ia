import { Provider } from '@short-ia/shared';
import { Camera, Cpu, Image, Layers, Mic, Sparkles, Waves } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

export interface ProviderItemConfig {
  id: Provider;
  name: string;
  category: 'llm' | 'tts' | 'visuals' | 'audio';
  badgeIcon: any;
  color: string;
  description: string;
  apiKeyField?: string;
}

export interface CategoryFilterOption {
  key: 'all' | 'llm' | 'tts' | 'visuals' | 'audio';
  label: string;
}

export function getCategoryFilterOptions(i18n?: I18nService): CategoryFilterOption[] {
  return [
    {
      key: 'all',
      label: i18n ? i18n.t('settings.marketplace.filterAll') : 'Todos los Proveedores',
    },
    { key: 'llm', label: i18n ? i18n.t('settings.marketplace.filterLlm') : 'Guiones & LLM' },
    { key: 'tts', label: i18n ? i18n.t('settings.marketplace.filterTts') : 'Voces & TTS' },
    {
      key: 'visuals',
      label: i18n ? i18n.t('settings.marketplace.filterVisuals') : 'Video & Fotos B-Roll',
    },
    {
      key: 'audio',
      label: i18n ? i18n.t('settings.marketplace.filterAudio') : 'Música & Audio BGM',
    },
  ];
}

export function getCategoryLabel(
  category: ProviderItemConfig['category'],
  i18n?: I18nService,
): string {
  switch (category) {
    case 'llm':
      return i18n ? i18n.t('settings.marketplace.filterLlm') : 'Modelo de Lenguaje LLM';
    case 'tts':
      return i18n ? i18n.t('settings.marketplace.filterTts') : 'Síntesis de Voz TTS';
    case 'visuals':
      return i18n ? i18n.t('settings.marketplace.filterVisuals') : 'Imágenes & Video B-Roll';
    case 'audio':
      return i18n ? i18n.t('settings.marketplace.filterAudio') : 'Música & Efectos Audio';
    default:
      return category;
  }
}

export function getProvidersList(i18n?: I18nService): ProviderItemConfig[] {
  return [
    {
      id: Provider.GEMINI,
      name: 'Google Gemini AI',
      category: 'llm',
      badgeIcon: Sparkles,
      color: '#06b6d4',
      description: 'Generación de guiones multiescena y voces sintetizadas en español e inglés.',
      apiKeyField: 'GEMINI_API_KEY',
    },
    {
      id: Provider.OPENAI,
      name: 'OpenAI (GPT-4o)',
      category: 'llm',
      badgeIcon: Cpu,
      color: '#10b981',
      description: 'Redacción avanzada de guiones y razonamiento conversacional.',
      apiKeyField: 'OPENAI_API_KEY',
    },
    {
      id: Provider.OPENROUTER,
      name: 'OpenRouter.ai',
      category: 'llm',
      badgeIcon: Layers,
      color: '#a855f7',
      description: 'Acceso unificado a DeepSeek-R1, Llama 3.3, Claude 3.5 y +100 modelos.',
      apiKeyField: 'OPEN_ROUTER_API_KEY',
    },
    {
      id: Provider.ELEVENLABS,
      name: 'ElevenLabs Voices',
      category: 'tts',
      badgeIcon: Mic,
      color: '#f59e0b',
      description: 'Síntesis de voz hiperrealista con clonación y emociones ultra naturales.',
      apiKeyField: 'ELEVENLABS_API_KEY',
    },
    {
      id: Provider.PEXELS,
      name: 'Pexels Stock Video',
      category: 'visuals',
      badgeIcon: Camera,
      color: '#059669',
      description: 'Catálogo de videos y fotografías stock 4K verticales libres de derechos.',
      apiKeyField: 'PEXELS_API_KEY',
    },
    {
      id: Provider.PIXABAY,
      name: 'Pixabay Media',
      category: 'visuals',
      badgeIcon: Image,
      color: '#2563eb',
      description: 'Clips de video e ilustraciones HD para apoyo visual B-Roll.',
      apiKeyField: 'PIXABAY_API_KEY',
    },
    {
      id: Provider.GOOGLE_FLOW,
      name: 'Google Labs Flow',
      category: 'visuals',
      badgeIcon: Waves,
      color: '#ec4899',
      description: 'Generación gratuita de imágenes IA vía extensión Chrome Flow Bridge.',
    },
  ];
}

export const PROVIDER_TEST_FIELD_MAP: Record<string, string> = {
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
  openrouter: 'OPEN_ROUTER_API_KEY',
  elevenlabs: 'ELEVENLABS_API_KEY',
  pexels: 'PEXELS_API_KEY',
  pixabay: 'PIXABAY_API_KEY',
};
