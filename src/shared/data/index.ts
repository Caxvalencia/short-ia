import changelogData from './changelog.json';
import changelogEn from './i18n/changelog/en.json';
import changelogEs from './i18n/changelog/es.json';
import changelogPt from './i18n/changelog/pt.json';
import modelsData from './models.json';
import voicesData from './voices.json';

export interface ModelCatalogItem {
  id: string;
  label: string;
  i18nKey?: string;
  description?: string;
  isRecommended?: boolean;
  isDefault?: boolean;
}

export interface VoiceCatalogItem {
  id: string;
  name?: string;
  label: string;
  description?: string;
  isDefault?: boolean;
}

export interface ChangelogReleaseMeta {
  version: string;
  releaseDate: string;
  isLatest?: boolean;
}

export const MODELS_CATALOG = modelsData;
export const VOICES_CATALOG = voicesData;
export const CHANGELOG_CATALOG: ChangelogReleaseMeta[] = changelogData as ChangelogReleaseMeta[];

export const CHANGELOG_I18N: Record<string, any> = {
  es: changelogEs,
  en: changelogEn,
  pt: changelogPt,
};
