import { Injectable, signal } from '@angular/core';
import { AppLanguage } from '@short-ia/shared';

export interface Translations {
  [key: string]: string | Translations;
}

const STORAGE_LANG_KEY = 'shortia_app_language';
const STORAGE_I18N_PREFIX = 'shortia_i18n_cache_';

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  public currentLanguage = signal<AppLanguage>(this.getInitialLanguage());
  public translations = signal<Translations>(this.loadCachedTranslations(this.currentLanguage()));

  constructor() {
    // Cargar traducciones frescas del servidor/assets
    this.fetchTranslations(this.currentLanguage());
  }

  private getInitialLanguage(): AppLanguage {
    try {
      const stored = localStorage.getItem(STORAGE_LANG_KEY);

      if (
        stored === AppLanguage.SPANISH ||
        stored === AppLanguage.ENGLISH ||
        stored === AppLanguage.PORTUGUESE
      ) {
        return stored as AppLanguage;
      }
    } catch {
      // Ignorar error de localStorage
    }

    return AppLanguage.ENGLISH;
  }

  private loadCachedTranslations(lang: AppLanguage): Translations {
    try {
      const cached = localStorage.getItem(`${STORAGE_I18N_PREFIX}${lang}`);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch {
      // Ignorar error de parseo de caché
    }

    return {};
  }

  public async fetchTranslations(lang: AppLanguage): Promise<void> {
    try {
      const response = await fetch(`/data/i18n/${lang}.json?v=${Date.now()}`);

      if (response.ok) {
        const translations = (await response.json()) as Translations;
        this.translations.set(translations);

        try {
          localStorage.setItem(`${STORAGE_I18N_PREFIX}${lang}`, JSON.stringify(translations));
        } catch {
          // Ignorar error de cuota de localStorage
        }
      }
    } catch (err) {
      console.warn(
        `[I18nService] No se pudieron descargar traducciones remotas para ${lang}:`,
        err,
      );
    }
  }

  public setLanguage(lang: AppLanguage) {
    this.currentLanguage.set(lang);

    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignorar
    }

    // Cargar caché inmediato del nuevo idioma si existe
    const cached = this.loadCachedTranslations(lang);

    if (Object.keys(cached).length > 0) {
      this.translations.set(cached);
    }

    // Actualizar desde assets
    this.fetchTranslations(lang);
  }

  public t(path: string, params?: Record<string, any>): string {
    const dict = this.translations();
    const keys = path.split('.');
    let current: any = dict;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return path;
      }
    }

    if (typeof current === 'string') {
      let result = current;

      if (params) {
        Object.keys(params).forEach((paramKey) => {
          result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(params[paramKey]));
        });
      }

      return result;
    }

    return path;
  }
}
