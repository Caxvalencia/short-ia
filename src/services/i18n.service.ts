import * as fs from 'fs';
import * as path from 'path';
import { AppLanguage } from '../shared/app-constants';
import { resolveTranslation } from '../shared/helpers/i18n.helper';
import { getUserCatalogsDir } from '../utils/paths';
import { configService } from './config.service';

export interface BackendTranslations {
  [key: string]: string | BackendTranslations;
}

export class BackendI18nService {
  private cache: Map<string, BackendTranslations> = new Map();

  private getLanguage(): AppLanguage {
    return (configService.getConfig().APP_LANGUAGE as AppLanguage) || AppLanguage.ENGLISH;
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

    let content: string | null = null;

    if (fs.existsSync(userFilePath)) {
      content = fs.readFileSync(userFilePath, 'utf-8');
    } else if (fs.existsSync(sharedFilePath)) {
      content = fs.readFileSync(sharedFilePath, 'utf-8');
    } else if (fs.existsSync(fallbackSrcPath)) {
      content = fs.readFileSync(fallbackSrcPath, 'utf-8');
    }

    if (content) {
      try {
        const translations = JSON.parse(content) as BackendTranslations;
        this.cache.set(lang, translations);

        return translations;
      } catch (err) {
        console.error(`[BackendI18n] Error parseando ${fileName}:`, err);
      }
    }

    return {};
  }

  public t(key: string, params?: Record<string, string | number>): string {
    const lang = this.getLanguage();
    const translations = this.loadLanguageTranslations(lang);
    const fallback = this.loadLanguageTranslations(AppLanguage.ENGLISH);

    return resolveTranslation(translations, key, params, fallback);
  }
}

export const i18nBackend = new BackendI18nService();
