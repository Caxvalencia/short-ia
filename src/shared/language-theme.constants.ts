/**
 * Constantes y Enums de Idiomas, Temas y Localización
 */

export enum AppTheme {
  DARK = 'dark',
  LIGHT = 'light',
  SYSTEM = 'system',
}

export const SUPPORTED_THEMES: AppTheme[] = [AppTheme.DARK, AppTheme.LIGHT, AppTheme.SYSTEM];

export enum AppLanguage {
  SPANISH = 'es',
  ENGLISH = 'en',
  PORTUGUESE = 'pt',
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
