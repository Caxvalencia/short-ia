import { Injectable, signal } from '@angular/core';
import { AppLanguage } from '@short-ia/shared';
import { resolveTranslation } from '@short-ia/shared/helpers';

export interface Translations {
  [key: string]: string | Translations;
}

export interface ModuleI18nSource {
  /** Ruta base HTTP para descargar los JSON del módulo, ej: '/data/i18n/changelog' */
  basePath?: string;
  /** Diccionarios fallback precargados por idioma (opcional para inicio offline inmediato) */
  fallbackByLang?: Record<string, any>;
}

const STORAGE_LANG_KEY = 'shortia_app_language';
const STORAGE_I18N_PREFIX = 'shortia_i18n_cache_';

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  // Registro dinámico de módulos y sus fuentes/rutas de traducción
  private moduleSources = new Map<string, ModuleI18nSource>();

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

  /**
   * Fusiona los fallbacks de los módulos registrados dentro del árbol de traducción.
   */
  private mergeModuleSources(baseTranslations: Translations, lang: AppLanguage): Translations {
    const merged = { ...baseTranslations };

    for (const [moduleKey, source] of this.moduleSources.entries()) {
      const moduleFallback =
        source.fallbackByLang?.[lang] || source.fallbackByLang?.[AppLanguage.ENGLISH];

      if (moduleFallback) {
        merged[moduleKey] = {
          ...(typeof merged[moduleKey] === 'object' ? (merged[moduleKey] as object) : {}),
          ...moduleFallback,
        };
      }
    }

    return merged;
  }

  private loadCachedTranslations(lang: AppLanguage): Translations {
    let cachedData: Translations = {};

    try {
      const cached = localStorage.getItem(`${STORAGE_I18N_PREFIX}${lang}`);

      if (cached) {
        cachedData = JSON.parse(cached);
      }
    } catch {
      // Ignorar error de parseo de caché
    }

    return this.mergeModuleSources(cachedData, lang);
  }

  /**
   * Registra dinámicamente un módulo y su fuente/path de traducciones.
   * Evita quemar rutas o nombres de módulos específicos dentro del I18nService.
   *
   * @param moduleKey Clave bajo la cual se alojarán las traducciones (ej: 'changelog')
   * @param source Configuración de fuente con basePath y/o fallbackByLang
   */
  public registerModuleSource(
    moduleKey: string,
    source: ModuleI18nSource | Record<string, any> | string,
  ): void {
    let normalized: ModuleI18nSource;

    if (typeof source === 'string') {
      normalized = { basePath: source };
    } else if (
      source &&
      typeof source === 'object' &&
      ('basePath' in source || 'fallbackByLang' in source)
    ) {
      normalized = source as ModuleI18nSource;
    } else {
      normalized = { fallbackByLang: source as Record<string, any> };
    }

    this.moduleSources.set(moduleKey, normalized);

    const currentLang = this.currentLanguage();

    // Aplicar fallback inmediatamente si existe para evitar demoras visuales
    const fallback =
      normalized.fallbackByLang?.[currentLang] ||
      normalized.fallbackByLang?.[AppLanguage.SPANISH] ||
      normalized.fallbackByLang?.[AppLanguage.ENGLISH];

    if (fallback) {
      const current = { ...this.translations() };
      current[moduleKey] = {
        ...(typeof current[moduleKey] === 'object' ? (current[moduleKey] as object) : {}),
        ...fallback,
      };
      this.translations.set(current);
    }

    // Si tiene ruta HTTP, cargar la versión actualizada del módulo
    if (normalized.basePath) {
      this.fetchModuleTranslations(moduleKey, normalized.basePath, currentLang);
    }
  }

  /**
   * Carga asíncronamente las traducciones de un módulo específico desde su path.
   */
  private async fetchModuleTranslations(
    moduleKey: string,
    basePath: string,
    lang: AppLanguage,
  ): Promise<void> {
    try {
      const res = await fetch(`${basePath}/${lang}.json?v=${Date.now()}`);

      if (res.ok) {
        const data = await res.json();
        const current = { ...this.translations() };
        current[moduleKey] = data;
        this.translations.set(current);
      }
    } catch {
      // Usar fallback ya cargado silenciosamente
    }
  }

  public async fetchTranslations(lang: AppLanguage): Promise<void> {
    try {
      const mainPromise = fetch(`/data/i18n/${lang}.json?v=${Date.now()}`);

      // Descargar dinámicamente las traducciones de todos los módulos registrados
      const modulePromises = Array.from(this.moduleSources.entries()).map(async ([key, source]) => {
        if (source.basePath) {
          try {
            const res = await fetch(`${source.basePath}/${lang}.json?v=${Date.now()}`);

            if (res.ok) {
              return { key, data: await res.json() };
            }
          } catch {
            // fallback abajo
          }
        }

        const fallback =
          source.fallbackByLang?.[lang] ||
          source.fallbackByLang?.[AppLanguage.SPANISH] ||
          source.fallbackByLang?.[AppLanguage.ENGLISH];

        return { key, data: fallback };
      });

      const [mainRes, ...moduleResults] = await Promise.all([mainPromise, ...modulePromises]);

      let loadedTranslations: Translations = {};

      if (mainRes.ok) {
        loadedTranslations = (await mainRes.json()) as Translations;
      }

      for (const mod of moduleResults) {
        if (mod && mod.key && mod.data) {
          loadedTranslations[mod.key] = mod.data;
        }
      }

      const merged = this.mergeModuleSources(loadedTranslations, lang);
      this.translations.set(merged);

      try {
        localStorage.setItem(`${STORAGE_I18N_PREFIX}${lang}`, JSON.stringify(merged));
      } catch {
        // Ignorar error de cuota de localStorage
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

    // Cargar caché y fallbacks modulares de inmediato para el nuevo idioma
    const cached = this.loadCachedTranslations(lang);
    this.translations.set(cached);

    // Actualizar desde assets remotos
    this.fetchTranslations(lang);
  }

  public t(path: string, params?: Record<string, any>): string {
    return resolveTranslation(this.translations(), path, params);
  }

  public get<T = any>(path: string): T | undefined {
    if (!path) {
      return undefined;
    }

    const keys = path.split('.');
    let current: any = this.translations();

    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        return undefined;
      }
    }

    return current as T;
  }
}
