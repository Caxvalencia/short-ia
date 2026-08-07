import { AppLanguage, AppTheme } from '@short-ia/shared';
import path from 'path';
import { settingsRepository } from '../db/repository';
import { decryptText, encryptText } from '../utils/encryption';
import { logger } from '../utils/logger';
import { getOutputDir } from '../utils/paths';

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
  LLM_PROVIDER?: string;
  TTS_PROVIDER?: string;
  IMAGE_PROVIDER?: string;

  // Modelos
  OPENAI_MODEL?: string;
  GEMINI_TEXT_MODEL?: string;
  GEMINI_TTS_MODEL?: string;
  GEMINI_TTS_VOICE?: string;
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

  // Limpieza
  CLEANUP_ON_COMPLETE?: boolean;

  // Preferencias de Usuario & Sistema
  APP_LANGUAGE?: AppLanguage;
  APP_THEME?: AppTheme;
  OUTPUT_DIR?: string;
}

// Lista de nombres de campos que contienen información confidencial (secretos/API keys)
const SECRET_KEYS = new Set([
  'OPENAI_API_KEY',
  'GEMINI_API_KEY',
  'OPEN_ROUTER_API_KEY',
  'ELEVENLABS_API_KEY',
  'PEXELS_API_KEY',
  'PIXABAY_API_KEY',
  'UNSPLASH_API_KEY',
  'FREESOUND_API_KEY',
  'YOUTUBE_CLIENT_SECRET',
]);

class ConfigService {
  constructor() {
    this.initDatabaseConfig();
  }

  /**
   * Carga las configuraciones guardadas en la base de datos SQLite y las inyecta en process.env.
   */
  public initDatabaseConfig(): void {
    try {
      const dbSettings = settingsRepository.getAllSettings();

      for (const [key, item] of Object.entries(dbSettings)) {
        if (!item.value) continue;

        let plainValue = item.value;

        if (item.is_secret) {
          plainValue = decryptText(item.value);
        }

        if (plainValue) {
          process.env[key] = plainValue;
        }
      }

      logger.debug(
        '[ConfigService] Configuraciones cargadas desde la base de datos SQLite con éxito',
      );
    } catch (error) {
      logger.error(`[ConfigService] Error al inicializar configuraciones desde DB: ${error}`);
    }
  }

