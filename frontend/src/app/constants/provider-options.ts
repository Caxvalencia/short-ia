import {
  AppLanguage,
  ElevenLabsModel,
  ElevenLabsVoice,
  GeminiTextModel,
  GeminiTtsModel,
  MODELS_CATALOG,
  OpenAITextModel,
  OpenAITtsModel,
  OpenAITtsVoice,
  OpenRouterTextModel,
  Provider,
  VideoLanguage,
  VOICES_CATALOG,
} from '@short-ia/shared';

import { BGM_MODES, FREESOUND_PRESETS } from '../models/bgm-constants';
import { SUBTITLE_FONTS, SUBTITLE_POSITIONS, SUBTITLE_SIZES } from '../models/subtitle-constants';
import { TTS_STYLES, TTS_VOICES } from '../models/tts-constants';
import { I18nService } from '../services/i18n.service';

export interface SelectOption<T = string> {
  key: T;
  label: string;
}

export const PRESET_OPENROUTER_MODELS: string[] = MODELS_CATALOG.llm.openrouter.map((m) => m.id);

export const CREATE_JOB_DEFAULTS = {
  llmProvider: '',
  geminiModel: GeminiTextModel.FLASH_2_5,
  openaiModel: OpenAITextModel.GPT_4O_MINI,
  openrouterModel: '',
  tone: 'entretenido',
  language: VideoLanguage.ENGLISH,
  ttsProvider: '',
  geminiTtsModel: GeminiTtsModel.FLASH_TTS_2_5,
  elevenlabsModel: ElevenLabsModel.MULTILINGUAL_V2,

  openaiTtsModel: OpenAITtsModel.TTS_1,
  geminiVoice: 'Sadaltager',
  elevenlabsVoice: ElevenLabsVoice.RACHEL,
  openaiVoice: OpenAITtsVoice.ALLOY,
  voice: 'Sadaltager',
  voiceStyle: 'happy',
  voiceInstructions: '',

  imageProvider: '',
  aspectRatio: '9:16',
  targetDuration: 60,
  numScenes: 6,
  clipDuration: 10,
  subFont: 'Arial Black',
  subSize: '150',
  subPosition: 'bottom',
  subPrimaryColor: '#ffffff',
  subActiveColor: '#ffff00',
  subWords: 3,
  subUppercase: true,
  bgmMode: 'freesound',
  bgmTrack: '',
  bgmVolume: 0.3,
  editScript: true,
};

export const TONE_OPTIONS: SelectOption[] = [
  { key: 'entretenido', label: 'createJob.toneEntertainment' },
  { key: 'educativo y dinámico', label: 'createJob.toneEducational' },
  { key: 'motivacional', label: 'createJob.toneMotivational' },
  { key: 'dramático', label: 'createJob.toneDramatic' },
  { key: 'humorístico', label: 'createJob.toneHumorous' },
  { key: 'misterioso', label: 'createJob.toneMystery' },
  { key: 'informativo', label: 'createJob.toneInformative' },
];

export const LLM_PROVIDER_OPTIONS: SelectOption[] = [
  { key: '', label: 'createJob.autoConfig' },
  { key: Provider.GEMINI, label: 'Google Gemini' },
  { key: Provider.OPENAI, label: 'OpenAI (ChatGPT)' },
  { key: Provider.OPENROUTER, label: 'OpenRouter' },
];

export const SETTINGS_LLM_PROVIDER_OPTIONS: SelectOption[] = [
  { key: Provider.GEMINI, label: 'Google Gemini' },
  { key: Provider.OPENAI, label: 'OpenAI (ChatGPT)' },
  { key: Provider.OPENROUTER, label: 'OpenRouter' },
];

