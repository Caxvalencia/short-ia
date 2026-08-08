/**
 * Constantes y Enums compartidos globalmente entre Backend y Frontend (Short-IA Studio)
 */

export enum AppTheme {
  DARK = 'dark',
  LIGHT = 'light',
  SYSTEM = 'system',
}

export enum AppLanguage {
  SPANISH = 'es',
  ENGLISH = 'en',
  PORTUGUESE = 'pt',
}

export enum KeyStatus {
  CONNECTED = 'connected',
  ERROR = 'error',
  UNTESTED = 'untested',
  NONE = 'none',
}

export type KeyConnectionStatus = `${KeyStatus}`;

export enum Provider {
  GEMINI = 'gemini',
  OPENAI = 'openai',
  OPENROUTER = 'openrouter',
  ELEVENLABS = 'elevenlabs',
  PEXELS = 'pexels',
  PIXABAY = 'pixabay',
  UNSPLASH = 'unsplash',
  GOOGLE_FLOW = 'googleflow',
  GOOGLE_FLOW_ALT = 'google-flow',
  HYBRID = 'hybrid',
  NASA = 'nasa',
  COVERR = 'coverr',
  LOCAL = 'local',
}

export enum GeminiModels {
  FLASH_2_5 = 'gemini-2.5-flash',
  FLASH_LITE_2_5 = 'gemini-2.5-flash-lite',
  PRO_2_5 = 'gemini-2.5-pro',
}

export enum OpenAIModels {
  GPT_4O_MINI = 'gpt-4o-mini',
  GPT_4O = 'gpt-4o',
  O3_MINI = 'o3-mini',
}

export enum OpenRouterModels {
  GEMINI_FLASH_LITE = 'google/gemini-2.5-flash-lite',
  DEEPSEEK_V3 = 'deepseek/deepseek-v3',
  DEEPSEEK_R1 = 'deepseek/deepseek-r1',
  LLAMA_3_3_70B = 'meta-llama/llama-3.3-70b-instruct',
  GPT_4O_MINI = 'openai/gpt-4o-mini',
  GPT_4O = 'openai/gpt-4o',
  CUSTOM = 'custom',
}

export enum GeminiTtsModels {
  FLASH_TTS_2_5 = 'gemini-2.5-flash-tts',
  PRO_TTS_2_5 = 'gemini-2.5-pro-tts',
  FLASH_TTS_3_1_PREVIEW = 'gemini-3.1-flash-tts-preview',
}

export enum GeminiImageModels {
  FLASH_IMAGE_3_1 = 'gemini-3.1-flash-image',
  IMAGEN_3_GENERATE_002 = 'imagen-3.0-generate-002',
  IMAGEN_3_FAST = 'imagen-3.0-fast-generate-001',
}

export enum ElevenLabsModels {
  MULTILINGUAL_V2 = 'eleven_multilingual_v2',
  FLASH_V2_5 = 'eleven_flash_v2_5',
  TURBO_V2_5 = 'eleven_turbo_v2_5',
}

export enum OpenAITtsModels {
  TTS_1 = 'tts-1',
  TTS_1_HD = 'tts-1-hd',
}

export const SUPPORTED_LANGUAGES: AppLanguage[] = [
  AppLanguage.SPANISH,
  AppLanguage.ENGLISH,
  AppLanguage.PORTUGUESE,
];

export const SUPPORTED_THEMES: AppTheme[] = [AppTheme.DARK, AppTheme.LIGHT, AppTheme.SYSTEM];
