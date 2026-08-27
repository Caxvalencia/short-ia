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

export function getToneOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: 'entretenido', label: 'Entretenido' },
      { key: 'educativo y dinámico', label: 'Educativo y dinámico' },
      { key: 'motivacional', label: 'Motivacional' },
      { key: 'dramático', label: 'Dramático' },
      { key: 'humorístico', label: 'Humorístico' },
      { key: 'misterioso', label: 'Misterioso' },
      { key: 'informativo', label: 'Informativo' },
    ];
  }

  return [
    { key: 'entretenido', label: i18n.t('createJob.toneEntertainment') },
    { key: 'educativo y dinámico', label: i18n.t('createJob.toneEducational') },
    { key: 'motivacional', label: i18n.t('createJob.toneMotivational') },
    { key: 'dramático', label: i18n.t('createJob.toneDramatic') },
    { key: 'humorístico', label: i18n.t('createJob.toneHumorous') },
    { key: 'misterioso', label: i18n.t('createJob.toneMystery') },
    { key: 'informativo', label: i18n.t('createJob.toneInformative') },
  ];
}

export function getLlmProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: i18n ? i18n.t('createJob.autoConfig') : 'Auto (config global)' },
    { key: Provider.GEMINI, label: 'Google Gemini' },
    { key: Provider.OPENAI, label: 'OpenAI (ChatGPT)' },
    { key: Provider.OPENROUTER, label: 'OpenRouter' },
  ];
}

export function getSettingsLlmProviderOptions(): SelectOption[] {
  return [
    { key: Provider.GEMINI, label: 'Google Gemini' },
    { key: Provider.OPENAI, label: 'OpenAI (ChatGPT)' },
    { key: Provider.OPENROUTER, label: 'OpenRouter' },
  ];
}

export function getGeminiModelOptions(i18n?: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.gemini.map((model) => {
    const localized = i18n && model.i18nKey ? i18n.t(model.i18nKey) : undefined;

    return {
      key: model.id,
      label: localized ? `${model.label} (${localized})` : model.label,
    };
  });
}

export function getOpenAIModelOptions(i18n?: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openai.map((model) => {
    const localized = i18n && model.i18nKey ? i18n.t(model.i18nKey) : undefined;

    return {
      key: model.id,
      label: localized ? `${model.label} (${localized})` : model.label,
    };
  });
}

export function getOpenRouterPresetOptions(i18n?: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openrouter.map((model) => {
    if (!model.id) {
      return {
        key: '',
        label: i18n && model.i18nKey ? i18n.t(model.i18nKey) || model.label : model.label,
      };
    }

    if (model.id === OpenRouterTextModel.CUSTOM) {
      return {
        key: OpenRouterTextModel.CUSTOM,
        label: i18n && model.i18nKey ? i18n.t(model.i18nKey) || model.label : model.label,
      };
    }

    const localized = i18n && model.i18nKey ? i18n.t(model.i18nKey) : undefined;

    return {
      key: model.id,
      label: localized ? `${model.label} (${localized})` : model.label,
    };
  });
}

export function getTtsProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: i18n ? i18n.t('createJob.autoConfig') : 'Auto (config global)' },
    { key: Provider.GEMINI, label: 'Google Gemini TTS' },
    { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
    { key: Provider.OPENAI, label: 'OpenAI Speech' },
  ];
}

export function getSettingsTtsProviderOptions(): SelectOption[] {
  return [
    { key: Provider.GEMINI, label: 'Google Gemini TTS' },
    { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
    { key: Provider.OPENAI, label: 'OpenAI Speech' },
  ];
}

export function getGeminiTtsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.gemini.map((m) => ({
    key: m.id,
    label: i18n && m.i18nKey ? i18n.t(m.i18nKey) || m.label : m.label,
  }));
}

export function getElevenLabsModelOptions(i18n?: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.elevenlabs.map((m) => ({
    key: m.id,
    label: i18n && m.i18nKey ? i18n.t(m.i18nKey) || m.label : m.label,
  }));
}

export function getElevenLabsVoiceOptions(): SelectOption[] {
  return VOICES_CATALOG.elevenlabs.map((v) => ({
    key: v.id,
    label: v.label,
  }));
}

