import { SUBTITLE_FONTS, SUBTITLE_POSITIONS, SUBTITLE_SIZES } from '../models/subtitle-constants';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

export function getSubtitleFontOptions(i18n: I18nService): SelectOption[] {
  return SUBTITLE_FONTS.map(({ key, label }) => ({
    key,
    label: i18n.t(label),
  }));
}

export function getSubtitleSizeOptions(i18n: I18nService): SelectOption[] {
  return SUBTITLE_SIZES.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getSubtitlePositionOptions(i18n: I18nService): SelectOption[] {
  return SUBTITLE_POSITIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export { SUBTITLE_FONTS, SUBTITLE_POSITIONS, SUBTITLE_SIZES };
