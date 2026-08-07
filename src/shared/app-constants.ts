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

export const SUPPORTED_LANGUAGES: AppLanguage[] = [
  AppLanguage.SPANISH,
  AppLanguage.ENGLISH,
  AppLanguage.PORTUGUESE,
];

export const SUPPORTED_THEMES: AppTheme[] = [AppTheme.DARK, AppTheme.LIGHT, AppTheme.SYSTEM];
