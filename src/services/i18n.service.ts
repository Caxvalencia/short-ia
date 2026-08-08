import { EN_LOGS } from '../i18n/en';
import { ES_LOGS } from '../i18n/es';
import { PT_LOGS } from '../i18n/pt';
import { AppLanguage } from '../shared/app-constants';
import { configService } from './config.service';

export interface BackendTranslations {
  [key: string]: string | BackendTranslations;
}

export class BackendI18nService {
  private getLanguage(): AppLanguage {
    return (configService.getConfig().APP_LANGUAGE as AppLanguage) || AppLanguage.SPANISH;
  }

  public t(key: string, params?: Record<string, string | number>): string {
    const lang = this.getLanguage();
    let dict: any = ES_LOGS;

    if (lang === AppLanguage.ENGLISH) {
      dict = EN_LOGS;
    } else if (lang === AppLanguage.PORTUGUESE) {
      dict = PT_LOGS;
    }

    const keys = key.split('.');
    let current: any = dict;

    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        // Fallback a Español si falta la clave en otro idioma
        let fallback: any = ES_LOGS;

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
