import {
  ElevenLabsModels,
  GeminiModels,
  GeminiTtsModels,
  OpenAIModels,
  OpenAITtsModels,
  Provider,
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
  language: 'español',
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

export function getLlmProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: 'Auto (config global)' },
    { key: Provider.GEMINI, label: 'Gemini' },
    { key: Provider.OPENAI, label: 'OpenAI' },
    { key: Provider.OPENROUTER, label: 'OpenRouter' },
  ];
}

export function getGeminiModelOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: GeminiModels.FLASH_2_5, label: 'Gemini 2.5 Flash (Rápido y recomendado)' },
    { key: GeminiModels.FLASH_LITE_2_5, label: 'Gemini 2.5 Flash Lite (Ultra económico)' },
    { key: GeminiModels.PRO_2_5, label: 'Gemini 2.5 Pro (Alta complejidad)' },
  ];
}

export function getOpenAIModelOptions(i18n?: I18nService): SelectOption[] {
  return [
    {
      key: OpenAIModels.GPT_4O_MINI,
      label: 'GPT-4o Mini (Económico y alta calidad - Recomendado)',
    },
    { key: OpenAIModels.GPT_4O, label: 'GPT-4o (Modelo insignia completo)' },
    { key: OpenAIModels.O3_MINI, label: 'o3-mini (Razonamiento rápido)' },
  ];
}

export function getTtsProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: 'Auto (config .env)' },
    { key: Provider.GEMINI, label: 'Gemini TTS' },
    { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
    { key: Provider.OPENAI, label: 'OpenAI TTS' },
  ];
}

export function getGeminiTtsModelOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: GeminiTtsModels.FLASH_TTS_2_5, label: 'Gemini 2.5 Flash TTS (Rápido y fluido)' },
    { key: GeminiTtsModels.PRO_TTS_2_5, label: 'Gemini 2.5 Pro TTS (Alta calidad)' },
    { key: GeminiTtsModels.FLASH_TTS_3_1_PREVIEW, label: 'Gemini 3.1 Flash TTS Preview' },
  ];
}

export function getElevenLabsModelOptions(i18n?: I18nService): SelectOption[] {
  return [
    {
      key: ElevenLabsModels.MULTILINGUAL_V2,
      label: 'Multilingual V2 (Recomendado para Español)',
    },
    { key: ElevenLabsModels.FLASH_V2_5, label: 'Eleven Flash V2.5 (Ultra rápido y bajo costo)' },
    { key: ElevenLabsModels.TURBO_V2_5, label: 'Eleven Turbo V2.5 (Baja latencia)' },
  ];
}

export function getImageProviderOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '', label: 'Auto (config .env)' },
    { key: Provider.HYBRID, label: 'Híbrido (Stock video, fallback IA)' },
    { key: Provider.GOOGLE_FLOW_ALT, label: 'Google Flow Bridge' },
    { key: Provider.GEMINI, label: 'Gemini IA (Imágenes)' },
    { key: Provider.PEXELS, label: 'Pexels Stock' },
    { key: Provider.PIXABAY, label: 'Pixabay Stock' },
    { key: Provider.UNSPLASH, label: 'Unsplash Stock (Fotos HD)' },
    { key: Provider.NASA, label: 'NASA Library (Ciencia/Espacio)' },
    { key: Provider.COVERR, label: 'Coverr Video HD' },
    { key: Provider.LOCAL, label: 'Local manual + fallback stock' },
  ];
}

export function getAspectRatioOptions(i18n?: I18nService): SelectOption[] {
  return [
    { key: '9:16', label: '9:16 (TikTok, Shorts, Reels - Vertical)' },
    { key: '16:9', label: '16:9 (YouTube Standard, TV - Horizontal)' },
    { key: '1:1', label: '1:1 (Instagram Feed, Post - Cuadrado)' },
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
