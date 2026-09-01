import { ImageProviderOption, MODELS_CATALOG, VideoAspectRatio } from '@short-ia/shared';
import { I18nService } from '../services/i18n.service';
import { SelectOption } from './common.options';

export { VideoAspectRatio };

const IMAGE_PROVIDER_OPTIONS: SelectOption[] = [
  { key: ImageProviderOption.HYBRID, label: 'createJob.brollHybridOption' },
  { key: ImageProviderOption.GOOGLE_FLOW, label: 'Google Flow Bridge (Chrome Ext)' },
  { key: ImageProviderOption.GEMINI, label: 'createJob.brollGeminiOption' },
  { key: ImageProviderOption.PEXELS, label: 'Pexels Stock' },
  { key: ImageProviderOption.PIXABAY, label: 'Pixabay Stock' },
  { key: ImageProviderOption.UNSPLASH, label: 'createJob.brollUnsplashOption' },
  { key: ImageProviderOption.NASA, label: 'createJob.brollNasaOption' },
  { key: ImageProviderOption.COVERR, label: 'createJob.brollCoverrOption' },
  { key: ImageProviderOption.LOCAL, label: 'createJob.brollLocalOption' },
];

const ASPECT_RATIO_OPTIONS: SelectOption<VideoAspectRatio>[] = [
  { key: VideoAspectRatio.PORTRAIT, label: 'createJob.formatVertical' },
  { key: VideoAspectRatio.LANDSCAPE, label: 'createJob.formatHorizontal' },
  { key: VideoAspectRatio.SQUARE, label: 'createJob.formatSquare' },
];

export function getImageProviderOptions(i18n: I18nService): SelectOption[] {
  return [{ key: '', label: 'createJob.autoConfig' }, ...IMAGE_PROVIDER_OPTIONS].map(
    ({ key, label }) => ({ key, label: i18n.t(label) }),
  );
}

export function getSettingsImageProviderOptions(i18n: I18nService): SelectOption[] {
  return IMAGE_PROVIDER_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}

export function getGeminiImageModelOptions(): SelectOption[] {
  return MODELS_CATALOG.image.gemini.map((m) => ({
    key: m.id,
    label: m.description ? `${m.label} (${m.description})` : m.label,
  }));
}

export function getOpenAiImageModelOptions(): SelectOption[] {
  return MODELS_CATALOG.image.openai.map((m) => ({
    key: m.id,
    label: m.description ? `${m.label} (${m.description})` : m.label,
  }));
}

export function getAspectRatioOptions(i18n: I18nService): SelectOption[] {
  return ASPECT_RATIO_OPTIONS.map(({ key, label }) => ({ key, label: i18n.t(label) }));
}
