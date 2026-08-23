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
  { value: 'Puck', label: 'Puck — Upbeat / Dinámica' },
  { value: 'Charon', label: 'Charon — Informative / Informativa' },
  { value: 'Kore', label: 'Kore — Firm / Firme' },
  { value: 'Fenrir', label: 'Fenrir — Excitable / Intensa' },
  { value: 'Aoede', label: 'Aoede — Breezy / Suave' },
  { value: 'Leda', label: 'Leda — Youthful / Juvenil' },
  { value: 'Orus', label: 'Orus — Firm / Grave' },
  { value: 'Pulcherrima', label: 'Pulcherrima — Forward / Enérgica' },
  { value: 'Schedar', label: 'Schedar — Even / Neutra' },
  { value: 'Gacrux', label: 'Gacrux — Mature / Madura' },
  { value: 'Achernar', label: 'Achernar — Soft / Cálida' },
  { value: 'Achird', label: 'Achird — Friendly / Amigable' },
  { value: 'Algenib', label: 'Algenib — Resonant / Resonante' },
  { value: 'Algieba', label: 'Algieba — Smooth / Fluida' },
  { value: 'Alnilam', label: 'Alnilam — Authoritative / Autoritaria' },
  { value: 'Autonoe', label: 'Autonoe — Gentle / Suave' },
  { value: 'Callirrhoe', label: 'Callirrhoe — Melodic / Melódica' },
  { value: 'Despina', label: 'Despina — Clear / Precisa' },
  { value: 'Enceladus', label: 'Enceladus — Deep / Profunda' },
  { value: 'Erinome', label: 'Erinome — Narrative / Narrativa' },
  { value: 'Iapetus', label: 'Iapetus — Serious / Solemne' },
  { value: 'Laomedeia', label: 'Laomedeia — Elegant / Elegante' },
  { value: 'Rasalgethi', label: 'Rasalgethi — Bold / Firme' },
  { value: 'Sadachbia', label: 'Sadachbia — Calm / Tranquila' },
  { value: 'Sulafat', label: 'Sulafat — Warm / Acogedora' },
  { value: 'Umbriel', label: 'Umbriel — Expressive / Expresiva' },
  { value: 'Vindemiatrix', label: 'Vindemiatrix — Bright / Luminosa' },
  { value: 'Zubenelgenubi', label: 'Zubenelgenubi — Rich / Envolvente' },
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
