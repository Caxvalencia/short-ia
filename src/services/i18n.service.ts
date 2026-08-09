import { EN_TRANSLATIONS } from '../i18n/en';
import { ES_TRANSLATIONS } from '../i18n/es';
import { PT_TRANSLATIONS } from '../i18n/pt';
import { AppLanguage } from '../shared/app-constants';
import { configService } from './config.service';

export interface BackendTranslations {
  [key: string]: string | BackendTranslations;
}

export class BackendI18nService {
  private getLanguage(): AppLanguage {
    return (configService.getConfig().APP_LANGUAGE as AppLanguage) || AppLanguage.ENGLISH;
  }

  public t(key: string, params?: Record<string, string | number>): string {
    const lang = this.getLanguage();
    let dict: any = ES_TRANSLATIONS;

    if (lang === AppLanguage.ENGLISH) {
      dict = EN_TRANSLATIONS;
    } else if (lang === AppLanguage.PORTUGUESE) {
      dict = PT_TRANSLATIONS;
    }

    const keys = key.split('.');
    let current: any = dict;

    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        let fallback: any = EN_TRANSLATIONS;

        for (const fk of keys) {
          if (fallback && typeof fallback === 'object' && fk in fallback) {
            fallback = fallback[fk];
          } else {
            return key;
          }
        }

        current = fallback;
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
