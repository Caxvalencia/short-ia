import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { jobRepository } from '../../db/repository';
import { FFMpegService } from '../../services/ffmpeg.service';
import { createTTSService } from '../../services/tts.factory';
import { Guion, TTSProvider } from '../../types/script.types';
import { createJobLogger } from '../../utils/logger';
import { getTempDir } from '../../utils/paths';
import { sanitizeSceneTexts } from '../../utils/validator';

export interface Step2Result {
  guion: Guion;
}

export interface Step2Options {
  tts_provider?: TTSProvider;
  tts_model?: string;
  voice?: string;
  voice_instructions?: string;
  voice_style?: string;
}

/**
 * PASO 2: Generación de Audio (Narración de Voz / TTS)
 *
 * - Carga el guión y actualiza el estado a 'step2_audio'.
 * - Genera el audio para cada escena secuencialmente usando el servicio de TTS activo.
 * - Mide la duración exacta de cada audio y aplica la validación del 15%.
 * - Si la duración real difiere más de un 15% de la planificada, reajusta la escena.
 * - Guarda los resultados en DB y actualiza el estado a 'step2_done'.
 * @param jobId - ID del Job
 * @param script - Objeto Guion del Paso 1
 * @param options - Opciones de configuración de TTS y voz
 */
export async function runStep2Audio(
  jobId: string,
  script: Guion,
  options?: Step2Options,
): Promise<Step2Result> {
  const log = createJobLogger(jobId, 'PASO-2');
  log.info(i18nBackend.t('pipeline.step2Start'));

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step2_audio');

  try {
    const ttsProvider = options?.tts_provider ?? script.options?.tts_provider;
    const ttsModel = options?.tts_model ?? script.options?.tts_model;
    const ttsService = createTTSService(ttsProvider, ttsModel);

    const selectedVoice = options?.voice ?? script.options?.voice;
    const escenasActualizadas = [...script.escenas];

    // Procesamos de forma secuencial para evitar rate-limits/concurrencia excesiva en la API de Gemini TTS
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];
      let audioResult;
      let audioPathCandidate = escena.audio_path;

      if (!audioPathCandidate) {
        const baseTemp = getTempDir();
        const expectedMp3 = path.resolve(baseTemp, jobId, 'audio', `scene_${escena.id}.mp3`);
        const legacyMp3 = path.resolve(baseTemp, jobId, 'audio', `escena_${escena.id}.mp3`);

        if (fs.existsSync(expectedMp3) && fs.statSync(expectedMp3).size > 0) {
          audioPathCandidate = expectedMp3;
        } else if (fs.existsSync(legacyMp3) && fs.statSync(legacyMp3).size > 0) {
          audioPathCandidate = legacyMp3;
        }
      }

      if (
        audioPathCandidate &&
        fs.existsSync(audioPathCandidate) &&
        fs.statSync(audioPathCandidate).size > 0
      ) {
        let realDurationMs = escena.duracion_audio_real_ms;

        try {
          const ffmpegService = new FFMpegService();
          const mediaDurationSec = await ffmpegService.getMediaDuration(audioPathCandidate);

          if (mediaDurationSec > 0) {
            realDurationMs = Math.round(mediaDurationSec * 1000);
          }
        } catch {
          // fallback a escena.duracion_audio_real_ms si falla ffprobe
        }

        if (realDurationMs && realDurationMs > 0) {
          log.info(
            i18nBackend.t('pipeline.step2AudioCached', {
              sceneId: escena.id,
              path: audioPathCandidate,
            }),
          );
          audioResult = {
            duration_ms: realDurationMs,
            file_path: audioPathCandidate,
          };
        }
      }

      if (!audioResult) {
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 1500));
        }

        audioResult = await ttsService.generateAudio(
          escena.texto_voz,
          escena.id,
          jobId,
          selectedVoice,
          options?.voice_instructions,
          options?.voice_style,
          script.meta.audio_profile,
          script.meta.scene_context,
          escena.director_notes,
        );
      }

      const durationRealSeconds = audioResult.duration_ms / 1000;
      const durationPlanificadaSeconds = escena.duracion_escena_segundos;
      const diferenciaPorcentual =
        Math.abs(durationRealSeconds - durationPlanificadaSeconds) / durationPlanificadaSeconds;

      log.info(
        i18nBackend.t('pipeline.step2SceneDuration', {
          sceneId: escena.id,
          plan: durationPlanificadaSeconds,
          real: durationRealSeconds.toFixed(2),
        }),
      );

      const diferenciaAbsoluta = Math.abs(durationRealSeconds - durationPlanificadaSeconds);
      const nuevaDuracion = durationRealSeconds;

      // Tolerancia: variaciones de <= 1.5s se consideran cadencia natural de habla.
      // Solo advertimos si supera tanto el 25% de desviación como 1.5s absolutos.
      if (diferenciaPorcentual > 0.25 && diferenciaAbsoluta > 1.5) {
        log.warn(
          i18nBackend.t('pipeline.step2VoiceCadence', {
            sceneId: escena.id,
            diff: diferenciaAbsoluta.toFixed(2),
            duration: durationRealSeconds.toFixed(2),
          }),
        );
      } else {
        log.info(
          i18nBackend.t('pipeline.step2VoiceCadence', {
            sceneId: escena.id,
            diff: diferenciaAbsoluta.toFixed(2),
            duration: durationRealSeconds.toFixed(2),
          }),
        );
      }

      const sanitized = sanitizeSceneTexts(escena);

      escenasActualizadas[i] = {
        ...sanitized,
        duracion_audio_real_ms: audioResult.duration_ms,
        audio_path: audioResult.file_path,
        duracion_escena_segundos: nuevaDuracion,
      };
    }

    // Calcular nueva duración total
    const nuevaDuracionTotal = escenasActualizadas.reduce(
      (acc, e) => acc + e.duracion_escena_segundos,
      0,
    );
    const guionActualizado: Guion = {
      ...script,
      meta: {
        ...script.meta,
        duracion_estimada_segundos: nuevaDuracionTotal,
      },
      escenas: escenasActualizadas,
    };

    // Actualizar el script en la base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step2_done');

    log.info(
      i18nBackend.t('pipeline.step2VideoDuration', {
        duration: nuevaDuracionTotal.toFixed(2),
      }),
    );

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(i18nBackend.t('pipeline.stepFailed', { step: 2, error: errMsg }));

    jobRepository.markFailed(
      jobId,
      i18nBackend.t('pipeline.stepError', { step: 2, name: 'Audio', error: errMsg }),
    );

    throw new Error(
      i18nBackend.t('pipeline.stepError', { step: 2, name: 'Generación de Audio', error: errMsg }),
    );
  }
}
