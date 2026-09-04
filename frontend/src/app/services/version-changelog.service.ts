import { computed, inject, Injectable, signal } from '@angular/core';
import { CHANGELOG_CATALOG, CHANGELOG_I18N, ChangelogReleaseMeta } from '@short-ia/shared';
import { ChangelogItem, ChangelogRelease } from '../models/changelog.models';
import { I18nService } from './i18n.service';

const STORAGE_LAST_SEEN_VERSION_KEY = 'shortia_last_seen_version';

interface ReleaseTranslationData {
  highlightTitle?: string;
  highlightSubtitle?: string;
  items?: ChangelogItem[];
}

@Injectable({
  providedIn: 'root',
})
export class VersionChangelogService {
  private i18n = inject(I18nService);

  // Fuente única de la verdad: changelog.json (limitado estrictamente a las últimas 3 versiones)
  private rawCatalog: ChangelogReleaseMeta[] = (CHANGELOG_CATALOG || []).slice(0, 3);

  public currentVersion = signal<string>(this.detectAppVersion());
  public selectedVersion = signal<string>(this.rawCatalog[0]?.version || '0.1.8');

  /**
   * Catálogo de releases reactivo: delega al I18nService como fuente de traducción
   * y se actualiza automáticamente al cambiar el idioma en la aplicación.
   */
  public releases = computed<ChangelogRelease[]>(() => {
    // Suscripción reactiva al cambio de traducciones del I18nService
    const _translations = this.i18n.translations();

    return this.rawCatalog.map((raw) => {
      const verKey = `v${raw.version.replace(/\./g, '_')}`;
      const relData = this.i18n.get<ReleaseTranslationData>(`changelog.releases.${verKey}`);

      return {
        version: raw.version,
        releaseDate: raw.releaseDate,
        isLatest: raw.isLatest,
        highlightTitle: relData?.highlightTitle || `Short-IA v${raw.version}`,
        highlightSubtitle: relData?.highlightSubtitle,
        items: relData?.items || [],
      };
    });
  });

  /**
   * Release actualmente seleccionado en el modal (reactivo al cambio de idioma y de pestaña).
   */
  public selectedRelease = computed<ChangelogRelease>(() => {
    const all = this.releases();
    const ver = this.selectedVersion();

    return all.find((r) => r.version === ver) || all[0];
  });

  constructor() {
    // Registra la fuente y el path de traducciones de este módulo al cargarse
    this.i18n.registerModuleSource('changelog', {
      basePath: '/data/i18n/changelog',
      fallbackByLang: CHANGELOG_I18N,
    });

    this.initElectronVersion();
  }

  /**
   * Intenta resolver la versión empaquetada desde Electron si está disponible.
   */
  private async initElectronVersion(): Promise<void> {
    try {
      const electronAPI = (window as any).electronAPI;

      if (electronAPI?.getVersion) {
        const ver = await electronAPI.getVersion();

        if (ver && typeof ver === 'string') {
          this.currentVersion.set(ver);
        }
      }
    } catch {
      // Ignorar fallback a versión estática
    }
  }

  private detectAppVersion(): string {
    return this.rawCatalog[0]?.version || '0.1.8';
  }

  /**
   * Obtiene la versión registrada como última vista por el usuario.
   */
  public getLastSeenVersion(): string | null {
    try {
      return localStorage.getItem(STORAGE_LAST_SEEN_VERSION_KEY);
    } catch {
      return null;
    }
  }

  /**
   * Actualiza la versión vista a la versión actual o a una específica.
   */
  public markVersionAsSeen(version?: string): void {
    const v = version || this.currentVersion();

    try {
      localStorage.setItem(STORAGE_LAST_SEEN_VERSION_KEY, v);
    } catch {
      // Fallback silencioso si localStorage no está disponible
    }
  }

  /**
   * Compara dos versiones semánticas (v1 vs v2).
   * Retorna:
   *   1  si v1 > v2
   *  -1  si v1 < v2
   *   0  si son iguales
   */
  public compareVersions(v1: string, v2: string): number {
    const clean1 = (v1 || '').replace(/^v/, '').trim();
    const clean2 = (v2 || '').replace(/^v/, '').trim();

    const parts1 = clean1.split('.').map((p) => parseInt(p, 10) || 0);
    const parts2 = clean2.split('.').map((p) => parseInt(p, 10) || 0);

    const maxLength = Math.max(parts1.length, parts2.length);

    for (let i = 0; i < maxLength; i++) {
      const num1 = parts1[i] || 0;
      const num2 = parts2[i] || 0;

      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }

    return 0;
  }

  /**
   * Determina si la modal debe abrirse automáticamente al arrancar.
   */
  public shouldShowOnStartup(hasCompletedOnboarding: boolean): boolean {
    if (!hasCompletedOnboarding) {
      return false;
    }

    const lastSeen = this.getLastSeenVersion();
    const current = this.currentVersion();

    if (!lastSeen) {
      this.markVersionAsSeen(current);

      return false;
    }

    return this.compareVersions(current, lastSeen) > 0;
  }

  /**
   * Lista las últimas versiones registradas (máximo 3).
   */
  public getReleases(): ChangelogRelease[] {
    return this.releases();
  }

  /**
   * Retorna la versión más reciente del registro de cambios.
   */
  public getLatestRelease(): ChangelogRelease {
    return this.releases()[0];
  }

  /**
   * Cambia la versión seleccionada para inspección visual.
   */
  public selectReleaseByVersion(version: string): void {
    this.selectedVersion.set(version);
  }
}
