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

export const MODELS_CATALOG = modelsData;
export const VOICES_CATALOG = voicesData;
