import {
  AppLanguage,
  ElevenLabsModel,
  ElevenLabsVoice,
  GeminiImageModel,
  GeminiTextModel,
  GeminiTtsModel,
  OpenAIImageModel,
  OpenAITextModel,
  OpenAITtsModel,
  OpenAITtsVoice,
  OpenRouterTextModel,
  Provider,
  VideoLanguage,
} from '@short-ia/shared';

import { BGM_MODES, FREESOUND_PRESETS } from '../models/bgm-constants';
import { SUBTITLE_FONTS, SUBTITLE_POSITIONS, SUBTITLE_SIZES } from '../models/subtitle-constants';
import { TTS_STYLES, TTS_VOICES } from '../models/tts-constants';
import { I18nService } from '../services/i18n.service';

export interface SelectOption<T = string> {
  key: T;
  label: string;
}

export const PRESET_OPENROUTER_MODELS: string[] = [
  '',
  OpenRouterTextModel.GEMINI_FLASH_LITE,
  OpenRouterTextModel.GEMINI_FLASH_2_5,
  OpenRouterTextModel.GEMINI_PRO_2_5,
  OpenRouterTextModel.GEMINI_FLASH_3_7,
  OpenRouterTextModel.DEEPSEEK_V4_FLASH,
  OpenRouterTextModel.DEEPSEEK_V3,
  OpenRouterTextModel.DEEPSEEK_R1,
  OpenRouterTextModel.CLAUDE_3_7_SONNET,
  OpenRouterTextModel.CLAUDE_3_5_SONNET,
  OpenRouterTextModel.LLAMA_3_3_70B,
  OpenRouterTextModel.QWEN_2_5_72B,
  OpenRouterTextModel.GPT_4O_MINI,
  OpenRouterTextModel.GPT_4O,
  OpenRouterTextModel.O3_MINI,
];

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
  if (!i18n) {
    return [
      { key: GeminiTextModel.FLASH_2_5, label: 'Gemini 2.5 Flash (Recomendado / Rápido)' },
      { key: GeminiTextModel.PRO_2_5, label: 'Gemini 2.5 Pro (Alta Calidad)' },
      { key: GeminiTextModel.FLASH_LITE_2_5, label: 'Gemini 2.5 Flash Lite (Económico)' },
      { key: GeminiTextModel.FLASH_3_7, label: 'Gemini 3.7 Flash (Razonamiento Híbrido)' },
      { key: GeminiTextModel.FLASH_3_6, label: 'Gemini 3.6 Flash' },
      { key: GeminiTextModel.FLASH_3_5, label: 'Gemini 3.5 Flash' },
      { key: GeminiTextModel.FLASH_LITE_3_5, label: 'Gemini 3.5 Flash Lite' },
      { key: GeminiTextModel.PRO_3_1_PREVIEW, label: 'Gemini 3.1 Pro Preview' },
    ];
  }

  return [
    {
      key: GeminiTextModel.FLASH_2_5,
      label: `Gemini 2.5 Flash (${i18n.t('createJob.geminiFlashDesc') || 'Recomendado / Rápido'})`,
    },
    {
      key: GeminiTextModel.PRO_2_5,
      label: `Gemini 2.5 Pro (${i18n.t('createJob.geminiProDesc') || 'Alta Calidad'})`,
    },
    {
      key: GeminiTextModel.FLASH_LITE_2_5,
      label: `Gemini 2.5 Flash Lite (${i18n.t('createJob.geminiFlashLiteDesc') || 'Económico'})`,
    },
    {
      key: GeminiTextModel.FLASH_3_7,
      label: 'Gemini 3.7 Flash (Razonamiento Híbrido)',
    },
    {
      key: GeminiTextModel.FLASH_3_6,
      label: `Gemini 3.6 Flash (${i18n.t('createJob.geminiFlash36Desc') || 'Flash 3.6'})`,
    },
    {
      key: GeminiTextModel.FLASH_3_5,
      label: `Gemini 3.5 Flash (${i18n.t('createJob.geminiFlash35Desc') || 'Flash 3.5'})`,
    },
    {
      key: GeminiTextModel.FLASH_LITE_3_5,
      label: `Gemini 3.5 Flash Lite (${i18n.t('createJob.geminiFlashLite35Desc') || 'Flash Lite 3.5'})`,
    },
    {
      key: GeminiTextModel.PRO_3_1_PREVIEW,
      label: `Gemini 3.1 Pro Preview (${i18n.t('createJob.geminiPro31Desc') || 'Pro Preview'})`,
    },
  ];
}

