export interface BgmModeOption {
  value: string;
  label: string;
}

export const BGM_MODES: BgmModeOption[] = [
  { value: 'jamendo', label: 'Jamendo Music (Música libre de derechos)' },
  { value: 'freesound', label: 'Freesound (Descarga dinámica IA)' },
  { value: 'tone', label: 'Según tono automático' },
  { value: 'none', label: 'Sin música' },
  { value: 'random', label: 'Aleatoria (Local)' },
  { value: 'specific', label: 'Pista específica' },
];

export const FREESOUND_PRESET_NAMES = {
  CHILL_LOFI: 'Chill Lofi',
  DARK_AMBIENT: 'Dark Ambient',
  UPBEAT_POP: 'Upbeat Pop',
  EPIC_CINEMATIC: 'Epic Cinematic',
  ACOUSTIC_FOLK: 'Acoustic Folk',
  INSPIRING_CINEMATIC: 'Inspiring Cinematic',
  CYBERPUNK_SYNTHWAVE: 'Cyberpunk Synthwave',
  MYSTERY_SUSPENSE: 'Mystery & Suspense',
  CORPORATE_TECH: 'Corporate & Tech',
  JAZZ_LOUNGE: 'Jazz Lounge & Cafe',
  DOCUMENTARY_NATURE: 'Documentary & Nature',
  FOCUS_AMBIENT: 'Focus & Ambient',
  FUNKY_ENERGETIC: 'Funky & Energetic',
  SAD_EMOTIONAL: 'Sad & Emotional',
  HORROR_DARK_DRONE: 'Horror & Dark Drone',
} as const;

export type FreesoundPresetName =
  (typeof FREESOUND_PRESET_NAMES)[keyof typeof FREESOUND_PRESET_NAMES];

export const FREESOUND_PRESETS: string[] = Object.values(FREESOUND_PRESET_NAMES);

export const FREESOUND_QUERY_MAP: Record<string, string> = {
  [FREESOUND_PRESET_NAMES.CHILL_LOFI.toLowerCase()]: 'lofi beat ambient chill instrumental',
  [FREESOUND_PRESET_NAMES.DARK_AMBIENT.toLowerCase()]: 'dark ambient cinematic tension loop',
  [FREESOUND_PRESET_NAMES.UPBEAT_POP.toLowerCase()]:
    'happy upbeat pop dance upbeat energetic positive background music instrumental',
  [FREESOUND_PRESET_NAMES.EPIC_CINEMATIC.toLowerCase()]:
    'epic cinematic orchestral adventure music loop',
  [FREESOUND_PRESET_NAMES.ACOUSTIC_FOLK.toLowerCase()]:
    'acoustic guitar folk cheerful background music',
  [FREESOUND_PRESET_NAMES.INSPIRING_CINEMATIC.toLowerCase()]:
    'inspiring uplifting motivational cheerful happy background music loop',
  [FREESOUND_PRESET_NAMES.CYBERPUNK_SYNTHWAVE.toLowerCase()]:
    'synthwave cyberpunk electronic retro loop',
  [FREESOUND_PRESET_NAMES.MYSTERY_SUSPENSE.toLowerCase()]:
    'mystery suspense tension investigative background loop',
  [FREESOUND_PRESET_NAMES.CORPORATE_TECH.toLowerCase()]:
    'corporate tech modern upbeat ambient background loop',
  [FREESOUND_PRESET_NAMES.JAZZ_LOUNGE.toLowerCase()]: 'chill jazz lounge background instrumental',
  [FREESOUND_PRESET_NAMES.DOCUMENTARY_NATURE.toLowerCase()]:
    'documentary acoustic piano atmospheric nature background',
  [FREESOUND_PRESET_NAMES.FOCUS_AMBIENT.toLowerCase()]: 'focus calm ambient piano background music',
  [FREESOUND_PRESET_NAMES.FUNKY_ENERGETIC.toLowerCase()]:
    'funky energetic groove bass happy upbeat background music dance',
  [FREESOUND_PRESET_NAMES.SAD_EMOTIONAL.toLowerCase()]:
    'sad emotional piano cello cinematic background',
  [FREESOUND_PRESET_NAMES.HORROR_DARK_DRONE.toLowerCase()]:
    'scary horror dark creepy drone ambient loop',
};

/**
 * Resuelve el preset de música de fondo correspondiente según el tono del video.
 */
export function resolvePresetForTone(tone?: string): string {
  const t = (tone || '').toLowerCase().trim();

  if (t.includes('cyber') || t.includes('synth') || t.includes('futur')) {
    return FREESOUND_PRESET_NAMES.CYBERPUNK_SYNTHWAVE;
  }

  if (
    t.includes('misteri') ||
    t.includes('suspens') ||
    t.includes('detectiv') ||
    t.includes('investig')
  ) {
    return FREESOUND_PRESET_NAMES.MYSTERY_SUSPENSE;
  }

  if (
    t.includes('corporat') ||
    t.includes('negocio') ||
    t.includes('empres') ||
    t.includes('invers')
  ) {
    return FREESOUND_PRESET_NAMES.CORPORATE_TECH;
  }

  if (t.includes('jazz') || t.includes('cafe') || t.includes('lounge')) {
    return FREESOUND_PRESET_NAMES.JAZZ_LOUNGE;
  }

  if (t.includes('naturalez') || t.includes('documental') || t.includes('histor')) {
    return FREESOUND_PRESET_NAMES.DOCUMENTARY_NATURE;
  }

  if (t.includes('concentra') || t.includes('estudi') || t.includes('calma') || t.includes('paz')) {
    return FREESOUND_PRESET_NAMES.FOCUS_AMBIENT;
  }

  if (t.includes('funk') || t.includes('groove') || t.includes('ritmo') || t.includes('bailable')) {
    return FREESOUND_PRESET_NAMES.FUNKY_ENERGETIC;
  }

  if (t.includes('triste') || t.includes('emocion') || t.includes('melancol')) {
    return FREESOUND_PRESET_NAMES.SAD_EMOTIONAL;
  }

  if (t.includes('terror') || t.includes('miedo') || t.includes('horror') || t.includes('creepy')) {
    return FREESOUND_PRESET_NAMES.HORROR_DARK_DRONE;
  }

  if (t.includes('epic') || t.includes('batalla') || t.includes('hero')) {
    return FREESOUND_PRESET_NAMES.EPIC_CINEMATIC;
  }

  if (
    t.includes('happy') ||
    t.includes('alegre') ||
    t.includes('humor') ||
    t.includes('divert') ||
    t.includes('entreten') ||
    t.includes('dinámic') ||
    t.includes('dinamic') ||
    t.includes('educativ')
  ) {
    return FREESOUND_PRESET_NAMES.UPBEAT_POP;
  }

  if (t.includes('lofi') || t.includes('chill') || t.includes('relaj')) {
    return FREESOUND_PRESET_NAMES.CHILL_LOFI;
  }

  if (t.includes('acustico') || t.includes('acústico')) {
    return FREESOUND_PRESET_NAMES.ACOUSTIC_FOLK;
  }

  // Por defecto para shorts virales: música alegre y energética (Upbeat Pop)
  return FREESOUND_PRESET_NAMES.UPBEAT_POP;
}
