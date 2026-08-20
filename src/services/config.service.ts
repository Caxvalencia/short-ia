import {
  AppLanguage,
  AppTheme,
  ConfigKey,
  DEFAULT_ELEVENLABS_MODEL_ID,
  DEFAULT_ELEVENLABS_VOICE_ID,
  DEFAULT_GEMINI_IMAGE_MODEL,
  DEFAULT_GEMINI_TEXT_MODEL,
  DEFAULT_GEMINI_TTS_MODEL,
  DEFAULT_GEMINI_TTS_VOICE,
  DEFAULT_IMAGE_PROVIDER,
  DEFAULT_LLM_PROVIDER,
  DEFAULT_OPENAI_IMAGE_MODEL,
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPENAI_TTS_MODEL,
  DEFAULT_OPENAI_TTS_VOICE,
  DEFAULT_OPEN_ROUTER_MODEL,
  DEFAULT_TTS_PROVIDER,
  GeminiTtsModels,
  SECRET_CONFIG_KEYS,
} from '@short-ia/shared';
import { settingsRepository } from '../db/repository';
import { decryptText, encryptText } from '../utils/encryption';
import { logger } from '../utils/logger';
import { getOutputDir } from '../utils/paths';

function normalizeGeminiTtsModel(model?: string): string {
  if (!model) return DEFAULT_GEMINI_TTS_MODEL;
  if (model === 'gemini-2.5-flash-preview-tts') return GeminiTtsModels.FLASH_TTS_2_5;
  if (model === 'gemini-2.5-pro-preview-tts') return GeminiTtsModels.PRO_TTS_2_5;

  return model;
}

export interface AppConfig {
  // API Keys
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  OPEN_ROUTER_API_KEY?: string;
  ELEVENLABS_API_KEY?: string;
  PEXELS_API_KEY?: string;
  PIXABAY_API_KEY?: string;
  UNSPLASH_API_KEY?: string;
  FREESOUND_API_KEY?: string;

  // Proveedores Activos
  LLM_PROVIDER: string;
  TTS_PROVIDER: string;
  IMAGE_PROVIDER: string;

  // Modelos
  OPENAI_MODEL?: string;
  OPENAI_TTS_MODEL?: string;
  OPENAI_TTS_VOICE?: string;
  OPENAI_IMAGE_MODEL?: string;

  GEMINI_TEXT_MODEL?: string;
  GEMINI_TTS_MODEL?: string;
  GEMINI_IMAGE_MODEL: string;
  GEMINI_TTS_VOICE?: string;

  ELEVENLABS_MODEL_ID: string;
  ELEVENLABS_VOICE_ID: string;

  OPEN_ROUTER_MODEL?: string;

  // Metadatos
  METADATA_LLM_PROVIDER?: string;
  METADATA_OPENROUTER_MODEL?: string;
  METADATA_OPENAI_MODEL?: string;
  METADATA_GEMINI_MODEL?: string;

  // Configuración Servidor & Video
  PORT?: number;
  VIDEO_WIDTH?: number;
  VIDEO_HEIGHT?: number;
  VIDEO_FPS?: number;
  DEFAULT_ASPECT_RATIO?: string;
  DEFAULT_TARGET_DURATION_SECONDS?: number;
  DEFAULT_NUM_SCENES?: number;
  DEFAULT_CLIP_DURATION_SECONDS?: number;
  BACKGROUND_MUSIC_VOLUME?: number;
  DEFAULT_BGM_MODE?: string;

  // YouTube OAuth
  YOUTUBE_CLIENT_ID?: string;
  YOUTUBE_CLIENT_SECRET?: string;
  YOUTUBE_REDIRECT_URI?: string;

  // Estilo de Subtítulos y Voz por Defecto
  DEFAULT_SUBTITLE_FONT?: string;
  DEFAULT_SUBTITLE_SIZE?: number;
  DEFAULT_SUBTITLE_POSITION?: string;
  DEFAULT_SUBTITLE_PRIMARY_COLOR?: string;
  DEFAULT_SUBTITLE_ACTIVE_COLOR?: string;
  DEFAULT_SUBTITLE_WORDS_PER_BLOCK?: number;
  DEFAULT_SUBTITLE_UPPERCASE?: boolean;
  DEFAULT_VOICE_INSTRUCTIONS?: string;

