export interface BgmModeOption {
  value: string;
  label: string;
}

export const BGM_MODES: BgmModeOption[] = [
  { value: 'freesound', label: 'Freesound (Descarga dinámica IA)' },
  { value: 'tone', label: 'Según tono automático' },
  { value: 'none', label: 'Sin música' },
  { value: 'random', label: 'Aleatoria (Local)' },
  { value: 'specific', label: 'Pista específica' },
];

export const FREESOUND_PRESETS: string[] = [
  'Chill Lofi',
  'Dark Ambient',
  'Upbeat Pop',
  'Epic Cinematic',
  'Acoustic Folk',
  'Inspiring Cinematic',
  'Cyberpunk Synthwave',
  'Mystery & Suspense',
  'Corporate & Tech',
  'Jazz Lounge & Cafe',
  'Documentary & Nature',
  'Focus & Ambient',
  'Funky & Energetic',
  'Sad & Emotional',
  'Horror & Dark Drone',
];