export function getOpenAiTtsModelOptions(i18n?: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.openai.map((m) => ({
    key: m.id,
    label: i18n && m.i18nKey ? i18n.t(m.i18nKey) || m.label : m.label,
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

export function getImageProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: i18n ? i18n.t('createJob.autoConfig') : 'Auto (config global)' },
    {
      key: Provider.HYBRID,
      label: i18n ? i18n.t('createJob.brollHybridOption') : 'Modo Híbrido (IA + Stock)',
    },
    { key: Provider.GOOGLE_FLOW_ALT, label: 'Google Flow Bridge (Chrome Ext)' },
    {
      key: Provider.GEMINI,
      label: i18n ? i18n.t('createJob.brollGeminiOption') : 'Gemini Image (Generativo)',
    },
    { key: Provider.PEXELS, label: 'Pexels Stock' },
    { key: Provider.PIXABAY, label: 'Pixabay Stock' },
    {
      key: Provider.UNSPLASH,
      label: i18n ? i18n.t('createJob.brollUnsplashOption') : 'Unsplash Stock (Fotos HD)',
    },
    {
      key: Provider.NASA,
      label: i18n ? i18n.t('createJob.brollNasaOption') : 'NASA Library (Ciencia/Espacio)',
    },
    {
      key: Provider.COVERR,
      label: i18n ? i18n.t('createJob.brollCoverrOption') : 'Coverr (Video HD)',
    },
    {
      key: Provider.LOCAL,
      label: i18n ? i18n.t('createJob.brollLocalOption') : 'Local manual + fallback stock',
    },
  ];
}

export function getSettingsImageProviderOptions(): SelectOption[] {
  return [
    { key: 'hybrid', label: 'Modo Híbrido (IA + Stock)' },
    { key: 'pexels', label: 'Pexels Stock' },
    { key: 'pixabay', label: 'Pixabay Stock' },
    { key: 'unsplash', label: 'Unsplash Stock (Fotos HD)' },
    { key: 'nasa', label: 'NASA Library (Ciencia/Espacio)' },
    { key: 'coverr', label: 'Coverr (Video HD)' },
    { key: 'gemini', label: 'Gemini Image (Generativo)' },
    { key: 'google-flow', label: 'Google Flow Bridge (Chrome Ext)' },
  ];
}

export function getGeminiImageModelOptions(): SelectOption[] {
  return MODELS_CATALOG.image.gemini.map((m) => ({
    key: m.id,
    label: m.description ? `${m.label} (${m.description})` : m.label,
  }));
}

export function getSubtitleSizeOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return SUBTITLE_SIZES.map((s) => ({ key: s.value, label: s.label }));
  }

  return [
    { key: '60', label: i18n.t('createJob.subSizeVerySmall') },
    { key: '80', label: i18n.t('createJob.subSizeSmall') },
    { key: '100', label: i18n.t('createJob.subSizeNormal') },
    { key: '120', label: i18n.t('createJob.subSizeMedium') },
    { key: '150', label: i18n.t('createJob.subSizeLarge') },
    { key: '180', label: i18n.t('createJob.subSizeExtraLarge') },
    { key: '200', label: i18n.t('createJob.subSizeVeryLarge') },
    { key: '240', label: i18n.t('createJob.subSizeGiant') },
    { key: '280', label: i18n.t('createJob.subSizeSuperGiant') },
  ];
}

export function getSubtitlePositionOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return SUBTITLE_POSITIONS.map((p) => ({ key: p.value, label: p.label }));
  }

  return [
    { key: 'top', label: i18n.t('createJob.subPosTop') },
    { key: 'center', label: i18n.t('createJob.subPosCenter') },
    { key: 'bottom', label: i18n.t('createJob.subPosBottom') },
  ];
}

export function getTtsStyleOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return TTS_STYLES.map((s) => ({ key: s.value, label: s.label }));
  }

  return [
    { key: '', label: i18n.t('createJob.ttsStyleNormal') },
    { key: 'happy', label: i18n.t('createJob.ttsStyleHappy') },
    { key: 'excited', label: i18n.t('createJob.ttsStyleExcited') },
    { key: 'whispers', label: i18n.t('createJob.ttsStyleWhispers') },
    { key: 'shouting', label: i18n.t('createJob.ttsStyleShouting') },
    { key: 'very fast', label: i18n.t('createJob.ttsStyleVeryFast') },
    { key: 'slow', label: i18n.t('createJob.ttsStyleSlow') },
    { key: 'serious', label: i18n.t('createJob.ttsStyleSerious') },
    { key: 'sad', label: i18n.t('createJob.ttsStyleSad') },
    { key: 'poetic', label: i18n.t('createJob.ttsStylePoetic') },
    { key: 'horror', label: i18n.t('createJob.ttsStyleHorror') },
    { key: 'funny_female', label: i18n.t('createJob.ttsStyleFunnyFemale') },
  ];
}

export function getBgmModeOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return BGM_MODES.map((b) => ({ key: b.value, label: b.label }));
  }

  return [
    { key: 'freesound', label: i18n.t('createJob.bgmFreesound') },
    { key: 'tone', label: i18n.t('createJob.bgmAutoTone') },
    { key: 'none', label: i18n.t('createJob.bgmNone') },
    { key: 'random', label: i18n.t('createJob.bgmRandom') },
    { key: 'specific', label: i18n.t('createJob.bgmSpecific') },
  ];
}

export function getAspectRatioOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: '9:16', label: '9:16 (TikTok, Shorts, Reels - Vertical)' },
      { key: '16:9', label: '16:9 (YouTube Standard, TV - Horizontal)' },
      { key: '1:1', label: '1:1 (Instagram Feed, Post - Cuadrado)' },
    ];
  }

  return [
    { key: '9:16', label: i18n.t('createJob.formatVertical') },
    { key: '16:9', label: i18n.t('createJob.formatHorizontal') },
    { key: '1:1', label: i18n.t('createJob.formatSquare') },
  ];
}

export function getVideoLanguageOptions(i18n: I18nService): SelectOption[] {
  return [
    { key: VideoLanguage.SPANISH, label: i18n.t('createJob.langEs') },
    { key: VideoLanguage.ENGLISH, label: i18n.t('createJob.langEn') },
    { key: VideoLanguage.PORTUGUESE, label: i18n.t('createJob.langPt') },
    { key: VideoLanguage.FRENCH, label: i18n.t('createJob.langFr') },
    { key: VideoLanguage.ITALIAN, label: i18n.t('createJob.langIt') },
    { key: VideoLanguage.GERMAN, label: i18n.t('createJob.langDe') },
  ];
}

export function getAppLanguageOptions(i18n?: I18nService): SelectOption<AppLanguage>[] {
  if (!i18n) {
    return [
      { key: AppLanguage.SPANISH, label: 'Español' },
      { key: AppLanguage.ENGLISH, label: 'English' },
      { key: AppLanguage.PORTUGUESE, label: 'Português' },
    ];
  }

  return [
    { key: AppLanguage.SPANISH, label: i18n.t('settings.preferences.langEs') },
    { key: AppLanguage.ENGLISH, label: i18n.t('settings.preferences.langEn') },
    { key: AppLanguage.PORTUGUESE, label: i18n.t('settings.preferences.langPt') },
  ];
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