export function getOpenAIModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      {
        key: OpenAITextModel.GPT_4O_MINI,
        label: 'GPT-4o Mini (Recomendado / Rápido y económico)',
      },
      { key: OpenAITextModel.GPT_4O, label: 'GPT-4o (Máxima Inteligencia / Multimodal)' },
      { key: OpenAITextModel.O3_MINI, label: 'o3-mini (Razonamiento Lógico y STEM)' },
      { key: OpenAITextModel.CHATGPT_4O_LATEST, label: 'ChatGPT-4o Latest (Dinámico)' },
    ];
  }

  return [
    {
      key: OpenAITextModel.GPT_4O_MINI,
      label: `GPT-4o Mini (${i18n.t('createJob.openaiGpt4oMiniDesc') || 'Recomendado / Rápido'})`,
    },
    {
      key: OpenAITextModel.GPT_4O,
      label: `GPT-4o (${i18n.t('createJob.openaiGpt4oDesc') || 'Máxima Inteligencia'})`,
    },
    {
      key: OpenAITextModel.O3_MINI,
      label: `o3-mini (${i18n.t('createJob.openaiO3MiniDesc') || 'Razonamiento Lógico'})`,
    },
    {
      key: OpenAITextModel.CHATGPT_4O_LATEST,
      label: 'ChatGPT-4o Latest (Dinámico)',
    },
  ];
}

export function getOpenRouterPresetOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: '', label: 'Por defecto (Configuración)' },
      {
        key: OpenRouterTextModel.GEMINI_FLASH_LITE,
        label: 'Google Gemini 2.5 Flash Lite (Recomendado)',
      },
      { key: OpenRouterTextModel.GEMINI_FLASH_2_5, label: 'Google Gemini 2.5 Flash' },
      { key: OpenRouterTextModel.GEMINI_PRO_2_5, label: 'Google Gemini 2.5 Pro' },
      { key: OpenRouterTextModel.GEMINI_FLASH_3_7, label: 'Google Gemini 3.7 Flash' },
      { key: OpenRouterTextModel.DEEPSEEK_V4_FLASH, label: 'DeepSeek V4 Flash (Ultra Económico)' },
      { key: OpenRouterTextModel.DEEPSEEK_V3, label: 'DeepSeek Chat (V3)' },
      { key: OpenRouterTextModel.DEEPSEEK_R1, label: 'DeepSeek R1 (Razonamiento)' },
      { key: OpenRouterTextModel.CLAUDE_3_7_SONNET, label: 'Claude 3.7 Sonnet (Híbrido)' },
      { key: OpenRouterTextModel.CLAUDE_3_5_SONNET, label: 'Claude 3.5 Sonnet' },
      { key: OpenRouterTextModel.LLAMA_3_3_70B, label: 'Meta Llama 3.3 70B Instruct' },
      { key: OpenRouterTextModel.QWEN_2_5_72B, label: 'Qwen 2.5 72B Instruct' },
      { key: OpenRouterTextModel.GPT_4O_MINI, label: 'OpenAI GPT-4o Mini' },
      { key: OpenRouterTextModel.GPT_4O, label: 'OpenAI GPT-4o' },
      { key: OpenRouterTextModel.O3_MINI, label: 'OpenAI o3-mini' },
      { key: OpenRouterTextModel.CUSTOM, label: 'Otro modelo personalizado...' },
    ];
  }

  return [
    { key: '', label: i18n.t('createJob.openrouterDefault') },
    {
      key: OpenRouterTextModel.GEMINI_FLASH_LITE,
      label: `Google Gemini 2.5 Flash Lite (${i18n.t('createJob.openrouterFlashLiteDesc') || 'Recomendado'})`,
    },
    {
      key: OpenRouterTextModel.GEMINI_FLASH_2_5,
      label: 'Google Gemini 2.5 Flash',
    },
    {
      key: OpenRouterTextModel.GEMINI_PRO_2_5,
      label: 'Google Gemini 2.5 Pro',
    },
    {
      key: OpenRouterTextModel.GEMINI_FLASH_3_7,
      label: 'Google Gemini 3.7 Flash',
    },
    {
      key: OpenRouterTextModel.DEEPSEEK_V4_FLASH,
      label: `DeepSeek V4 Flash (${i18n.t('createJob.openrouterDeepseekV4Desc') || 'Ultra Económico'})`,
    },
    {
      key: OpenRouterTextModel.DEEPSEEK_V3,
      label: `DeepSeek Chat / V3 (${i18n.t('createJob.openrouterDeepseekV3Desc') || 'Económico'})`,
    },
    {
      key: OpenRouterTextModel.DEEPSEEK_R1,
      label: `DeepSeek R1 (${i18n.t('createJob.openrouterDeepseekR1Desc') || 'Razonamiento'})`,
    },
    {
      key: OpenRouterTextModel.CLAUDE_3_7_SONNET,
      label: 'Claude 3.7 Sonnet (Razonamiento Híbrido)',
    },
    {
      key: OpenRouterTextModel.CLAUDE_3_5_SONNET,
      label: 'Claude 3.5 Sonnet',
    },
    {
      key: OpenRouterTextModel.LLAMA_3_3_70B,
      label: `Meta Llama 3.3 70B Instruct (${i18n.t('createJob.openrouterLlamaDesc') || 'Llama'})`,
    },
    {
      key: OpenRouterTextModel.QWEN_2_5_72B,
      label: 'Qwen 2.5 72B Instruct',
    },
    { key: OpenRouterTextModel.GPT_4O_MINI, label: 'OpenAI GPT-4o Mini' },
    { key: OpenRouterTextModel.GPT_4O, label: 'OpenAI GPT-4o' },
    { key: OpenRouterTextModel.O3_MINI, label: 'OpenAI o3-mini' },
    {
      key: OpenRouterTextModel.CUSTOM,
      label: i18n.t('settings.providers.llmCustomModel') || 'Otro modelo personalizado...',
    },
  ];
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
  return [
    {
      key: GeminiTtsModel.FLASH_TTS_3_1_PREVIEW,
      label: i18n.t('createJob.geminiTtsPreview') || 'Gemini 3.1 Flash TTS Preview',
    },
    {
      key: GeminiTtsModel.FLASH_TTS_2_5,
      label: i18n.t('createJob.geminiTtsFlash') || 'Gemini 2.5 Flash TTS',
    },
    {
      key: GeminiTtsModel.PRO_TTS_2_5,
      label: i18n.t('createJob.geminiTtsPro') || 'Gemini 2.5 Pro TTS',
    },
  ];
}

