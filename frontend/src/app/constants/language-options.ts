import { AppLanguage, VideoLanguage } from '@short-ia/shared';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

export const VIDEO_LANGUAGE_OPTIONS: SelectOption<VideoLanguage>[] = [
  { key: VideoLanguage.SPANISH, label: 'createJob.langEs' },
  { key: VideoLanguage.ENGLISH, label: 'createJob.langEn' },
  { key: VideoLanguage.PORTUGUESE, label: 'createJob.langPt' },
  { key: VideoLanguage.FRENCH, label: 'createJob.langFr' },
  { key: VideoLanguage.ITALIAN, label: 'createJob.langIt' },
  { key: VideoLanguage.GERMAN, label: 'createJob.langDe' },
];

export const APP_LANGUAGE_OPTIONS: SelectOption<AppLanguage>[] = [
  { key: AppLanguage.SPANISH, label: 'settings.preferences.langEs' },
  { key: AppLanguage.ENGLISH, label: 'settings.preferences.langEn' },
  { key: AppLanguage.PORTUGUESE, label: 'settings.preferences.langPt' },
];

export function getVideoLanguageOptions(i18n: I18nService): SelectOption[] {
  return VIDEO_LANGUAGE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getAppLanguageOptions(i18n: I18nService): SelectOption<AppLanguage>[] {
  return APP_LANGUAGE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}
