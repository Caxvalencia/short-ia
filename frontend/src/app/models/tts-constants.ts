import { VOICES_CATALOG } from '@short-ia/shared';

export interface VoiceOption {
  value: string;
  label: string;
}

interface Option {
  key: string;
  label: string;
}

export const TTS_VOICES: VoiceOption[] = VOICES_CATALOG.gemini.map((voice) => ({
  value: voice.id,
  label: voice.label,
}));

export const TTS_STYLES: Option[] = [
  { key: '', label: 'createJob.ttsStyleNormal' },
  { key: 'happy', label: 'createJob.ttsStyleHappy' },
  { key: 'excited', label: 'createJob.ttsStyleExcited' },
  { key: 'whispers', label: 'createJob.ttsStyleWhispers' },
  { key: 'shouting', label: 'createJob.ttsStyleShouting' },
  { key: 'very fast', label: 'createJob.ttsStyleVeryFast' },
  { key: 'slow', label: 'createJob.ttsStyleSlow' },
  { key: 'serious', label: 'createJob.ttsStyleSerious' },
  { key: 'sad', label: 'createJob.ttsStyleSad' },
  { key: 'poetic', label: 'createJob.ttsStylePoetic' },
  { key: 'horror', label: 'createJob.ttsStyleHorror' },
  { key: 'funny_female', label: 'createJob.ttsStyleFunnyFemale' },
];
