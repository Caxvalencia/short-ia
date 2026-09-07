import fs from 'fs';
import path from 'path';
import { configService } from '../services/config.service';
import { FreesoundService } from '../services/freesound.service';
import { resolvePresetForTone } from '../shared/bgm-constants';
import {
  BgmOptions,
  JobCreateInput,
  JobRuntimeOptions,
  SubtitlePosition,
  SubtitleStyleOptions,
  VideoAspectRatio,
  VideoPresetOptions,
} from '../types/script.types';
import { getAppBaseDir, getTempDir } from './paths';

export { resolvePresetForTone };

export interface VideoDimensions {
  width: number;
  height: number;
}

function getSubtitleDefaults(): Required<SubtitleStyleOptions> {
  const conf = configService.getConfig();
  const rawPos = conf.DEFAULT_SUBTITLE_POSITION;
  const position =
    rawPos === SubtitlePosition.TOP ||
    rawPos === SubtitlePosition.CENTER ||
    rawPos === SubtitlePosition.BOTTOM
      ? (rawPos as SubtitlePosition)
      : SubtitlePosition.CENTER;

  return {
    font_name: conf.DEFAULT_SUBTITLE_FONT || 'Arial Black',
    font_size: conf.DEFAULT_SUBTITLE_SIZE || 150,
    position,
    primary_color: conf.DEFAULT_SUBTITLE_PRIMARY_COLOR || '#ffffff',
    active_color: conf.DEFAULT_SUBTITLE_ACTIVE_COLOR || '#ffff00',
    outline_color: '#000000',
    outline_size: 14,
    uppercase: conf.DEFAULT_SUBTITLE_UPPERCASE ?? true,
    words_per_block: conf.DEFAULT_SUBTITLE_WORDS_PER_BLOCK || 3,
  };
}

export function normalizeVideoOptions(input?: VideoPresetOptions): Required<VideoPresetOptions> {
  return {
    aspect_ratio: normalizeAspectRatio(input?.aspect_ratio),
    target_duration_seconds: clampInt(input?.target_duration_seconds, 15, 180, 40),
    num_scenes: clampInt(input?.num_scenes, 1, 20, 4),
    clip_duration_seconds: clampInt(input?.clip_duration_seconds, 2, 30, 10),
  };
}

export function normalizeRuntimeOptions(input: JobCreateInput): JobRuntimeOptions {
  return {
    llm_provider: input.llm_provider,
    llm_model: input.llm_model,
    tts_provider: input.tts_provider,
    tts_model: input.tts_model,
    image_provider: input.image_provider,
    language: input.language,
    tone: input.tone,
    video: normalizeVideoOptions({
      aspect_ratio: input.aspect_ratio,
      target_duration_seconds: input.target_duration_seconds,
      num_scenes: input.num_scenes,
      clip_duration_seconds: input.clip_duration_seconds,
    }),
    subtitle_style: normalizeSubtitleStyle(input.subtitle_style),
    bgm: normalizeBgmOptions(input.bgm),
    voice: input.voice,
    voice_instructions: input.voice_instructions,
    voice_style: input.voice_style,
  };
}

export function normalizeSubtitleStyle(
  input?: SubtitleStyleOptions,
): Required<SubtitleStyleOptions> {
  const defaults = getSubtitleDefaults();

  return {
    font_name: cleanString(input?.font_name) || defaults.font_name,
    font_size: clampInt(input?.font_size, 48, 280, defaults.font_size),
    position:
      input?.position === SubtitlePosition.TOP ||
      input?.position === SubtitlePosition.CENTER ||
      input?.position === SubtitlePosition.BOTTOM
        ? input.position
        : defaults.position,
    primary_color: normalizeHexColor(input?.primary_color, defaults.primary_color),
    active_color: normalizeHexColor(input?.active_color, defaults.active_color),
    outline_color: normalizeHexColor(input?.outline_color, defaults.outline_color),
    outline_size: clampInt(input?.outline_size, 0, 30, defaults.outline_size),
    uppercase: input?.uppercase ?? defaults.uppercase,
    words_per_block: clampInt(input?.words_per_block, 1, 6, defaults.words_per_block),
  };
}

const DEFAULT_BGM: Required<BgmOptions> = {
  get mode() {
    return (configService.getConfig().DEFAULT_BGM_MODE as any) || 'tone';
  },
  filename: '',

  get volume() {
    return configService.getConfig().BACKGROUND_MUSIC_VOLUME ?? 0.25;
  },
};

export function normalizeBgmOptions(input?: BgmOptions): Required<BgmOptions> {
  const mode =
    input?.mode === 'none' ||
    input?.mode === 'random' ||
    input?.mode === 'specific' ||
    input?.mode === 'tone' ||
    input?.mode === 'freesound'
      ? input.mode
      : DEFAULT_BGM.mode;

  return {
    mode,
    filename: cleanString(input?.filename) || DEFAULT_BGM.filename,
    volume: clampNumber(input?.volume, 0, 1, DEFAULT_BGM.volume),
  };
}

import { JamendoService } from '../services/jamendo.service';