  CLEANUP_ON_COMPLETE?: boolean;
  ONBOARDING_COMPLETED?: boolean;

  // Preferencias de Usuario & Sistema
  APP_LANGUAGE?: AppLanguage;
  APP_THEME?: AppTheme;
  OUTPUT_DIR?: string;
  PROVIDER_STATUSES?: Record<string, string>;
}

class ConfigService {
  private inMemoryConfig: Record<string, string> = {};

  constructor() {
    this.initDatabaseConfig();
  }

  /**
   * Carga las configuraciones guardadas en la base de datos SQLite en un almacén en memoria privado.
   */
  public initDatabaseConfig(): void {
    try {
      const dbSettings = settingsRepository.getAllSettings();

      for (const [key, item] of Object.entries(dbSettings)) {
        if (!item.value) continue;

        let plainValue = item.value;

        if (item.is_secret) {
          plainValue = decryptText(item.value);
          // Si falló la desencripción y sigue en formato iv:authTag:encryptedData, no considerarlo como clave válida
          if (plainValue && plainValue.split(':').length === 3) {
            plainValue = '';
          }
        }

        if (plainValue) {
          this.inMemoryConfig[key] = plainValue;
        }
      }

      logger.debug('[ConfigService] Configuraciones cargadas en memoria privada con éxito');
    } catch (error) {
      logger.error(`[ConfigService] Error al inicializar configuraciones desde DB: ${error}`);
    }
  }

  public get(key: ConfigKey | string, defaultValue = ''): string {
    return this.inMemoryConfig[key] ?? process.env[key] ?? defaultValue;
  }

