import { BGM_MODES, FREESOUND_PRESETS } from '../models/bgm-constants';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

export const BGM_MODE_OPTIONS: SelectOption[] = [
  { key: 'jamendo', label: 'createJob.bgmJamendo' },
  { key: 'freesound', label: 'createJob.bgmFreesound' },
  { key: 'tone', label: 'createJob.bgmAutoTone' },
  { key: 'none', label: 'createJob.bgmNone' },
  { key: 'random', label: 'createJob.bgmRandom' },
  { key: 'specific', label: 'createJob.bgmSpecific' },
];

export function getBgmModeOptions(i18n: I18nService): SelectOption[] {
  return BGM_MODE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export { BGM_MODES, FREESOUND_PRESETS };
