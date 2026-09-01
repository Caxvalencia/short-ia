import { LLMProviderOption, MODELS_CATALOG, OpenRouterTextModel } from '@short-ia/shared';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

export const PRESET_OPENROUTER_MODELS: string[] = MODELS_CATALOG.llm.openrouter.map((m) => m.id);

export const TONE_OPTIONS: SelectOption[] = [
  { key: 'entretenido', label: 'createJob.toneEntertainment' },
  { key: 'educativo y dinámico', label: 'createJob.toneEducational' },
  { key: 'motivacional', label: 'createJob.toneMotivational' },
  { key: 'dramático', label: 'createJob.toneDramatic' },
  { key: 'humorístico', label: 'createJob.toneHumorous' },
  { key: 'misterioso', label: 'createJob.toneMystery' },
  { key: 'informativo', label: 'createJob.toneInformative' },
];

export const LLM_PROVIDER_OPTIONS: SelectOption[] = [
  { key: LLMProviderOption.GEMINI, label: 'Google Gemini (API)' },
  { key: LLMProviderOption.OPENAI, label: 'OpenAI (API)' },
  { key: LLMProviderOption.OPENROUTER, label: 'OpenRouter (API)' },
  { key: LLMProviderOption.GEMINI_WEB, label: 'Google Gemini (Chrome Ext)' },
  { key: LLMProviderOption.CHATGPT_WEB, label: 'ChatGPT (Chrome Ext)' },
];

export function getToneOptions(i18n: I18nService): SelectOption[] {
  return TONE_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getLlmProviderOptions(i18n: I18nService): SelectOption[] {
  return [{ key: '', label: i18n.t('createJob.autoConfig') }, ...LLM_PROVIDER_OPTIONS];
}

export function getSettingsLlmProviderOptions(): SelectOption[] {
  return LLM_PROVIDER_OPTIONS;
}

export function getGeminiModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.gemini.map((model) => ({
    key: model.id,
    label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
  }));
}

export function getOpenAIModelOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openai.map((model) => ({
    key: model.id,
    label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
  }));
}

export function getOpenRouterPresetOptions(i18n: I18nService): SelectOption[] {
  return MODELS_CATALOG.llm.openrouter.map((model) => {
    if (!model.id || model.id === OpenRouterTextModel.CUSTOM) {
      return {
        key: model.id,
        label: model.i18nKey ? i18n.t(model.i18nKey) : model.label,
      };
    }

    return {
      key: model.id,
      label: model.i18nKey ? `${model.label} (${i18n.t(model.i18nKey)})` : model.label,
    };
  });
}
