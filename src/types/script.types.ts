// =============================================================
// TIPOS CENTRALES — Short-IA
// Estructura estricta del JSON de guión y tipos del pipeline
// =============================================================

import { SubtitlePosition } from '../shared/subtitle.constants';
import { VideoAspectRatio } from '../shared/video.constants';

export { SubtitlePosition, VideoAspectRatio };

export interface EscenaMeta {
  duracion_estimada_segundos: number;
  tono: string;
  idioma?: string;
  plataforma?: string;
  audio_profile?: string;
  scene_context?: string;
  angulo_narrativo?: string;
  conclusion_clave?: string;
}

export interface EscenaBrollItem {
  id?: string;
  descripcion_visual_broll: string;
  broll_keywords?: string;
  duracion_segundos?: number;
  broll_path?: string;
  broll_type?: 'video' | 'image';
  broll_source?:
    | 'pexels'
    | 'pixabay'
    | 'picsum'
    | 'local'
    | 'gemini'
    | 'google-flow'
    | 'unsplash'
    | 'nasa'
    | 'coverr';
  broll_provider?: ImageProvider;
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
  // Campos enriquecidos por pasos posteriores del pipeline
  duracion_audio_real_ms?: number;
  audio_path?: string;
  broll_path?: string;
  broll_type?: 'video' | 'image';
  broll_source?:
    | 'pexels'
    | 'pixabay'
    | 'picsum'
    | 'local'
    | 'gemini'
    | 'google-flow'
    | 'unsplash'
    | 'nasa'
    | 'coverr';
  broll_provider?: ImageProvider;
  broll_preprocessed_path?: string;
  // Múltiples tomas visuales dentro de una misma escena
  brolls?: EscenaBrollItem[];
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
  options?: JobRuntimeOptions;
}

export interface VideoPresetOptions {
  aspect_ratio?: VideoAspectRatio;
  target_duration_seconds?: number;
  num_scenes?: number;
  clip_duration_seconds?: number;
}

export type BgmMode = 'none' | 'random' | 'tone' | 'specific' | 'freesound' | 'jamendo';

export interface BgmOptions {
  mode?: BgmMode;
  filename?: string;
  volume?: number;
}

export interface SubtitleStyleOptions {
  font_name?: string;
  font_size?: number;
  position?: SubtitlePosition;
  primary_color?: string;
  active_color?: string;
  outline_color?: string;
  outline_size?: number;
  uppercase?: boolean;
  words_per_block?: number;
}

export interface JobRuntimeOptions {
  llm_provider?: LLMProvider;
  llm_model?: string;
  tts_provider?: TTSProvider;
  tts_model?: string;
  image_provider?: ImageProvider;
  language?: string;
  tone?: string;
  video?: VideoPresetOptions;
  subtitle_style?: SubtitleStyleOptions;
  bgm?: BgmOptions;
  voice?: string;
  voice_instructions?: string;
  voice_style?: string;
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
  llm_provider?: string | null;
  tts_provider?: string | null;
  image_provider?: string | null;
  options_json?: JobRuntimeOptions | null;
  output_path: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCreateInput {
  topic: string;
  llm_provider?: LLMProvider;
  llm_model?: string;
  openrouter_model?: string;
  tts_provider?: TTSProvider;
  tts_model?: string;
  image_provider?: ImageProvider;
  language?: string;
  tone?: string;
  /** Nombre o ID de la voz para el proveedor de TTS activo */
  voice?: string;
  /** Instrucciones de entonación/acento en lenguaje natural para el Director's Notes */
  voice_instructions?: string;
  /** Audio Tag de Gemini TTS: estilo emocional inline (ej: excited, whispers, serious) */
  voice_style?: string;

  /** Si es true, el pipeline no se pausa en step1_done y corre los 6 pasos automáticamente */
  auto_mode?: boolean;
  aspect_ratio?: VideoAspectRatio;
  target_duration_seconds?: number;
  num_scenes?: number;
  clip_duration_seconds?: number;
  subtitle_style?: SubtitleStyleOptions;
  bgm?: BgmOptions;
  web_search?: boolean;
  feedback?: string;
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
  source?: Escena['broll_source'];
  keywords?: string;
}

export interface SubtitleResult {
  scene_id: number;
  srt_path: string;
  word_timestamps: WordTimestamp[];
}

// -------------------------
// Interfaces de servicios (contratos)
// -------------------------

export interface GenerateTextOptions {
  systemPrompt?: string;
  responseJson?: boolean;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  context?: any;
}

export interface ILLMService {
  generateScript(topic: string, options?: ScriptOptions): Promise<Guion>;
  generateText(prompt: string, options?: GenerateTextOptions): Promise<string>;
}

export interface ITTSService {
  generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
    voiceInstructions?: string,
    voiceStyle?: string,
    audioProfile?: string,
    sceneContext?: string,
    directorNotes?: string,
  ): Promise<AudioResult>;
}

export interface IImageService {
  getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: VideoAspectRatio,
    keywords?: string,
  ): Promise<BrollResult>;
}

export interface ScriptOptions {
  tone?: string;
  language?: string;
  platform?: string;
  target_duration_seconds?: number;
  num_scenes?: number;
  web_search?: boolean;
  jobId?: string;
  feedback?: string;
  llm_model?: string;
  openrouter_model?: string;
}

import { ImageProviderOption, LLMProviderOption, TTSProviderOption } from '../shared/app-constants';

// -------------------------
// Tipos de config de proveedores
// -------------------------

export type LLMProvider = `${LLMProviderOption}`;

export type TTSProvider = `${TTSProviderOption}`;

export type ImageProvider = `${ImageProviderOption}`;

export interface ProviderConfig {
  llm: LLMProvider;
  tts: TTSProvider;
  image: ImageProvider;
}