export function getElevenLabsModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: ElevenLabsModel.FLASH_V2_5, label: 'Eleven Flash V2.5 (Rápido y económico)' },
      { key: ElevenLabsModel.V3, label: 'Eleven V3 (Flagship hiperrealista - 70+ idiomas)' },
      { key: ElevenLabsModel.MULTILINGUAL_V2, label: 'Multilingual V2 (Estándar)' },
      { key: ElevenLabsModel.TURBO_V2_5, label: 'Eleven Turbo V2.5 (Legacy)' },
    ];
  }

  return [
    {
      key: ElevenLabsModel.FLASH_V2_5,
      label: i18n.t('createJob.elevenFlash') || 'Eleven Flash V2.5 (Rápido y económico)',
    },
    {
      key: ElevenLabsModel.V3,
      label: i18n.t('createJob.elevenV3') || 'Eleven V3 (Flagship hiperrealista - 70+ idiomas)',
    },
    {
      key: ElevenLabsModel.MULTILINGUAL_V2,
      label: i18n.t('createJob.elevenMultilingual') || 'Multilingual V2 (Estándar)',
    },
    {
      key: ElevenLabsModel.TURBO_V2_5,
      label: i18n.t('createJob.elevenTurbo') || 'Eleven Turbo V2.5 (Legacy)',
    },
  ];
}

export function getElevenLabsVoiceOptions(): SelectOption[] {
  return [
    { key: ElevenLabsVoice.RACHEL, label: 'Rachel (Femenina Profesional)' },
    { key: ElevenLabsVoice.DOMI, label: 'Domi (Femenina Enérgica)' },
    { key: ElevenLabsVoice.BELLA, label: 'Bella (Femenina Suave)' },
    { key: ElevenLabsVoice.ANTONI, label: 'Antoni (Masculino Joven)' },
    { key: ElevenLabsVoice.ELLI, label: 'Elli (Femenina Narrativa)' },
    { key: ElevenLabsVoice.JOSH, label: 'Josh (Masculino Profundo)' },
    { key: ElevenLabsVoice.ARNOLD, label: 'Arnold (Masculino Resonante)' },
    { key: ElevenLabsVoice.ADAM, label: 'Adam (Masculino Estándar)' },
    { key: ElevenLabsVoice.SAM, label: 'Sam (Masculino Dinámico)' },
    { key: ElevenLabsVoice.BRIAN, label: 'Brian (Masculino Profundo y Natural)' },
    { key: ElevenLabsVoice.DANIEL, label: 'Daniel (Masculino Británico Elegante)' },
    { key: ElevenLabsVoice.LIAM, label: 'Liam (Masculino Joven y Energético)' },
    { key: ElevenLabsVoice.CHARLOTTE, label: 'Charlotte (Femenina Seductora y Clara)' },
    { key: ElevenLabsVoice.ALICE, label: 'Alice (Femenina Confiable y Educativa)' },
    { key: ElevenLabsVoice.MATILDA, label: 'Matilda (Femenina Cálida y Amigable)' },
    { key: ElevenLabsVoice.GEORGE, label: 'George (Masculino Cálido)' },
    { key: ElevenLabsVoice.CALLUM, label: 'Callum (Masculino Intenso)' },
    { key: ElevenLabsVoice.CHARLIE, label: 'Charlie (Masculino Australiano Casual)' },
    { key: ElevenLabsVoice.CHRIS, label: 'Chris (Masculino Casual)' },
    { key: ElevenLabsVoice.ERIC, label: 'Eric (Masculino Medio y Confiable)' },
    { key: ElevenLabsVoice.JESSICA, label: 'Jessica (Femenina Expresiva)' },
    { key: ElevenLabsVoice.LAURA, label: 'Laura (Femenina Jovial)' },
    { key: ElevenLabsVoice.LILY, label: 'Lily (Femenina Suave y Narrativa)' },
    { key: ElevenLabsVoice.RIVER, label: 'River (Neutra / Expresiva)' },
    { key: ElevenLabsVoice.WILL, label: 'Will (Masculino Optimista)' },
  ];
}

