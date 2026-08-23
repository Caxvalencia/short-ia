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

export enum GeminiTextModel {
  FLASH_3_6 = 'gemini-3.6-flash',
  FLASH_3_5 = 'gemini-3.5-flash',
  FLASH_LITE_3_5 = 'gemini-3.5-flash-lite',
  PRO_3_1_PREVIEW = 'gemini-3.1-pro-preview',
  FLASH_2_5 = 'gemini-2.5-flash',
  FLASH_LITE_2_5 = 'gemini-2.5-flash-lite',
  PRO_2_5 = 'gemini-2.5-pro',
}

export enum OpenAITextModel {
  GPT_4O_MINI = 'gpt-4o-mini',
  GPT_4O = 'gpt-4o',
  O3_MINI = 'o3-mini',
}

export enum OpenRouterTextModel {
  GEMINI_FLASH_3_5 = 'google/gemini-3.5-flash',
  GEMINI_FLASH_LITE = 'google/gemini-2.5-flash-lite',
  DEEPSEEK_V3 = 'deepseek/deepseek-v3',
  DEEPSEEK_R1 = 'deepseek/deepseek-r1',
  LLAMA_3_3_70B = 'meta-llama/llama-3.3-70b-instruct',
  GPT_4O_MINI = 'openai/gpt-4o-mini',
  GPT_4O = 'openai/gpt-4o',
  CUSTOM = 'custom',
}

export enum GeminiTtsModel {
  FLASH_TTS_3_1_PREVIEW = 'gemini-3.1-flash-tts-preview',
  FLASH_TTS_2_5 = 'gemini-2.5-flash-preview-tts',
  PRO_TTS_2_5 = 'gemini-2.5-pro-preview-tts',
}

export enum GeminiImageModel {
  FLASH_IMAGE_3_1 = 'gemini-3.1-flash-image',
  PRO_IMAGE_3 = 'gemini-3-pro-image',
  FLASH_LITE_IMAGE_3_1 = 'gemini-3.1-flash-lite-image',
  IMAGEN_3_FAST = 'imagen-3.0-fast-generate-001',
  FLASH_IMAGE_2_5 = 'gemini-2.5-flash-image',
}

export enum ElevenLabsModel {
  V3 = 'eleven_v3',
  MULTILINGUAL_V2 = 'eleven_multilingual_v2',
  FLASH_V2_5 = 'eleven_flash_v2_5',
  TURBO_V2_5 = 'eleven_turbo_v2_5',
}