  /**
   * Obtiene la configuración activa completa del sistema para uso interno del backend.
   */
  public getConfig(): AppConfig {
    return {
      OPENAI_API_KEY: this.get(ConfigKey.OPENAI_API_KEY),
      GEMINI_API_KEY: this.get(ConfigKey.GEMINI_API_KEY),
      OPEN_ROUTER_API_KEY: this.get(ConfigKey.OPEN_ROUTER_API_KEY),
      ELEVENLABS_API_KEY: this.get(ConfigKey.ELEVENLABS_API_KEY),
      PEXELS_API_KEY: this.get(ConfigKey.PEXELS_API_KEY),
      PIXABAY_API_KEY: this.get(ConfigKey.PIXABAY_API_KEY),
      UNSPLASH_API_KEY: this.get(ConfigKey.UNSPLASH_API_KEY),
      FREESOUND_API_KEY: this.get(ConfigKey.FREESOUND_API_KEY),

      LLM_PROVIDER: this.get(ConfigKey.LLM_PROVIDER, DEFAULT_LLM_PROVIDER),
      TTS_PROVIDER: this.get(ConfigKey.TTS_PROVIDER, DEFAULT_TTS_PROVIDER),
      IMAGE_PROVIDER: this.get(ConfigKey.IMAGE_PROVIDER, DEFAULT_IMAGE_PROVIDER),

      OPENAI_MODEL: this.get(ConfigKey.OPENAI_MODEL, DEFAULT_OPENAI_MODEL),
      OPENAI_TTS_MODEL: this.get(ConfigKey.OPENAI_TTS_MODEL, DEFAULT_OPENAI_TTS_MODEL),
      OPENAI_TTS_VOICE: this.get(ConfigKey.OPENAI_TTS_VOICE, DEFAULT_OPENAI_TTS_VOICE),
      OPENAI_IMAGE_MODEL: this.get(ConfigKey.OPENAI_IMAGE_MODEL, DEFAULT_OPENAI_IMAGE_MODEL),

      GEMINI_TEXT_MODEL: this.get(ConfigKey.GEMINI_TEXT_MODEL, DEFAULT_GEMINI_TEXT_MODEL),
      GEMINI_TTS_MODEL: normalizeGeminiTtsModel(
        this.get(ConfigKey.GEMINI_TTS_MODEL, DEFAULT_GEMINI_TTS_MODEL),
      ),
      GEMINI_IMAGE_MODEL: this.get(ConfigKey.GEMINI_IMAGE_MODEL, DEFAULT_GEMINI_IMAGE_MODEL),
      GEMINI_TTS_VOICE: this.get(ConfigKey.GEMINI_TTS_VOICE, DEFAULT_GEMINI_TTS_VOICE),

      ELEVENLABS_MODEL_ID: this.get(ConfigKey.ELEVENLABS_MODEL_ID, DEFAULT_ELEVENLABS_MODEL_ID),
      ELEVENLABS_VOICE_ID: this.get(ConfigKey.ELEVENLABS_VOICE_ID, DEFAULT_ELEVENLABS_VOICE_ID),

      OPEN_ROUTER_MODEL: this.get(ConfigKey.OPEN_ROUTER_MODEL, DEFAULT_OPEN_ROUTER_MODEL),

      METADATA_LLM_PROVIDER: this.get(ConfigKey.METADATA_LLM_PROVIDER, 'openrouter'),
      METADATA_OPENROUTER_MODEL: this.get(
        ConfigKey.METADATA_OPENROUTER_MODEL,
        'google/gemini-2.5-flash-lite',
      ),
      METADATA_OPENAI_MODEL: this.get(ConfigKey.METADATA_OPENAI_MODEL, 'gpt-4o-mini'),
      METADATA_GEMINI_MODEL: this.get(ConfigKey.METADATA_GEMINI_MODEL, 'gemini-2.5-flash-lite'),

      PORT: parseInt(this.get(ConfigKey.PORT, '3030'), 10),
      VIDEO_WIDTH: parseInt(this.get(ConfigKey.VIDEO_WIDTH, '1080'), 10),
      VIDEO_HEIGHT: parseInt(this.get(ConfigKey.VIDEO_HEIGHT, '1920'), 10),
      VIDEO_FPS: parseInt(this.get(ConfigKey.VIDEO_FPS, '30'), 10),
      DEFAULT_ASPECT_RATIO: this.get(ConfigKey.DEFAULT_ASPECT_RATIO, '9:16'),
      DEFAULT_TARGET_DURATION_SECONDS: parseInt(
        this.get(ConfigKey.DEFAULT_TARGET_DURATION_SECONDS, '60'),
        10,
      ),
      DEFAULT_NUM_SCENES: parseInt(this.get(ConfigKey.DEFAULT_NUM_SCENES, '6'), 10),
      DEFAULT_CLIP_DURATION_SECONDS: parseInt(
        this.get(ConfigKey.DEFAULT_CLIP_DURATION_SECONDS, '10'),
        10,
      ),
      BACKGROUND_MUSIC_VOLUME: parseFloat(this.get(ConfigKey.BACKGROUND_MUSIC_VOLUME, '0.2')),
      DEFAULT_BGM_MODE: this.get(ConfigKey.DEFAULT_BGM_MODE, 'tone'),

      YOUTUBE_CLIENT_ID: this.get(ConfigKey.YOUTUBE_CLIENT_ID),
      YOUTUBE_CLIENT_SECRET: this.get(ConfigKey.YOUTUBE_CLIENT_SECRET),
      YOUTUBE_REDIRECT_URI:
        this.get(ConfigKey.YOUTUBE_REDIRECT_URI) ||
        `http://localhost:${this.get(ConfigKey.PORT, '3030')}/api/publish/youtube/callback`,

      DEFAULT_SUBTITLE_FONT: this.get(ConfigKey.DEFAULT_SUBTITLE_FONT, 'Helvetica'),
      DEFAULT_SUBTITLE_SIZE: parseInt(this.get(ConfigKey.DEFAULT_SUBTITLE_SIZE, '120'), 10),
      DEFAULT_SUBTITLE_POSITION: this.get(ConfigKey.DEFAULT_SUBTITLE_POSITION, 'center'),
      DEFAULT_SUBTITLE_PRIMARY_COLOR: this.get(ConfigKey.DEFAULT_SUBTITLE_PRIMARY_COLOR, '#FFFFFF'),
      DEFAULT_SUBTITLE_ACTIVE_COLOR: this.get(ConfigKey.DEFAULT_SUBTITLE_ACTIVE_COLOR, '#FFFF00'),
      DEFAULT_SUBTITLE_WORDS_PER_BLOCK: parseInt(
        this.get(ConfigKey.DEFAULT_SUBTITLE_WORDS_PER_BLOCK, '3'),
        10,
      ),
      DEFAULT_SUBTITLE_UPPERCASE: this.get(ConfigKey.DEFAULT_SUBTITLE_UPPERCASE, 'true') === 'true',
      DEFAULT_VOICE_INSTRUCTIONS: this.get(ConfigKey.DEFAULT_VOICE_INSTRUCTIONS, ''),

      CLEANUP_ON_COMPLETE: this.get(ConfigKey.CLEANUP_ON_COMPLETE, 'false') === 'true',
      ONBOARDING_COMPLETED: this.get(ConfigKey.ONBOARDING_COMPLETED, 'false') === 'true',

      APP_LANGUAGE: this.get(ConfigKey.APP_LANGUAGE, AppLanguage.ENGLISH) as AppLanguage,
      APP_THEME: this.get(ConfigKey.APP_THEME, AppTheme.DARK) as AppTheme,
      OUTPUT_DIR: getOutputDir(),
      PROVIDER_STATUSES: this.getProviderStatuses(),
    };
  }

