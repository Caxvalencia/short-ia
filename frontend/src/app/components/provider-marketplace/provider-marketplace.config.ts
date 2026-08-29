import { ConfigKey, Provider } from '@short-ia/shared';
import { Camera, Cpu, Image, Layers, Mic, Music, Sparkles, Waves } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

export enum ProviderCategory {
  All = 'all',
  LLM = 'llm',
  TTS = 'tts',
  VISUALS = 'visuals',
  AUDIO = 'audio',
}

export interface ProviderItemConfig {
  id: Provider;
  name: string;
  category: ProviderCategory;
  badgeIcon: any;
  color: string;
  description: string;
  apiKeyField?: string;
}

export interface CategoryFilterOption {
  key: ProviderCategory;
  label: string;
}

export function getCategoryFilterOptions(i18n: I18nService): CategoryFilterOption[] {
  return [
    {
      key: ProviderCategory.All,
      label: i18n.t('settings.marketplace.filterAll'),
    },
    { key: ProviderCategory.LLM, label: i18n.t('settings.marketplace.filterLlm') },
    { key: ProviderCategory.TTS, label: i18n.t('settings.marketplace.filterTts') },
    {
      key: ProviderCategory.VISUALS,
      label: i18n.t('settings.marketplace.filterVisuals'),
    },
    { key: ProviderCategory.AUDIO, label: i18n.t('settings.marketplace.filterAudio') },
  ];
}

export function getCategoryLabel(
  category: ProviderItemConfig['category'],
  i18n: I18nService,
): string {
  const categoryLabels = {
    [ProviderCategory.All]: i18n.t('settings.marketplace.filterAll'),
    [ProviderCategory.LLM]: i18n.t('settings.marketplace.filterLlm'),
    [ProviderCategory.TTS]: i18n.t('settings.marketplace.filterTts'),
    [ProviderCategory.VISUALS]: i18n.t('settings.marketplace.filterVisuals'),
    [ProviderCategory.AUDIO]: i18n.t('settings.marketplace.filterAudio'),
  };

  return categoryLabels[category] || category;
}

export function getProvidersList(i18n: I18nService): ProviderItemConfig[] {
  return [
    {
      id: Provider.GEMINI,
      name: 'Google Gemini AI',
      category: ProviderCategory.LLM,
      badgeIcon: Sparkles,
      color: '#06b6d4',
      description: i18n.t('settings.marketplace.geminiDesc'),
      apiKeyField: ConfigKey.GEMINI_API_KEY,
    },
    {
      id: Provider.OPENAI,
      name: 'OpenAI (GPT-4o)',
      category: ProviderCategory.LLM,
      badgeIcon: Cpu,
      color: '#10b981',
      description: i18n.t('settings.marketplace.openaiDesc'),
      apiKeyField: ConfigKey.OPENAI_API_KEY,
    },
    {
      id: Provider.OPENROUTER,
      name: 'OpenRouter.ai',
      category: ProviderCategory.LLM,
      badgeIcon: Layers,
      color: '#a855f7',
      description: i18n.t('settings.marketplace.openrouterDesc'),
      apiKeyField: ConfigKey.OPEN_ROUTER_API_KEY,
    },
    {
      id: Provider.ELEVENLABS,
      name: 'ElevenLabs Voices',
      category: ProviderCategory.TTS,
      badgeIcon: Mic,
      color: '#f59e0b',
      description: i18n.t('settings.marketplace.elevenlabsDesc'),
      apiKeyField: ConfigKey.ELEVENLABS_API_KEY,
    },
    {
      id: Provider.PEXELS,
      name: 'Pexels Stock Video',
      category: ProviderCategory.VISUALS,
      badgeIcon: Camera,
      color: '#059669',
      description: i18n.t('settings.marketplace.pexelsDesc'),
      apiKeyField: ConfigKey.PEXELS_API_KEY,
    },
    {
      id: Provider.PIXABAY,
      name: 'Pixabay Media',
      category: ProviderCategory.VISUALS,
      badgeIcon: Image,
      color: '#2563eb',
      description: i18n.t('settings.marketplace.pixabayDesc'),
      apiKeyField: ConfigKey.PIXABAY_API_KEY,
    },
    {
      id: Provider.UNSPLASH,
      name: 'Unsplash Photos',
      category: ProviderCategory.VISUALS,
      badgeIcon: Image,
      color: '#6366f1',
      description: i18n.t('settings.marketplace.unsplashDesc'),
      apiKeyField: ConfigKey.UNSPLASH_API_KEY,
    },
    {
      id: Provider.FREESOUND,
      name: 'Freesound SFX & Audio',
      category: ProviderCategory.AUDIO,
      badgeIcon: Waves,
      color: '#f97316',
      description: i18n.t('settings.marketplace.freesoundDesc'),
      apiKeyField: ConfigKey.FREESOUND_API_KEY,
    },
    {
      id: Provider.JAMENDO,
      name: 'Jamendo Music',
      category: ProviderCategory.AUDIO,
      badgeIcon: Music,
      color: '#ec4899',
      description: i18n.t('settings.marketplace.jamendoDesc'),
      apiKeyField: ConfigKey.JAMENDO_CLIENT_ID,
    },
  ];
}

export const PROVIDER_TEST_FIELD_MAP: Record<string, ConfigKey> = {
  gemini: ConfigKey.GEMINI_API_KEY,
  openai: ConfigKey.OPENAI_API_KEY,
  openrouter: ConfigKey.OPEN_ROUTER_API_KEY,
  elevenlabs: ConfigKey.ELEVENLABS_API_KEY,
  pexels: ConfigKey.PEXELS_API_KEY,
  pixabay: ConfigKey.PIXABAY_API_KEY,
  unsplash: ConfigKey.UNSPLASH_API_KEY,
  freesound: ConfigKey.FREESOUND_API_KEY,
  jamendo: ConfigKey.JAMENDO_CLIENT_ID,
};
