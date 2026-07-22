export interface VoiceOption {
  value: string;
  label: string;
}

export interface VoiceStyleOption {
  value: string;
  label: string;
}

export const TTS_VOICES: VoiceOption[] = [
  { value: 'Sadaltager', label: 'Sadaltager — Knowledgeable / Informativa' },
  { value: 'Zephyr', label: 'Zephyr — Bright / Clara' },
  { value: 'Kore', label: 'Kore — Firm / Firme' },
  { value: 'Aoede', label: 'Aoede — Breezy / Suave' },
  { value: 'Leda', label: 'Leda — Youthful / Juvenil' },
  { value: 'Pulcherrima', label: 'Pulcherrima — Forward / Enérgica' },
  { value: 'Puck', label: 'Puck — Upbeat / Dinámica' },
  { value: 'Charon', label: 'Charon — Informative / Informativa' },
  { value: 'Fenrir', label: 'Fenrir — Excitable / Intensa' },
  { value: 'Orus', label: 'Orus — Firm / Grave' },
  { value: 'Schedar', label: 'Schedar — Neutra' },
  { value: 'Gacrux', label: 'Gacrux — Mature / Madura' },
];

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
