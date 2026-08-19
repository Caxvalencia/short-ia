import {
  ElevenLabsModels,
  GeminiModels,
  GeminiTtsModels,
  OpenAIModels,
  OpenAITtsModels,
  OpenRouterModels,
  Provider,
  VideoLanguage,
} from '@short-ia/shared';
import { BGM_MODES, FREESOUND_PRESETS } from '../../models/bgm-constants';
import {
  SUBTITLE_FONTS,
  SUBTITLE_POSITIONS,
  SUBTITLE_SIZES,
} from '../../models/subtitle-constants';
import { TTS_STYLES, TTS_VOICES } from '../../models/tts-constants';
import { I18nService } from '../../services/i18n.service';

export interface SelectOption<T = string> {
  key: T;
  label: string;
}

export const PRESET_OPENROUTER_MODELS: string[] = [
  '',
  'google/gemini-2.5-flash-lite',
  'deepseek/deepseek-v4-flash',
  'google/gemini-2.5-pro',
  'deepseek/deepseek-r1',
  'meta-llama/llama-3.3-70b-instruct',
  'openai/gpt-4o-mini',
  'openai/gpt-4o',
];

export const CREATE_JOB_DEFAULTS = {
  llmProvider: '',
  geminiModel: GeminiModels.FLASH_2_5,
  openaiModel: OpenAIModels.GPT_4O_MINI,
  openrouterModel: '',
  tone: 'entretenido',
  language: VideoLanguage.ENGLISH,
  ttsProvider: '',
  geminiTtsModel: GeminiTtsModels.FLASH_TTS_2_5,
  elevenlabsModel: ElevenLabsModels.MULTILINGUAL_V2,
  openaiTtsModel: OpenAITtsModels.TTS_1,
  geminiVoice: 'Sadaltager',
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
    { key: Provider.GEMINI, label: 'Gemini' },
    { key: Provider.OPENAI, label: 'OpenAI' },
    { key: Provider.OPENROUTER, label: 'OpenRouter' },
  ];
}

export function getGeminiModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: GeminiModels.FLASH_2_5, label: '⚡ Gemini 2.5 Flash (Rápido y recomendado)' },
      { key: GeminiModels.FLASH_LITE_2_5, label: '🚀 Gemini 2.5 Flash Lite (Ultra económico)' },
      { key: GeminiModels.PRO_2_5, label: '🧠 Gemini 2.5 Pro (Alta complejidad)' },
    ];
  }

  return [
    {
      key: GeminiModels.FLASH_2_5,
      label: `⚡ Gemini 2.5 Flash (${i18n.t('createJob.geminiFlashDesc')})`,
    },
    {
      key: GeminiModels.FLASH_LITE_2_5,
      label: `🚀 Gemini 2.5 Flash Lite (${i18n.t('createJob.geminiFlashLiteDesc')})`,
    },
    {
      key: GeminiModels.PRO_2_5,
      label: `🧠 Gemini 2.5 Pro (${i18n.t('createJob.geminiProDesc')})`,
    },
  ];
}

export function getOpenAIModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      {
        key: OpenAIModels.GPT_4O_MINI,
        label: 'GPT-4o Mini (Económico y alta calidad - Recomendado)',
      },
      { key: OpenAIModels.GPT_4O, label: 'GPT-4o (Modelo insignia completo)' },
      { key: OpenAIModels.O3_MINI, label: 'o3-mini (Razonamiento rápido)' },
    ];
  }

  return [
    {
      key: OpenAIModels.GPT_4O_MINI,
      label: `GPT-4o Mini (${i18n.t('createJob.openaiGpt4oMiniDesc')})`,
    },
    {
      key: OpenAIModels.GPT_4O,
      label: `GPT-4o (${i18n.t('createJob.openaiGpt4oDesc')})`,
    },
    {
      key: OpenAIModels.O3_MINI,
      label: `o3-mini (${i18n.t('createJob.openaiO3MiniDesc')})`,
    },
  ];
}

