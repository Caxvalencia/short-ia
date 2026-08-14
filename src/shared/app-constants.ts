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

export enum VideoLanguage {
  SPANISH = 'es',
  ENGLISH = 'en',
  PORTUGUESE = 'pt',
  ITALIAN = 'it',
  FRENCH = 'fr',
  GERMAN = 'de',
}

export const LANGUAGE_NAME_MAP: Record<string, string> = {
  [VideoLanguage.SPANISH]: 'español',
  [VideoLanguage.ENGLISH]: 'inglés',
  [VideoLanguage.PORTUGUESE]: 'portugués',
  [VideoLanguage.FRENCH]: 'francés',
  [VideoLanguage.ITALIAN]: 'italiano',
  [VideoLanguage.GERMAN]: 'alemán',
};

export function resolveLanguageName(codeOrName?: string): string {
  if (!codeOrName) {
    return LANGUAGE_NAME_MAP[VideoLanguage.ENGLISH];
  }

  const lower = codeOrName.toLowerCase();

  return LANGUAGE_NAME_MAP[lower] || codeOrName;
}

export const SUPPORTED_THEMES: AppTheme[] = [AppTheme.DARK, AppTheme.LIGHT, AppTheme.SYSTEM];

export enum LLMProviderOption {
  OPENAI = 'openai',
  GEMINI = 'gemini',
  OPENROUTER = 'openrouter',
}

export enum TTSProviderOption {
  ELEVENLABS = 'elevenlabs',
  GEMINI = 'gemini',
  OPENAI = 'openai',
  GEMINI_2_5_FLASH = 'gemini-2.5-flash-tts',
  GEMINI_2_5_PRO = 'gemini-2.5-pro-tts',
  GEMINI_3_1_FLASH_PREVIEW = 'gemini-3.1-flash-tts-preview',
}

export enum ImageProviderOption {
  GEMINI = 'gemini',
  PEXELS = 'pexels',
  PIXABAY = 'pixabay',
  LOCAL = 'local',
  HYBRID = 'hybrid',
  GOOGLE_FLOW = 'google-flow',
  UNSPLASH = 'unsplash',
  NASA = 'nasa',
  COVERR = 'coverr',
}

export const DEFAULT_LLM_PROVIDER: LLMProviderOption = LLMProviderOption.GEMINI;
export const DEFAULT_TTS_PROVIDER: TTSProviderOption = TTSProviderOption.GEMINI;
export const DEFAULT_IMAGE_PROVIDER: ImageProviderOption = ImageProviderOption.PEXELS;

export enum OpenAIImageModels {
  DALL_E_3 = 'dall-e-3',
  DALL_E_2 = 'dall-e-2',
}

export enum OpenAITtsVoices {
  ALLOY = 'alloy',
  ECHO = 'echo',
  FABLE = 'fable',
  ONYX = 'onyx',
  NOVA = 'nova',
  SHIMMER = 'shimmer',
}

export enum ElevenLabsDefaultVoices {
  RACHEL = '21m00Tcm4TlvDq8ikWAM',
  DOMI = 'AZnzlk1XvdvUeBnXmlld',
  BELLA = 'EXAVITQu4vr4xnSDxMaL',
  ANTONI = 'ErXwobaYiN019PkySvjV',
  ELLI = 'MF3mGyEYCl7XYWbV9V6O',
  JOSH = 'TxGEqnScnAW6rJJIhmI5',
  ARNOLD = 'VR6AewLTigWG4xVJgXi7',
  ADAM = 'pNInz6obpgDQGcFmaJgB',
  SAM = 'yoZ06a61x3lmErQVoT5t',
}

export const DEFAULT_OPENAI_MODEL = OpenAIModels.GPT_4O_MINI;
export const DEFAULT_OPENAI_TTS_MODEL = OpenAITtsModels.TTS_1;
export const DEFAULT_OPENAI_TTS_VOICE = OpenAITtsVoices.ALLOY;
export const DEFAULT_OPENAI_IMAGE_MODEL = OpenAIImageModels.DALL_E_3;

export const DEFAULT_ELEVENLABS_MODEL_ID = ElevenLabsModels.MULTILINGUAL_V2;
export const DEFAULT_ELEVENLABS_VOICE_ID = ElevenLabsDefaultVoices.RACHEL;

export const DEFAULT_GEMINI_TEXT_MODEL = GeminiModels.FLASH_2_5;
export const DEFAULT_GEMINI_TTS_MODEL = GeminiTtsModels.FLASH_TTS_2_5;
export const DEFAULT_GEMINI_IMAGE_MODEL = GeminiImageModels.FLASH_IMAGE_3_1;
export const DEFAULT_GEMINI_TTS_VOICE = 'Puck';
export const DEFAULT_OPEN_ROUTER_MODEL = OpenRouterModels.GEMINI_FLASH_LITE;
