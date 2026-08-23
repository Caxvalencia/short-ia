import { VOICES_CATALOG } from '@short-ia/shared';

export interface VoiceOption {
  value: string;
  label: string;
}

export interface VoiceStyleOption {
  value: string;
  label: string;
}

export const TTS_VOICES: VoiceOption[] = VOICES_CATALOG.gemini.map((voice) => ({
  value: voice.id,
  label: voice.label,
}));

export const TTS_STYLES: VoiceStyleOption[] = [
  { value: 'happy', label: 'Alegre / Feliz (happy)' },
  { value: 'excited', label: 'Entusiasmado (excited)' },
  { value: 'whispers', label: 'Susurrado (whispers)' },
  { value: 'shouting', label: 'Gritado (shouting)' },
  { value: 'very fast', label: 'Muy Rápido (very fast)' },
  { value: 'slow', label: 'Lento y pausado (slow)' },
  { value: 'serious', label: 'Serio y solemne (serious)' },
  { value: 'sad', label: 'Triste / Melancólico (sad)' },
  { value: 'poetic', label: 'Poético / Recital de Poemas' },
  { value: 'horror', label: 'Voz Grave de Terror' },
  { value: 'funny_female', label: 'Voz Graciosa Femenina' },
];