export async function resolveBgmPath(
  jobId: string,
  tone: string | undefined,
  bgm: BgmOptions | undefined,
  tempDir = getTempDir(),
  forceRefresh = false,
): Promise<string | null> {
  const options = normalizeBgmOptions(bgm);

  if (options.mode === 'none') return null;

  // Slug de la pista para que cambios de preset o búsqueda tengan rutas de archivo independientes
  const trackSlug = (options.filename || tone || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .substring(0, 30);

  // 1. Caso Jamendo o URL directa de audio (ej. seleccionada desde el buscador interactivo)
  if (options.mode === 'jamendo' || (options.filename && options.filename.startsWith('http'))) {
    const jamendoService = new JamendoService();
    const outputPath = path.resolve(tempDir, jobId, `bgm_jamendo_${trackSlug}.mp3`);

    if (forceRefresh && fs.existsSync(outputPath)) {
      try {
        fs.unlinkSync(outputPath);
      } catch {}
    }

    if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
      return outputPath;
    }

    try {
      if (options.filename && options.filename.startsWith('http')) {
        return await jamendoService.downloadTrack(options.filename, outputPath, jobId);
      }

      // Si es término de búsqueda de Jamendo
      const tracks = await jamendoService.searchTracks(
        options.filename || tone || 'instrumental',
        5,
      );

      if (tracks.length > 0 && tracks[0].audio_preview_url) {
        return await jamendoService.downloadTrack(tracks[0].audio_preview_url, outputPath, jobId);
      }
    } catch {
      // Fallback a tono local
      return selectBgmPath(tone, { ...options, mode: 'tone' });
    }
  }

  // 2. Caso Freesound
  if (options.mode === 'freesound') {
    const freesoundService = new FreesoundService();
    const outputPath = path.resolve(tempDir, jobId, `bgm_freesound_${trackSlug}.mp3`);

    if (forceRefresh && fs.existsSync(outputPath)) {
      try {
        fs.unlinkSync(outputPath);
      } catch {}
    }

    if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
      return outputPath;
    }

    const customQuery =
      options.filename &&
      options.filename.trim() !== '' &&
      options.filename.toLowerCase() !== 'auto'
        ? options.filename
        : undefined;

    const downloaded = await freesoundService.downloadBgmByTone(
      tone ?? 'educativo',
      outputPath,
      jobId,
      customQuery,
    );

    if (downloaded) {
      return downloaded;
    }

    // Fallback a pista local según tono si Freesound no está configurado o no tiene resultados
    return selectBgmPath(tone, { ...options, mode: 'tone' });
  }

  return selectBgmPath(tone, options);
}

export function dimensionsForAspectRatio(aspectRatio?: VideoAspectRatio): VideoDimensions {
  switch (normalizeAspectRatio(aspectRatio)) {
    case VideoAspectRatio.LANDSCAPE:
      return { width: 1920, height: 1080 };
    case VideoAspectRatio.SQUARE:
      return { width: 1080, height: 1080 };
    case VideoAspectRatio.PORTRAIT:
    default:
      return { width: 1080, height: 1920 };
  }
}

export function selectBgmPath(
  tone: string | undefined,
  bgm: BgmOptions | undefined,
  resourcesDir = path.join(getAppBaseDir(), 'resources', 'bgm'),
): string | null {
  const options = normalizeBgmOptions(bgm);

  if (options.mode === 'none') {
    return null;
  }

  const files = listBgmFiles(resourcesDir);
  if (files.length === 0) {
    return null;
  }

  if (options.mode === 'specific' && options.filename) {
    const safeFilename = path.basename(options.filename);
    const found = files.find((file) => path.basename(file) === safeFilename);

    return found ?? null;
  }

  if (options.mode === 'random') {
    const index = Math.floor(Math.random() * files.length);

    return files[index] ?? null;
  }

  const lowerTone = (tone ?? 'educativo').toLowerCase();
  let preferred: string | null = null;

  if (
    lowerTone.includes('dram') ||
    lowerTone.includes('serio') ||
    lowerTone.includes('tension') ||
    lowerTone.includes('misterio')
  ) {
    preferred = 'dramatic.mp3';
  } else if (
    lowerTone.includes('happy') ||
    lowerTone.includes('energ') ||
    lowerTone.includes('divert') ||
    lowerTone.includes('alegre') ||
    lowerTone.includes('humor')
  ) {
    preferred = 'happy.mp3';
  } else if (
    lowerTone.includes('inspir') ||
    lowerTone.includes('motiv') ||
    lowerTone.includes('educat')
  ) {
    preferred = 'inspiring.mp3';
  }

  if (preferred) {
    const found = files.find((file) => path.basename(file) === preferred);

    if (found) {
      return found;
    }
  }

  // Si no hay preferencia específica de tono o el archivo no existe, seleccionar una pista aleatoria entre las disponibles
  const randomIndex = Math.floor(Math.random() * files.length);

  return files[randomIndex] ?? files[0] ?? null;
}

export function listBgmFiles(
  resourcesDir = path.join(getAppBaseDir(), 'resources', 'bgm'),
): string[] {
  if (!fs.existsSync(resourcesDir)) {
    return [];
  }

  return fs
    .readdirSync(resourcesDir)
    .filter((file) => file.toLowerCase().endsWith('.mp3'))
    .map((file) => path.join(resourcesDir, file))
    .sort();
}

export function hexToAssColor(hex: string): string {
  const normalized = normalizeHexColor(hex, '#ffffff').replace('#', '');
  const rr = normalized.slice(0, 2).toUpperCase();
  const gg = normalized.slice(2, 4).toUpperCase();
  const bb = normalized.slice(4, 6).toUpperCase();

  return `&H00${bb}${gg}${rr}`;
}

function normalizeAspectRatio(aspectRatio?: VideoAspectRatio): VideoAspectRatio {
  return aspectRatio === VideoAspectRatio.LANDSCAPE || aspectRatio === VideoAspectRatio.SQUARE
    ? aspectRatio
    : VideoAspectRatio.PORTRAIT;
}

function normalizeHexColor(value: string | undefined, fallback: string): string {
  if (!value) {
    return fallback;
  }

  const trimmed = value.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{6})$/);

  return match ? `#${match[1].toLowerCase()}` : fallback;
}

function cleanString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed || undefined;
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampNumber(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, value));
}
