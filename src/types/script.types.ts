// =============================================================
// TIPOS CENTRALES — Short-IA
// Estructura estricta del JSON de guión y tipos del pipeline
// =============================================================

export interface EscenaMeta {
  duracion_estimada_segundos: number;
  tono: string;
  idioma?: string;
  plataforma?: string;
}

export interface Escena {
  id: number;
  texto_voz: string;
  texto_pantalla: string;
  descripcion_visual_broll: string;
  duracion_escena_segundos: number;
  // Campos enriquecidos por pasos posteriores del pipeline
  duracion_audio_real_ms?: number;
  audio_path?: string;
  broll_path?: string;
  broll_preprocessed_path?: string;
  timestamps_srt?: string;
  timestamps_json?: WordTimestamp[];
}

export interface WordTimestamp {
  word: string;
  start: number; // segundos
  end: number; // segundos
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
}

// -------------------------
// Tipos del Pipeline / Jobs
// -------------------------

export type JobStatus =
  | 'pending'
  | 'step1_script'
  | 'step1_done'
  | 'step2_audio'
  | 'step2_done'
  | 'step3_broll'
  | 'step3_done'
  | 'step4_subtitles'
  | 'step4_done'
  | 'step5_preprocess'
  | 'step5_done'
  | 'step6_render'
  | 'done'
  | 'failed';

export interface Job {
  id: string;
  topic: string;
  status: JobStatus;
  script_json: Guion | null;
  output_path: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCreateInput {
  topic: string;
  llm_provider?: string;
  tts_provider?: string;
  image_provider?: string;
  language?: string;
  tone?: string;
  /** Nombre de voz de Gemini TTS (ej: Puck, Charon, Kore, Zephyr, etc.) */
  gemini_voice?: string;
  /** Instrucciones de entonación/acento en lenguaje natural para el Director's Notes */
  voice_instructions?: string;
  /** Audio Tag de Gemini TTS: estilo emocional inline (ej: excited, whispers, serious) */
  voice_style?: string;
  /** Si es true, el pipeline no se pausa en step1_done y corre los 6 pasos automáticamente */
  auto_mode?: boolean;
}

// -------------------------
// Tipos de resultado de servicios
// -------------------------

export interface AudioResult {
  scene_id: number;
  file_path: string;
  duration_ms: number;
}

export interface BrollResult {
  scene_id: number;
  file_path: string;
  type: 'video' | 'image';
}

export interface SubtitleResult {
  scene_id: number;
  srt_path: string;
  word_timestamps: WordTimestamp[];
}

// -------------------------
// Interfaces de servicios (contratos)
// -------------------------

export interface ILLMService {
  generateScript(topic: string, options?: ScriptOptions): Promise<Guion>;
}

export interface ITTSService {
  generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
    voiceInstructions?: string,
    voiceStyle?: string,
  ): Promise<AudioResult>;
}

export interface IImageService {
  getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
  ): Promise<BrollResult>;
}

export interface ScriptOptions {
  tone?: string;
  language?: string;
  platform?: string;
  target_duration_seconds?: number;
  num_scenes?: number;
}

// -------------------------
// Tipos de config de proveedores
// -------------------------

export type LLMProvider = 'openai' | 'gemini' | 'openrouter';
export type TTSProvider = 'elevenlabs' | 'gemini' | 'openai';
export type ImageProvider = 'gemini' | 'pexels';

export interface ProviderConfig {
  llm: LLMProvider;
  tts: TTSProvider;
  image: ImageProvider;
}
