export interface EscenaMeta {
  duracion_estimada_segundos: number;
  tono: string;
  idioma?: string;
  plataforma?: string;
}

export interface EscenaBrollItem {
  id?: string;
  descripcion_visual_broll: string;
  broll_keywords?: string;
  duracion_segundos?: number;
  broll_path?: string;
  broll_type?: 'video' | 'image';
  broll_source?: string;
  broll_provider?: string;
  broll_preprocessed_path?: string;
}

export interface Escena {
  id: number;
  texto_voz: string;
  texto_pantalla: string;
  texto_subtitulo?: string;
  director_notes?: string;
  emocion_predominante?: string;
  descripcion_visual_broll: string;
  broll_keywords?: string;
  duracion_escena_segundos: number;
  duracion_audio_real_ms?: number;
  audio_path?: string;
  broll_path?: string;
  broll_type?: 'video' | 'image';
  broll_source?: 'pexels' | 'pixabay' | 'picsum' | 'local' | 'gemini';
  broll_provider?: string;
  broll_preprocessed_path?: string;
  brolls?: EscenaBrollItem[];
  timestamps_srt?: string;
}

export interface EntregablePlataforma {
  titulo: string;
  descripcion: string;
  tags?: string[];
  hashtags?: string[];
}

export interface EntregablesRedes {
  youtube?: EntregablePlataforma;
  tiktok?: EntregablePlataforma;
  instagram?: EntregablePlataforma;
  facebook?: EntregablePlataforma;
}

export interface Guion {
  meta: EscenaMeta;
  escenas: Escena[];
  entregables?: EntregablesRedes;
  options?: any;
}

export interface Job {
  id: string;
  topic: string;
  status: string;
  error?: string | null;
  created_at: string;
  updated_at: string;
  script?: Guion | null;
  script_json?: Guion | null;
  output_path?: string | null;
  options_json?: any;
  options?: any;
}
