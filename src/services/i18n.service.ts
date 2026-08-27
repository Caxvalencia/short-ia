import * as fs from 'fs';
import * as path from 'path';
import { AppLanguage } from '../shared/app-constants';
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
    const dict = this.loadLanguageTranslations(lang);
    const keys = key.split('.');
    let current: any = dict;

    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        const fallback = this.loadLanguageTranslations(AppLanguage.ENGLISH);
        let fbCurrent: any = fallback;

        for (const fk of keys) {
          if (fbCurrent && typeof fbCurrent === 'object' && fk in fbCurrent) {
            fbCurrent = fbCurrent[fk];
          } else {
            return key;
          }
        }

        current = fbCurrent;

        break;
      }
    }

    if (typeof current !== 'string') {
      return key;
    }

    let result = current;

    if (params) {
      for (const [pKey, pVal] of Object.entries(params)) {
        result = result.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pVal));
      }
    }

    return result;
  }
}

export const i18nBackend = new BackendI18nService();
