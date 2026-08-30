import * as fs from 'fs';
import * as path from 'path';
import { AppLanguage } from '../shared/app-constants';
import * as enJson from '../shared/data/i18n/en.json';
import * as esJson from '../shared/data/i18n/es.json';
import * as ptJson from '../shared/data/i18n/pt.json';
import { resolveTranslation } from '../shared/helpers/i18n.helper';
import { getUserCatalogsDir } from '../utils/paths';
import { configService } from './config.service';

export interface BackendTranslations {
  [key: string]: string | BackendTranslations;
}

const BUNDLED_FALLBACKS: Record<string, BackendTranslations> = {
  [AppLanguage.ENGLISH]: enJson as unknown as BackendTranslations,
  [AppLanguage.SPANISH]: esJson as unknown as BackendTranslations,
  [AppLanguage.PORTUGUESE]: ptJson as unknown as BackendTranslations,
};

export class BackendI18nService {
  private cache: Map<string, BackendTranslations> = new Map();

  private getLanguage(): AppLanguage {
    try {
      return (configService.getConfig().APP_LANGUAGE as AppLanguage) || AppLanguage.ENGLISH;
    } catch {
      return AppLanguage.ENGLISH;
    }
  }

  public clearCache(): void {
    this.cache.clear();
  }

  private loadLanguageTranslations(lang: AppLanguage): BackendTranslations {
    const cached = this.cache.get(lang);

    if (cached) {
      return cached;
    }

    const fileName = `${lang}.json`;
    const userFilePath = path.join(getUserCatalogsDir(), 'i18n', fileName);
    const sharedFilePath = path.join(__dirname, '..', 'shared', 'data', 'i18n', fileName);

    const fallbackSrcPath = path.join(
      __dirname,
      '..',
      '..',
      'src',
      'shared',
      'data',
      'i18n',
      fileName,
    );

    const resourcesPath = (process as any)?.resourcesPath;
    const candidates = [
      userFilePath,
      sharedFilePath,
      fallbackSrcPath,
      resourcesPath
        ? path.join(resourcesPath, 'app.asar', 'dist', 'shared', 'data', 'i18n', fileName)
        : '',
      resourcesPath ? path.join(resourcesPath, 'dist', 'shared', 'data', 'i18n', fileName) : '',
    ].filter(Boolean);

    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        try {
          const content = fs.readFileSync(filePath, 'utf-8');
          const translations = JSON.parse(content) as BackendTranslations;
          this.cache.set(lang, translations);

          return translations;
        } catch {
          // Intentar siguiente candidato
        }
      }
    }

    // Fallback estático empaquetado en el bundle JS
    const fallback = BUNDLED_FALLBACKS[lang] || BUNDLED_FALLBACKS[AppLanguage.ENGLISH] || {};
    this.cache.set(lang, fallback);

    return fallback;
  }

  public t(key: string, params?: Record<string, string | number>): string {
    const lang = this.getLanguage();
    const translations = this.loadLanguageTranslations(lang);
    const fallback =
      this.loadLanguageTranslations(AppLanguage.ENGLISH) || BUNDLED_FALLBACKS[AppLanguage.ENGLISH];

    return resolveTranslation(translations, key, params, fallback);
  }
}

export const i18nBackend = new BackendI18nService();