  /**
   * Obtiene la configuración con enmascaramiento seguro para visualización pública en el frontend.
   */
  public getPublicConfig(): AppConfig {
    const config = this.getConfig();

    const maskedKey = (val?: string) => {
      if (!val) return '';
      if (val.length <= 8) return '********';

      return val.substring(0, 4) + '...' + val.substring(val.length - 4);
    };

    return {
      ...config,
      OPENAI_API_KEY: maskedKey(config.OPENAI_API_KEY),
      GEMINI_API_KEY: maskedKey(config.GEMINI_API_KEY),
      OPEN_ROUTER_API_KEY: maskedKey(config.OPEN_ROUTER_API_KEY),
      ELEVENLABS_API_KEY: maskedKey(config.ELEVENLABS_API_KEY),
      PEXELS_API_KEY: maskedKey(config.PEXELS_API_KEY),
      PIXABAY_API_KEY: maskedKey(config.PIXABAY_API_KEY),
      UNSPLASH_API_KEY: maskedKey(config.UNSPLASH_API_KEY),
      FREESOUND_API_KEY: maskedKey(config.FREESOUND_API_KEY),
      YOUTUBE_CLIENT_SECRET: maskedKey(config.YOUTUBE_CLIENT_SECRET),
    };
  }

  public getProviderStatuses(): Record<string, string> {
    try {
      const all = settingsRepository.getAllSettings();
      const result: Record<string, string> = {};

      for (const [key, item] of Object.entries(all)) {
        if (key.startsWith('STATUS_') && item.value) {
          const provider = key.replace('STATUS_', '').toLowerCase();
          result[provider] = item.value;
        }
      }

      return result;
    } catch {
      return {};
    }
  }

  /**
   * Actualiza las configuraciones globales, encripta los secretos y persiste todo en SQLite.
   */
  public updateConfig(newConfig: Partial<AppConfig>): AppConfig {
    for (const [key, val] of Object.entries(newConfig)) {
      if (val === undefined || val === null) continue;

      const strVal = String(val).trim();

      // Si es un secreto y viene enmascarado (... / ***) o vacío cuando ya existe una clave guardada,
      // omitir la actualización para no sobrescribir ni destruir el secreto existente
      if (
        SECRET_CONFIG_KEYS.has(key) &&
        (strVal.includes('...') ||
          strVal.includes('***') ||
          (strVal === '' && Boolean(this.inMemoryConfig[key])))
      ) {
        continue;
      }

      const isSecret = SECRET_CONFIG_KEYS.has(key);
      const dbValue = isSecret ? encryptText(strVal) : strVal;

      // Guardar en la base de datos SQLite
      settingsRepository.setSetting(key, dbValue, isSecret);

      // Actualizar en el objeto de memoria privado de la clase
      this.inMemoryConfig[key] = strVal;

      // Mantener process.env solo para variables NO secretas si fuera necesario
      if (!isSecret) {
        process.env[key] = strVal;
      }
    }

    logger.info('[ConfigService] Configuraciones actualizadas y encriptadas en la base de datos');

    return this.getConfig();
  }
}

export const configService = new ConfigService();