export enum OpenAITtsModel {
  TTS_1 = 'tts-1',
  TTS_1_HD = 'tts-1-hd',
  GPT_4O_MINI_TTS = 'gpt-4o-mini-tts',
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

export enum OpenAIImageModel {
  DALL_E_3 = 'dall-e-3',
  DALL_E_2 = 'dall-e-2',
}

export enum OpenAITtsVoice {
  ALLOY = 'alloy',
  ECHO = 'echo',
  FABLE = 'fable',
  ONYX = 'onyx',
  NOVA = 'nova',
  SHIMMER = 'shimmer',
  ASH = 'ash',
  BALLAD = 'ballad',
  CORAL = 'coral',
  SAGE = 'sage',
  VERSE = 'verse',
  MARIN = 'marin',
  CEDAR = 'cedar',
}

export enum ElevenLabsVoice {
  RACHEL = '21m00Tcm4TlvDq8ikWAM',
  DOMI = 'AZnzlk1XvdvUeBnXmlld',
  BELLA = 'EXAVITQu4vr4xnSDxMaL',
  ANTONI = 'ErXwobaYiN019PkySvjV',
  ELLI = 'MF3mGyEYCl7XYWbV9V6O',
  JOSH = 'TxGEqnScnAW6rJJIhmI5',
  ARNOLD = 'VR6AewLTigWG4xVJgXi7',
  ADAM = 'pNInz6obpgDQGcFmaJgB',
  SAM = 'yoZ06a61x3lmErQVoT5t',
  BRIAN = 'nPczCjzI2devNBz1zQrb',
  DANIEL = 'onwK4e9ZLuTAKqWW03F9',
  LIAM = 'TX3LPaxmHKxFdv7VOQHJ',
  CHARLOTTE = 'XB0fDUnXU5powFXDhCwa',
  ALICE = 'Xb7hH8MSUJpSbSDYk0k2',
  MATILDA = 'XrExE9yKIg1WjnnlVkGX',
  GEORGE = 'JBFqnCBsd6RMkjVDRZzb',
  CALLUM = 'N2lVS1w4EtoT3dr4eOWO',
  CHARLIE = 'IKne3meq5aSn9XLyUdCD',
  CHRIS = 'iP95p4xoKVk53GoZ742B',
  ERIC = 'cjVigY5qzO86Huf0OWal',
  JESSICA = 'cgSgspJ2msm6clMCkdW9',
  LAURA = 'FGY2WhTYpPnrIDTdsKH5',
  LILY = 'pFZP5JQG7iQjIQuC4Bku',
  RIVER = 'SAz9YHcvj6GT2YYXdXww',
  WILL = 'bIHbv24MWmeRgasZH58o',
}

export const DEFAULT_OPENAI_MODEL = OpenAITextModel.GPT_4O_MINI;
export const DEFAULT_OPENAI_TTS_MODEL = OpenAITtsModel.TTS_1;
export const DEFAULT_OPENAI_TTS_VOICE = OpenAITtsVoice.ALLOY;
export const DEFAULT_OPENAI_IMAGE_MODEL = OpenAIImageModel.DALL_E_3;

export const DEFAULT_ELEVENLABS_MODEL_ID = ElevenLabsModel.MULTILINGUAL_V2;
export const DEFAULT_ELEVENLABS_VOICE_ID = ElevenLabsVoice.RACHEL;

export const DEFAULT_GEMINI_TEXT_MODEL = GeminiTextModel.FLASH_2_5;
export const DEFAULT_GEMINI_TTS_MODEL = GeminiTtsModel.FLASH_TTS_2_5;
export const DEFAULT_GEMINI_IMAGE_MODEL = GeminiImageModel.FLASH_IMAGE_3_1;

export const DEFAULT_GEMINI_TTS_VOICE = 'Puck';
export const DEFAULT_OPEN_ROUTER_MODEL = OpenRouterTextModel.GEMINI_FLASH_LITE;

/**
 * Claves de Configuración Global del Sistema (System Settings & App Config)
 */
export enum ConfigKey {
  // API Keys / Credenciales
  OPENAI_API_KEY = 'OPENAI_API_KEY',
  GEMINI_API_KEY = 'GEMINI_API_KEY',
  OPEN_ROUTER_API_KEY = 'OPEN_ROUTER_API_KEY',
  ELEVENLABS_API_KEY = 'ELEVENLABS_API_KEY',
  PEXELS_API_KEY = 'PEXELS_API_KEY',
  PIXABAY_API_KEY = 'PIXABAY_API_KEY',
  UNSPLASH_API_KEY = 'UNSPLASH_API_KEY',
  FREESOUND_API_KEY = 'FREESOUND_API_KEY',

  // Proveedores Activos
  LLM_PROVIDER = 'LLM_PROVIDER',
  TTS_PROVIDER = 'TTS_PROVIDER',
  IMAGE_PROVIDER = 'IMAGE_PROVIDER',

  // Modelos
  OPENAI_MODEL = 'OPENAI_MODEL',
  OPENAI_TTS_MODEL = 'OPENAI_TTS_MODEL',
  OPENAI_TTS_VOICE = 'OPENAI_TTS_VOICE',
  OPENAI_IMAGE_MODEL = 'OPENAI_IMAGE_MODEL',

  GEMINI_TEXT_MODEL = 'GEMINI_TEXT_MODEL',
  GEMINI_TTS_MODEL = 'GEMINI_TTS_MODEL',
  GEMINI_IMAGE_MODEL = 'GEMINI_IMAGE_MODEL',
  GEMINI_TTS_VOICE = 'GEMINI_TTS_VOICE',

  ELEVENLABS_MODEL_ID = 'ELEVENLABS_MODEL_ID',
  ELEVENLABS_VOICE_ID = 'ELEVENLABS_VOICE_ID',