export function getOpenRouterPresetOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: '', label: 'Por defecto (Configuración)' },
      { key: OpenRouterModels.GEMINI_FLASH_LITE, label: 'Gemini 2.5 Flash Lite' },
      { key: OpenRouterModels.DEEPSEEK_V3, label: 'DeepSeek V3' },
      { key: OpenRouterModels.DEEPSEEK_R1, label: 'DeepSeek R1' },
      { key: OpenRouterModels.LLAMA_3_3_70B, label: 'Llama 3.3 70B' },
      { key: OpenRouterModels.GPT_4O_MINI, label: '🤖 GPT-4o Mini' },
      { key: OpenRouterModels.GPT_4O, label: '🌟 GPT-4o' },
      { key: OpenRouterModels.CUSTOM, label: '✏️ Otro personalizado...' },
    ];
  }

  return [
    { key: '', label: i18n.t('createJob.openrouterDefault') },
    {
      key: OpenRouterModels.GEMINI_FLASH_LITE,
      label: `Gemini 2.5 Flash Lite (${i18n.t('createJob.openrouterFlashLiteDesc')})`,
    },
    {
      key: OpenRouterModels.DEEPSEEK_V3,
      label: `DeepSeek V3 (${i18n.t('createJob.openrouterDeepseekV3Desc')})`,
    },
    {
      key: OpenRouterModels.DEEPSEEK_R1,
      label: `DeepSeek R1 (${i18n.t('createJob.openrouterDeepseekR1Desc')})`,
    },
    {
      key: OpenRouterModels.LLAMA_3_3_70B,
      label: `Llama 3.3 70B (${i18n.t('createJob.openrouterLlamaDesc')})`,
    },
    { key: OpenRouterModels.GPT_4O_MINI, label: '🤖 GPT-4o Mini' },
    { key: OpenRouterModels.GPT_4O, label: '🌟 GPT-4o' },
    { key: OpenRouterModels.CUSTOM, label: i18n.t('createJob.openrouterCustomOption') },
  ];
}

export function getTtsProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: i18n ? i18n.t('createJob.autoConfigEnv') : 'Auto (config .env)' },
    { key: Provider.GEMINI, label: 'Gemini TTS' },
    { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
    { key: Provider.OPENAI, label: 'OpenAI TTS' },
  ];
}

export function getGeminiTtsModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: GeminiTtsModels.FLASH_TTS_2_5, label: 'Gemini 2.5 Flash TTS' },
      { key: GeminiTtsModels.PRO_TTS_2_5, label: 'Gemini 2.5 Pro TTS' },
      { key: GeminiTtsModels.FLASH_TTS_3_1_PREVIEW, label: 'Gemini 3.1 Flash TTS Preview' },
    ];
  }

  return [
    { key: GeminiTtsModels.FLASH_TTS_2_5, label: i18n.t('createJob.geminiTtsFlash') },
    { key: GeminiTtsModels.PRO_TTS_2_5, label: i18n.t('createJob.geminiTtsPro') },
    { key: GeminiTtsModels.FLASH_TTS_3_1_PREVIEW, label: i18n.t('createJob.geminiTtsPreview') },
  ];
}

export function getElevenLabsModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: ElevenLabsModels.MULTILINGUAL_V2, label: 'Multilingual V2' },
      { key: ElevenLabsModels.FLASH_V2_5, label: 'Eleven Flash V2.5' },
      { key: ElevenLabsModels.TURBO_V2_5, label: 'Eleven Turbo V2.5' },
    ];
  }

  return [
    { key: ElevenLabsModels.MULTILINGUAL_V2, label: i18n.t('createJob.elevenMultilingual') },
    { key: ElevenLabsModels.FLASH_V2_5, label: i18n.t('createJob.elevenFlash') },
    { key: ElevenLabsModels.TURBO_V2_5, label: i18n.t('createJob.elevenTurbo') },
  ];
}

export function getOpenAiTtsModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: OpenAITtsModels.TTS_1, label: 'TTS-1' },
      { key: OpenAITtsModels.TTS_1_HD, label: 'TTS-1-HD' },
    ];
  }

  return [
    { key: OpenAITtsModels.TTS_1, label: i18n.t('createJob.openaiTtsStandard') },
    { key: OpenAITtsModels.TTS_1_HD, label: i18n.t('createJob.openaiTtsHd') },
  ];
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
    { key: 'bottom', label: i18n.t('createJob.subPosBottom') },
    { key: 'center', label: i18n.t('createJob.subPosCenter') },
    { key: 'top', label: i18n.t('createJob.subPosTop') },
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

export function getImageProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: i18n ? i18n.t('createJob.autoConfigEnv') : 'Auto (config .env)' },
    {
      key: Provider.HYBRID,
      label: i18n ? i18n.t('createJob.brollHybridOption') : 'Híbrido (Stock video, fallback IA)',
    },
    { key: Provider.GOOGLE_FLOW_ALT, label: 'Google Flow Bridge' },
    {
      key: Provider.GEMINI,
      label: i18n ? i18n.t('createJob.brollGeminiOption') : 'Gemini IA (Imágenes)',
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
      label: i18n ? i18n.t('createJob.brollCoverrOption') : 'Coverr Video HD',
    },
    {
      key: Provider.LOCAL,
      label: i18n ? i18n.t('createJob.brollLocalOption') : 'Local manual + fallback stock',
    },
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

export {
  BGM_MODES,
  FREESOUND_PRESETS,
  SUBTITLE_FONTS,
  SUBTITLE_POSITIONS,
  SUBTITLE_SIZES,
  TTS_STYLES,
  TTS_VOICES,
};
