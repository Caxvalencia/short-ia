/**
 * Constantes y Enums de Proveedores de IA y Medios (Providers)
 */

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
  FREESOUND = 'freesound',
  JAMENDO = 'jamendo',
  GOOGLE_FLOW = 'google-flow',
  HYBRID = 'hybrid',
  NASA = 'nasa',
  COVERR = 'coverr',
  LOCAL = 'local',
  GEMINI_WEB = 'gemini-web',
  CHATGPT_WEB = 'chatgpt-web',
}

export enum LLMProviderOption {
  OPENAI = Provider.OPENAI,
  GEMINI = Provider.GEMINI,
  OPENROUTER = Provider.OPENROUTER,
  GEMINI_WEB = Provider.GEMINI_WEB,
  CHATGPT_WEB = Provider.CHATGPT_WEB,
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