  OPEN_ROUTER_MODEL = 'OPEN_ROUTER_MODEL',

  // Servidor & Video

  PORT = 'PORT',
  VIDEO_WIDTH = 'VIDEO_WIDTH',
  VIDEO_HEIGHT = 'VIDEO_HEIGHT',
  VIDEO_FPS = 'VIDEO_FPS',
  DEFAULT_ASPECT_RATIO = 'DEFAULT_ASPECT_RATIO',
  DEFAULT_TARGET_DURATION_SECONDS = 'DEFAULT_TARGET_DURATION_SECONDS',
  DEFAULT_NUM_SCENES = 'DEFAULT_NUM_SCENES',
  DEFAULT_CLIP_DURATION_SECONDS = 'DEFAULT_CLIP_DURATION_SECONDS',
  BACKGROUND_MUSIC_VOLUME = 'BACKGROUND_MUSIC_VOLUME',
  DEFAULT_BGM_MODE = 'DEFAULT_BGM_MODE',

  // YouTube OAuth
  YOUTUBE_CLIENT_ID = 'YOUTUBE_CLIENT_ID',
  YOUTUBE_CLIENT_SECRET = 'YOUTUBE_CLIENT_SECRET',
  YOUTUBE_REDIRECT_URI = 'YOUTUBE_REDIRECT_URI',

  // Subtítulos y Voz por Defecto
  DEFAULT_SUBTITLE_FONT = 'DEFAULT_SUBTITLE_FONT',
  DEFAULT_SUBTITLE_SIZE = 'DEFAULT_SUBTITLE_SIZE',
  DEFAULT_SUBTITLE_POSITION = 'DEFAULT_SUBTITLE_POSITION',
  DEFAULT_SUBTITLE_PRIMARY_COLOR = 'DEFAULT_SUBTITLE_PRIMARY_COLOR',
  DEFAULT_SUBTITLE_ACTIVE_COLOR = 'DEFAULT_SUBTITLE_ACTIVE_COLOR',
  DEFAULT_SUBTITLE_WORDS_PER_BLOCK = 'DEFAULT_SUBTITLE_WORDS_PER_BLOCK',
  DEFAULT_SUBTITLE_UPPERCASE = 'DEFAULT_SUBTITLE_UPPERCASE',
  DEFAULT_VOICE_INSTRUCTIONS = 'DEFAULT_VOICE_INSTRUCTIONS',

  CLEANUP_ON_COMPLETE = 'CLEANUP_ON_COMPLETE',
  ONBOARDING_COMPLETED = 'ONBOARDING_COMPLETED',

  // Preferencias
  APP_LANGUAGE = 'APP_LANGUAGE',
  APP_THEME = 'APP_THEME',
  OUTPUT_DIR = 'OUTPUT_DIR',

  // Licencia Comercial
  GUMROAD_LICENSE_KEY = 'GUMROAD_LICENSE_KEY',
  GUMROAD_LICENSE_EMAIL = 'GUMROAD_LICENSE_EMAIL',
  APP_ACTIVATED = 'APP_ACTIVATED',
}

/**
 * Conjunto de claves con datos sensibles y secretos (API keys y credenciales)
 */
export const SECRET_CONFIG_KEYS = new Set<string>([
  ConfigKey.OPENAI_API_KEY,
  ConfigKey.GEMINI_API_KEY,
  ConfigKey.OPEN_ROUTER_API_KEY,
  ConfigKey.ELEVENLABS_API_KEY,
  ConfigKey.PEXELS_API_KEY,
  ConfigKey.PIXABAY_API_KEY,
  ConfigKey.UNSPLASH_API_KEY,
  ConfigKey.FREESOUND_API_KEY,
  ConfigKey.YOUTUBE_CLIENT_SECRET,
  ConfigKey.GUMROAD_LICENSE_KEY,
]);

/**
 * Claves excluidas de las copias de seguridad por seguridad y privacidad
 */
export const BACKUP_EXCLUDED_KEYS = new Set<string>([
  ConfigKey.GUMROAD_LICENSE_KEY,
  ConfigKey.GUMROAD_LICENSE_EMAIL,
  ConfigKey.APP_ACTIVATED,
]);