export function getOpenAiTtsModelOptions(i18n?: I18nService): SelectOption[] {
  if (!i18n) {
    return [
      { key: OpenAITtsModel.TTS_1, label: 'TTS-1 (Estándar - Rápido y económico)' },
      { key: OpenAITtsModel.TTS_1_HD, label: 'TTS-1-HD (Alta fidelidad)' },
      { key: OpenAITtsModel.GPT_4O_MINI_TTS, label: 'GPT-4o Mini TTS (Expresivo y dinámico)' },
    ];
  }

  return [
    {
      key: OpenAITtsModel.TTS_1,
      label: i18n.t('createJob.openaiTtsStandard') || 'TTS-1 (Estándar - Rápido y económico)',
    },
    {
      key: OpenAITtsModel.TTS_1_HD,
      label: i18n.t('createJob.openaiTtsHd') || 'TTS-1-HD (Alta fidelidad)',
    },
    {
      key: OpenAITtsModel.GPT_4O_MINI_TTS,
      label: i18n.t('createJob.openaiTtsGpt4oMini') || 'GPT-4o Mini TTS (Expresivo y dinámico)',
    },
  ];
}

export function getOpenAiTtsVoiceOptions(): SelectOption[] {
  return [
    { key: OpenAITtsVoice.ALLOY, label: 'Alloy (Neutra / Equilibrada)' },
    { key: OpenAITtsVoice.ECHO, label: 'Echo (Masculina Cálida)' },
    { key: OpenAITtsVoice.FABLE, label: 'Fable (Narrativa Versátil)' },
    { key: OpenAITtsVoice.ONYX, label: 'Onyx (Masculina Profunda)' },
    { key: OpenAITtsVoice.NOVA, label: 'Nova (Femenina Enérgica)' },
    { key: OpenAITtsVoice.SHIMMER, label: 'Shimmer (Femenina Expresiva)' },
    { key: OpenAITtsVoice.ASH, label: 'Ash (Clara y Precisa)' },
    { key: OpenAITtsVoice.BALLAD, label: 'Ballad (Melódica y Fluida)' },
    { key: OpenAITtsVoice.CORAL, label: 'Coral (Cálida y Amigable)' },
    { key: OpenAITtsVoice.SAGE, label: 'Sage (Calmada y Reflexiva)' },
    { key: OpenAITtsVoice.VERSE, label: 'Verse (Versátil y Expresiva)' },
    { key: OpenAITtsVoice.MARIN, label: 'Marin (Fresca y Natural)' },
    { key: OpenAITtsVoice.CEDAR, label: 'Cedar (Suave y Envolvente)' },
  ];
}

export function getOpenAiImageModelOptions(): SelectOption[] {
  return [
    { key: OpenAIImageModel.DALL_E_3, label: 'DALL-E 3 (Alta Definición HD)' },
    { key: OpenAIImageModel.DALL_E_2, label: 'DALL-E 2 (Estándar)' },
  ];
}

export function getGeminiVoiceOptions(): SelectOption[] {
  return TTS_VOICES.map((v) => ({ key: v.value, label: v.label }));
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
  return [
    { key: GeminiImageModel.FLASH_IMAGE_3_1, label: 'Gemini 3.1 Flash Image (Recomendado)' },
    { key: GeminiImageModel.PRO_IMAGE_3, label: 'Gemini 3 Pro Image (Alta Definición)' },
    {
      key: GeminiImageModel.FLASH_LITE_IMAGE_3_1,
      label: 'Gemini 3.1 Flash Lite Image (Baja Latencia)',
    },
    { key: GeminiImageModel.IMAGEN_3_FAST, label: 'Google Imagen 3.0 Fast (Rápido)' },
    { key: GeminiImageModel.FLASH_IMAGE_2_5, label: 'Gemini 2.5 Flash Image' },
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
    { key: 'top', label: i18n.t('createJob.subPosTop') },
    { key: 'bottom', label: i18n.t('createJob.subPosBottom') },
    { key: 'center', label: i18n.t('createJob.subPosCenter') },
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