export const TTS_PROVIDER_OPTIONS: SelectOption[] = [
  { key: '', label: 'createJob.autoConfig' },
  { key: Provider.GEMINI, label: 'Google Gemini TTS' },
  { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
  { key: Provider.OPENAI, label: 'OpenAI Speech' },
];

export const SETTINGS_TTS_PROVIDER_OPTIONS: SelectOption[] = [
  { key: Provider.GEMINI, label: 'Google Gemini TTS' },
  { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
  { key: Provider.OPENAI, label: 'OpenAI Speech' },
];

export const IMAGE_PROVIDER_OPTIONS: SelectOption[] = [
  { key: '', label: 'createJob.autoConfig' },
  { key: Provider.HYBRID, label: 'createJob.brollHybridOption' },
  { key: Provider.GOOGLE_FLOW_ALT, label: 'Google Flow Bridge (Chrome Ext)' },
  { key: Provider.GEMINI, label: 'createJob.brollGeminiOption' },
  { key: Provider.PEXELS, label: 'Pexels Stock' },
  { key: Provider.PIXABAY, label: 'Pixabay Stock' },
  { key: Provider.UNSPLASH, label: 'createJob.brollUnsplashOption' },
  { key: Provider.NASA, label: 'createJob.brollNasaOption' },
  { key: Provider.COVERR, label: 'createJob.brollCoverrOption' },
  { key: Provider.LOCAL, label: 'createJob.brollLocalOption' },
];

export const SETTINGS_IMAGE_PROVIDER_OPTIONS: SelectOption[] = [
  { key: 'hybrid', label: 'Modo Híbrido (IA + Stock)' },
  { key: 'pexels', label: 'Pexels Stock' },
  { key: 'pixabay', label: 'Pixabay Stock' },
  { key: 'unsplash', label: 'Unsplash Stock (Fotos HD)' },
  { key: 'nasa', label: 'NASA Library (Ciencia/Espacio)' },
  { key: 'coverr', label: 'Coverr (Video HD)' },
  { key: 'gemini', label: 'Gemini Image (Generativo)' },
  { key: 'google-flow', label: 'Google Flow Bridge (Chrome Ext)' },
];

export const BGM_MODE_OPTIONS: SelectOption[] = [
  { key: 'freesound', label: 'createJob.bgmFreesound' },
  { key: 'tone', label: 'createJob.bgmAutoTone' },
  { key: 'none', label: 'createJob.bgmNone' },
  { key: 'random', label: 'createJob.bgmRandom' },
  { key: 'specific', label: 'createJob.bgmSpecific' },
];

export const ASPECT_RATIO_OPTIONS: SelectOption[] = [
  { key: '9:16', label: 'createJob.formatVertical' },
  { key: '16:9', label: 'createJob.formatHorizontal' },
  { key: '1:1', label: 'createJob.formatSquare' },
];

export const VIDEO_LANGUAGE_OPTIONS: SelectOption<VideoLanguage>[] = [
  { key: VideoLanguage.SPANISH, label: 'createJob.langEs' },
  { key: VideoLanguage.ENGLISH, label: 'createJob.langEn' },
  { key: VideoLanguage.PORTUGUESE, label: 'createJob.langPt' },
  { key: VideoLanguage.FRENCH, label: 'createJob.langFr' },
  { key: VideoLanguage.ITALIAN, label: 'createJob.langIt' },
  { key: VideoLanguage.GERMAN, label: 'createJob.langDe' },
];

export const APP_LANGUAGE_OPTIONS: SelectOption<AppLanguage>[] = [
  { key: AppLanguage.SPANISH, label: 'settings.preferences.langEs' },
  { key: AppLanguage.ENGLISH, label: 'settings.preferences.langEn' },
  { key: AppLanguage.PORTUGUESE, label: 'settings.preferences.langPt' },
];

export function getToneOptions(i18n: I18nService): SelectOption[] {
  return TONE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getLlmProviderOptions(i18n: I18nService): SelectOption[] {
  return LLM_PROVIDER_OPTIONS.map(({ key, label }) => ({
    key,
    label: label.startsWith('createJob.') ? i18n.t(label) : label,
  }));
}

export function getSettingsLlmProviderOptions(): SelectOption[] {
  return SETTINGS_LLM_PROVIDER_OPTIONS;
}

export function getGeminiModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.gemini.map((model) => ({
    key: model.id,
    label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
  }));
}

export function getOpenAIModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openai.map((model) => ({
    key: model.id,
    label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
  }));
}

export function getOpenRouterPresetOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openrouter.map((model) => {
    if (!model.id || model.id === OpenRouterTextModel.CUSTOM) {
      return {
        key: model.id,
        label: model.i18nKey ? i18n.t(model.i18nKey) : model.label,
      };
    }

    return {
      key: model.id,
      label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
    };
  });
}

export function getTtsProviderOptions(i18n: I18nService): SelectOption[] {
  return TTS_PROVIDER_OPTIONS.map(({ key, label }) => ({
    key,
    label: label.startsWith('createJob.') ? i18n.t(label) : label,
  }));
}

export function getSettingsTtsProviderOptions(): SelectOption[] {
  return SETTINGS_TTS_PROVIDER_OPTIONS;
}

export function getGeminiTtsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.gemini.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

export function getElevenLabsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.elevenlabs.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

export function getElevenLabsVoiceOptions(): SelectOption[] {
  return VOICES_CATALOG.elevenlabs.map((v) => ({
    key: v.id,
    label: v.label,
  }));
}

export function getOpenAiTtsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.openai.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

export function getOpenAiTtsVoiceOptions(): SelectOption[] {
  return VOICES_CATALOG.openai.map((v) => ({
    key: v.id,
    label: v.label,
  }));
}

export function getOpenAiImageModelOptions(): SelectOption[] {
  return MODELS_CATALOG.image.openai.map((m) => ({
    key: m.id,
    label: m.description ? `${m.label} (${m.description})` : m.label,
  }));
}

export function getGeminiVoiceOptions(): SelectOption[] {
  return VOICES_CATALOG.gemini.map((v) => ({
    key: v.id,
    label: v.label,
  }));
}

export function getImageProviderOptions(i18n: I18nService): SelectOption[] {
  return IMAGE_PROVIDER_OPTIONS.map(({ key, label }) => ({
    key,
    label: label.startsWith('createJob.') ? i18n.t(label) : label,
  }));
}

export function getSettingsImageProviderOptions(): SelectOption[] {
  return SETTINGS_IMAGE_PROVIDER_OPTIONS;
}

export function getGeminiImageModelOptions(): SelectOption[] {
  return MODELS_CATALOG.image.gemini.map((m) => ({
    key: m.id,
    label: m.description ? `${m.label} (${m.description})` : m.label,
  }));
}

export function getSubtitleSizeOptions(i18n: I18nService): SelectOption[] {
  return SUBTITLE_SIZES.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getSubtitlePositionOptions(i18n: I18nService): SelectOption[] {
  return SUBTITLE_POSITIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getTtsStyleOptions(i18n: I18nService): SelectOption[] {
  return TTS_STYLES.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getBgmModeOptions(i18n: I18nService): SelectOption[] {
  return BGM_MODE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getAspectRatioOptions(i18n: I18nService): SelectOption[] {
  return ASPECT_RATIO_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getVideoLanguageOptions(i18n: I18nService): SelectOption[] {
  return VIDEO_LANGUAGE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getAppLanguageOptions(i18n: I18nService): SelectOption<AppLanguage>[] {
  return APP_LANGUAGE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export {
  BGM_MODES,
  FREESOUND_PRESETS,
  SUBTITLE_FONTS,
  SUBTITLE_POSITIONS,
  SUBTITLE_SIZES,
  TTS_STYLES,
  TTS_VOICES,
};
