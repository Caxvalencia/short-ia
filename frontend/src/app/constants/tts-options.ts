import { MODELS_CATALOG, Provider, VOICES_CATALOG } from '@short-ia/shared';
import { TTS_STYLES } from '../models/tts-constants';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

// ------------------
//  PROVIDER OPTIONS
// ------------------

export const TTS_PROVIDER_OPTIONS: SelectOption[] = [
  { key: Provider.GEMINI, label: 'Google Gemini TTS' },
  { key: Provider.ELEVENLABS, label: 'ElevenLabs' },
  { key: Provider.OPENAI, label: 'OpenAI Speech' },
];

export function getTtsProviderOptions(i18n: I18nService): SelectOption[] {
  return [{ key: '', label: i18n.t('createJob.autoConfig') }, ...TTS_PROVIDER_OPTIONS];
}

export function getSettingsTtsProviderOptions(): SelectOption[] {
  return TTS_PROVIDER_OPTIONS;
}

// ----------------
//  MODELS OPTIONS
// ----------------
export function getGeminiTtsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.gemini.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

export function getElevenLabsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.elevenlabs.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

export function getOpenAiTtsModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.tts.openai.map((m) => ({
    key: m.id,
    label: m.i18nKey ? i18n.t(m.i18nKey) : m.label,
  }));
}

// ----------------
//  VOICES OPTIONS
// ----------------
function getVoicesOptions(
  voiceByProvider: (typeof VOICES_CATALOG)[keyof typeof VOICES_CATALOG],
  i18n: I18nService,
) {
  return voiceByProvider.map((voice) => ({
    key: voice.id,
    label: voice.isDefault ? `${voice.label} (${i18n.t('createJob.defaultOption')})` : voice.label,
  }));
}

export function getElevenLabsVoiceOptions(i18n: I18nService): SelectOption[] {
  return getVoicesOptions(VOICES_CATALOG.elevenlabs, i18n);
}

export function getOpenAiTtsVoiceOptions(i18n: I18nService): SelectOption[] {
  return getVoicesOptions(VOICES_CATALOG.openai, i18n);
}

export function getGeminiVoiceOptions(i18n: I18nService): SelectOption[] {
  return getVoicesOptions(VOICES_CATALOG.gemini, i18n);
}

// ----------------
//  STYLES OPTIONS
// ----------------
export function getTtsStyleOptions(i18n: I18nService): SelectOption[] {
  return TTS_STYLES.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export { TTS_STYLES };