  /**
   * Obtiene la configuración activa del sistema con enmascaramiento seguro para visualización pública.
   */
  public getConfig(): AppConfig {
    const maskedKey = (val?: string) => {
      if (!val) return '';
      if (val.length <= 8) return '********';

      return val.substring(0, 4) + '...' + val.substring(val.length - 4);
    };

    return {
      OPENAI_API_KEY: maskedKey(process.env['OPENAI_API_KEY']),
      GEMINI_API_KEY: maskedKey(process.env['GEMINI_API_KEY']),
      OPEN_ROUTER_API_KEY: maskedKey(process.env['OPEN_ROUTER_API_KEY']),
      ELEVENLABS_API_KEY: maskedKey(process.env['ELEVENLABS_API_KEY']),
      PEXELS_API_KEY: maskedKey(process.env['PEXELS_API_KEY']),
      PIXABAY_API_KEY: maskedKey(process.env['PIXABAY_API_KEY']),
      UNSPLASH_API_KEY: maskedKey(process.env['UNSPLASH_API_KEY']),
      FREESOUND_API_KEY: maskedKey(process.env['FREESOUND_API_KEY']),

      LLM_PROVIDER: process.env['LLM_PROVIDER'] || 'gemini',
      TTS_PROVIDER: process.env['TTS_PROVIDER'] || 'gemini',
      IMAGE_PROVIDER: process.env['IMAGE_PROVIDER'] || 'pexels',

      OPENAI_MODEL: process.env['OPENAI_MODEL'] || 'gpt-4o',
      GEMINI_TEXT_MODEL: process.env['GEMINI_TEXT_MODEL'] || 'gemini-2.5-flash',
      GEMINI_TTS_MODEL: process.env['GEMINI_TTS_MODEL'] || 'gemini-2.5-flash-preview-tts',
      GEMINI_TTS_VOICE: process.env['GEMINI_TTS_VOICE'] || 'Puck',
      OPEN_ROUTER_MODEL: process.env['OPEN_ROUTER_MODEL'] || 'google/gemini-2.5-flash-lite',

      METADATA_LLM_PROVIDER: process.env['METADATA_LLM_PROVIDER'] || 'openrouter',
      METADATA_OPENROUTER_MODEL:
        process.env['METADATA_OPENROUTER_MODEL'] || 'google/gemini-2.5-flash-lite',
      METADATA_OPENAI_MODEL: process.env['METADATA_OPENAI_MODEL'] || 'gpt-4o-mini',
      METADATA_GEMINI_MODEL: process.env['METADATA_GEMINI_MODEL'] || 'gemini-2.5-flash-lite',

      PORT: parseInt(process.env['PORT'] || '3030', 10),
      VIDEO_WIDTH: parseInt(process.env['VIDEO_WIDTH'] || '1080', 10),
      VIDEO_HEIGHT: parseInt(process.env['VIDEO_HEIGHT'] || '1920', 10),
      VIDEO_FPS: parseInt(process.env['VIDEO_FPS'] || '30', 10),
      DEFAULT_ASPECT_RATIO: process.env['DEFAULT_ASPECT_RATIO'] || '9:16',
      DEFAULT_TARGET_DURATION_SECONDS: parseInt(
        process.env['DEFAULT_TARGET_DURATION_SECONDS'] || '60',
        10,
      ),
      DEFAULT_NUM_SCENES: parseInt(process.env['DEFAULT_NUM_SCENES'] || '6', 10),
      DEFAULT_CLIP_DURATION_SECONDS: parseInt(
        process.env['DEFAULT_CLIP_DURATION_SECONDS'] || '10',
        10,
      ),
      BACKGROUND_MUSIC_VOLUME: parseFloat(process.env['BACKGROUND_MUSIC_VOLUME'] || '0.2'),
      DEFAULT_BGM_MODE: process.env['DEFAULT_BGM_MODE'] || 'tone',

      YOUTUBE_CLIENT_ID: process.env['YOUTUBE_CLIENT_ID'] || '',
      YOUTUBE_CLIENT_SECRET: maskedKey(process.env['YOUTUBE_CLIENT_SECRET']),
      YOUTUBE_REDIRECT_URI:
        process.env['YOUTUBE_REDIRECT_URI'] || 'http://localhost:3030/api/publish/youtube/callback',

      DEFAULT_SUBTITLE_FONT: process.env['DEFAULT_SUBTITLE_FONT'] || 'Helvetica',
      DEFAULT_SUBTITLE_SIZE: parseInt(process.env['DEFAULT_SUBTITLE_SIZE'] || '120', 10),
      DEFAULT_SUBTITLE_POSITION: process.env['DEFAULT_SUBTITLE_POSITION'] || 'center',
      DEFAULT_SUBTITLE_PRIMARY_COLOR: process.env['DEFAULT_SUBTITLE_PRIMARY_COLOR'] || '#FFFFFF',
      DEFAULT_SUBTITLE_ACTIVE_COLOR: process.env['DEFAULT_SUBTITLE_ACTIVE_COLOR'] || '#FFFF00',
      DEFAULT_SUBTITLE_WORDS_PER_BLOCK: parseInt(
        process.env['DEFAULT_SUBTITLE_WORDS_PER_BLOCK'] || '3',
        10,
      ),
      DEFAULT_SUBTITLE_UPPERCASE: (process.env['DEFAULT_SUBTITLE_UPPERCASE'] || 'true') === 'true',
      DEFAULT_VOICE_INSTRUCTIONS:
        process.env['DEFAULT_VOICE_INSTRUCTIONS'] || 'acento paisa colombiano',

      CLEANUP_ON_COMPLETE: (process.env['CLEANUP_ON_COMPLETE'] || 'false') === 'true',

      APP_LANGUAGE: (process.env['APP_LANGUAGE'] as AppLanguage) || AppLanguage.SPANISH,
      APP_THEME: (process.env['APP_THEME'] as AppTheme) || AppTheme.DARK,
      OUTPUT_DIR:
        process.env['OUTPUT_DIR'] && path.isAbsolute(process.env['OUTPUT_DIR'])
          ? process.env['OUTPUT_DIR']
          : getOutputDir(),
    };
  }

  /**
   * Actualiza las configuraciones globales, encripta los secretos y persiste todo en SQLite.
   */
  public updateConfig(newConfig: Partial<AppConfig>): AppConfig {
    for (const [key, val] of Object.entries(newConfig)) {
      if (val === undefined || val === null) continue;

      const strVal = String(val).trim();

      // Si es un secreto y viene enmascarado (...), omitir la actualización para no sobrescribir con la máscara
      if (SECRET_KEYS.has(key) && strVal.includes('...')) {
        continue;
      }

      const isSecret = SECRET_KEYS.has(key);
      const dbValue = isSecret ? encryptText(strVal) : strVal;

      // Guardar en la base de datos SQLite
      settingsRepository.setSetting(key, dbValue, isSecret);

      // Actualizar en caliente process.env
      process.env[key] = strVal;
    }

    logger.info('[ConfigService] Configuraciones actualizadas y encriptadas en la base de datos');

    return this.getConfig();
  }
}

export const configService = new ConfigService();
