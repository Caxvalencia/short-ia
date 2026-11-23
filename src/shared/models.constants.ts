/**
 * Constantes y Enums de Modelos de Inteligencia Artificial (LLM, TTS, Image)
 */

export enum GeminiTextModel {
  FLASH_3_7 = 'gemini-3.7-flash',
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
  CHATGPT_4O_LATEST = 'chatgpt-4o-latest',
}

export enum OpenRouterTextModel {
  GEMINI_FLASH_LITE = 'google/gemini-2.5-flash-lite',
  GEMINI_FLASH_2_5 = 'google/gemini-2.5-flash',
  GEMINI_PRO_2_5 = 'google/gemini-2.5-pro',
  GEMINI_FLASH_3_7 = 'google/gemini-3.7-flash',

  DEEPSEEK_V4_FLASH = 'deepseek/deepseek-v4-flash-0731',
  DEEPSEEK_V3 = 'deepseek/deepseek-chat',
  DEEPSEEK_R1 = 'deepseek/deepseek-r1',

  CLAUDE_3_7_SONNET = 'anthropic/claude-3.7-sonnet',
  CLAUDE_3_5_SONNET = 'anthropic/claude-3.5-sonnet',
  LLAMA_3_3_70B = 'meta-llama/llama-3.3-70b-instruct',
  QWEN_2_5_72B = 'qwen/qwen-2.5-72b-instruct',
  GPT_4O_MINI = 'openai/gpt-4o-mini',
  GPT_4O = 'openai/gpt-4o',
  O3_MINI = 'openai/o3-mini',
  CUSTOM = 'custom',
}

export enum GeminiTtsModel {
  FLASH_TTS_3_8 = 'gemini-3.8-flash-tts',
  FLASH_LITE_TTS_3_8 = 'gemini-3.8-flash-lite-tts',
}

export const DEPRECATED_GEMINI_TTS_MODELS: readonly string[] = [
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-pro-preview-tts',
  'gemini-2.5-flash-tts',
];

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

export enum OpenAIImageModel {
  DALL_E_3 = 'dall-e-3',
  DALL_E_2 = 'dall-e-2',
}

// Modelos Predeterminados por Proveedor
export const DEFAULT_OPENAI_MODEL = OpenAITextModel.GPT_4O_MINI;
export const DEFAULT_OPENAI_TTS_MODEL = OpenAITtsModel.TTS_1;
export const DEFAULT_OPENAI_IMAGE_MODEL = OpenAIImageModel.DALL_E_3;

export const DEFAULT_ELEVENLABS_MODEL_ID = ElevenLabsModel.MULTILINGUAL_V2;

export const DEFAULT_GEMINI_TEXT_MODEL = GeminiTextModel.FLASH_2_5;
export const DEFAULT_GEMINI_TTS_MODEL = GeminiTtsModel.FLASH_TTS_3_8;
export const DEFAULT_GEMINI_IMAGE_MODEL = GeminiImageModel.FLASH_IMAGE_3_1;

export const DEFAULT_OPEN_ROUTER_MODEL = OpenRouterTextModel.GEMINI_FLASH_LITE;
