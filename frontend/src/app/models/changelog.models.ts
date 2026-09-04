export type ChangelogItemType = 'feature' | 'improvement' | 'fix';

export interface ChangelogItem {
  type: ChangelogItemType;
  title: string;
  description: string;
  badgeText?: string;
}

export interface ChangelogRelease {
  version: string;
  releaseDate: string;
  highlightTitle: string;
  highlightSubtitle?: string;
  isLatest?: boolean;
  items: ChangelogItem[];
}
