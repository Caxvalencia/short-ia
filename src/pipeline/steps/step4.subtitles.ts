import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { jobRepository } from '../../db/repository';
import { FFMpegService } from '../../services/ffmpeg.service';
import { WhisperService } from '../../services/whisper.service';
import { Guion, SubtitleStyleOptions } from '../../types/script.types';
import { createJobLogger } from '../../utils/logger';
import { getTempDir } from '../../utils/paths';
import { normalizeSubtitleStyle } from '../../utils/render-options';
import { sanitizeSceneTexts } from '../../utils/validator';

export interface Step4Result {
  guion: Guion;
  consolidated_srt_path: string;
  consolidated_ass_path: string;
}

export interface Step4Options {
  subtitle_style?: SubtitleStyleOptions;
}

/**
 * PASO 4: Generación de Subtítulos con Timestamps
 *
 * - Carga el guión y actualiza el estado del job a 'step4_subtitles'.
 * - Genera timestamps a nivel de palabra para cada escena (Whisper o Alineación Heurística).
 * - Crea un archivo SRT individual para cada escena.
 * - Consolida un archivo SRT único para todo el video aplicando los offsets de tiempo acumulativos.
 * - Guarda el guión enriquecido en DB y marca el job como 'step4_done'.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep4Subtitles(
  jobId: string,
  guion: Guion,
  options?: Step4Options,
): Promise<Step4Result> {
  const log = createJobLogger(jobId, 'PASO-4');
  log.info(i18nBackend.t('pipeline.step3Start'));

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step4_subtitles');

  try {
    const whisperService = new WhisperService();
    const escenasActualizadas = [...guion.escenas];

    // 1. Generar subtítulos individuales por escena
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];

      if (!escena.audio_path || !escena.duracion_audio_real_ms) {
        throw new Error(i18nBackend.t('pipeline.step4MissingAudio', { sceneId: escena.id }));
      }

      let result;
      const hasStaleBracketTags = escena.timestamps_json?.some(
        (w) => w.word.includes('[') || w.word.includes(']'),
      );

      if (
        escena.timestamps_srt &&
        fs.existsSync(escena.timestamps_srt) &&
        fs.statSync(escena.timestamps_srt).size > 0 &&
        escena.timestamps_json &&
        !hasStaleBracketTags
      ) {
        log.info(
          i18nBackend.t('pipeline.step4SubtitlesExist', {
            sceneId: escena.id,
            path: escena.timestamps_srt,
          }),
        );
        result = {
          srt_path: escena.timestamps_srt,
          word_timestamps: escena.timestamps_json,
        };
      } else {
        if (hasStaleBracketTags) {
          log.warn(i18nBackend.t('pipeline.step4SubtitlesOutdated', { sceneId: escena.id }));
        }

        const sanitized = sanitizeSceneTexts(escena);
        const textoLimpio = sanitized.texto_subtitulo || '';

        let audioDurationMs = escena.duracion_audio_real_ms;

        try {
          const ffmpegService = new FFMpegService();
          const mediaDurationSec = await ffmpegService.getMediaDuration(escena.audio_path);

          if (mediaDurationSec > 0) {
            audioDurationMs = Math.round(mediaDurationSec * 1000);
          }
        } catch {
          // fallback silencioso
        }

        result = await whisperService.generateSubtitles(
          textoLimpio,
          escena.audio_path,
          audioDurationMs,
          escena.id,
          jobId,
        );

        escenasActualizadas[i] = {
          ...escena,
          duracion_audio_real_ms: audioDurationMs,
          duracion_escena_segundos: audioDurationMs / 1000,
          timestamps_srt: result.srt_path,
          timestamps_json: result.word_timestamps,
        };
      }
    }

    // 2. Consolidar los archivos SRT y ASS globales del video con offsets
    log.info(i18nBackend.t('pipeline.step4Consolidating'));
    const tempDir = getTempDir();
    const subtitleDir = path.resolve(tempDir, jobId, 'subtitles');
    const consolidatedSrtPath = path.join(subtitleDir, 'consolidated.srt');
    const consolidatedAssPath = path.join(subtitleDir, 'consolidated.ass');
    const subtitleStyle = normalizeSubtitleStyle(
      options?.subtitle_style ?? guion.options?.subtitle_style,
    );

    let consolidatedSrtContent = '';
    let consolidatedAssContent = whisperService.getASSHeader(
      subtitleStyle.font_name,
      subtitleStyle.font_size,
      subtitleStyle.position,
      subtitleStyle,
    );
    let timeOffsetSec = 0;
    let blockIndexGlobal = 1;

    for (const escena of escenasActualizadas) {
      const words = escena.timestamps_json ?? [];

      // A. Generar contenido SRT consolidado (agrupado en bloques de 3 palabras)
      const wordsPerBlock = subtitleStyle.words_per_block;
      for (let i = 0; i < words.length; i += wordsPerBlock) {
        const chunk = words.slice(i, i + wordsPerBlock);

        if (chunk.length === 0) {
          continue;
        }

        // Sumar offset
        const start = chunk[0].start + timeOffsetSec;
        const end = chunk[chunk.length - 1].end + timeOffsetSec;
        const text = chunk.map((w) => w.word).join(' ');

        // Formatear tiempos del SRT
        const formatTime = (sec: number) => {
          const hrs = Math.floor(sec / 3600);
          const mins = Math.floor((sec - hrs * 3600) / 60);
          const secs = Math.floor(sec - hrs * 3600 - mins * 60);
          const ms = Math.round((sec - Math.floor(sec)) * 1000);
          const pad = (n: number, s: number) => n.toString().padStart(s, '0');

          return `${pad(hrs, 2)}:${pad(mins, 2)}:${pad(secs, 2)},${pad(ms, 3)}`;
        };

        consolidatedSrtContent += `${blockIndexGlobal}\n`;
        consolidatedSrtContent += `${formatTime(start)} --> ${formatTime(end)}\n`;
        consolidatedSrtContent += `${text}\n\n`;

        blockIndexGlobal++;
      }

      // B. Generar contenido ASS consolidado (resaltado dinámico de palabra activa)
      consolidatedAssContent += whisperService.generateASSEvents(
        words,
        timeOffsetSec,
        subtitleStyle,
      );

      // Incrementar el offset para la siguiente escena
      timeOffsetSec += (escena.duracion_audio_real_ms ?? 0) / 1000;
    }

    // Escribir los consolidados en disco
    await fs.promises.writeFile(consolidatedSrtPath, consolidatedSrtContent, 'utf-8');
    await fs.promises.writeFile(consolidatedAssPath, consolidatedAssContent, 'utf-8');
    log.info(i18nBackend.t('pipeline.step4ConsolidatedSrt', { path: consolidatedSrtPath }));
    log.info(i18nBackend.t('pipeline.step4ConsolidatedAss', { path: consolidatedAssPath }));

    const guionActualizado: Guion = {
      ...guion,
      options: {
        ...guion.options,
        subtitle_style: subtitleStyle,
      },
      escenas: escenasActualizadas,
    };

    // Actualizar base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step4_done');

    log.info(i18nBackend.t('pipeline.stepSuccess', { step: 4 }));

    return {
      guion: guionActualizado,
      consolidated_srt_path: consolidatedSrtPath,
      consolidated_ass_path: consolidatedAssPath,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(i18nBackend.t('pipeline.stepFailed', { step: 4, error: errMsg }));

    jobRepository.markFailed(
      jobId,
      i18nBackend.t('pipeline.stepError', { step: 4, name: 'Subtítulos', error: errMsg }),
    );

    throw new Error(
      i18nBackend.t('pipeline.stepError', {
        step: 4,
        name: 'Generación de Subtítulos',
        error: errMsg,
      }),
    );
  }
}
