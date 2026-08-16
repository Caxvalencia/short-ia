import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { jobRepository } from '../../db/repository';
import { FFMpegService } from '../../services/ffmpeg.service';
import { Guion } from '../../types/script.types';
import { createJobLogger } from '../../utils/logger';
import { getTempDir } from '../../utils/paths';
import { dimensionsForAspectRatio } from '../../utils/render-options';

export interface Step5Result {
  guion: Guion;
}

/**
 * PASO 5: Pre-procesamiento de B-Roll
 *
 * - Carga el guión y actualiza el estado del job a 'step5_preprocess'.
 * - Formatea cada recurso B-roll individual para que tenga dimensiones verticales exactas,
 *   los FPS finales, carezca de audio y dure exactamente el tiempo de la escena.
 * - Registra la ruta final formateada en 'broll_preprocessed_path'.
 * - Guarda el guión enriquecido en DB y marca el job como 'step5_done'.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep5Preprocess(jobId: string, guion: Guion): Promise<Step5Result> {
  const log = createJobLogger(jobId, 'PASO-5');
  log.info(i18nBackend.t('pipeline.step5Start'));

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step5_preprocess');

  try {
    const dimensions = dimensionsForAspectRatio(guion.options?.video?.aspect_ratio);
    const ffmpegService = new FFMpegService(dimensions);
    const escenasActualizadas = [...guion.escenas];

    const tempDir = getTempDir();
    const preprocessDir = path.resolve(tempDir, jobId, 'preprocess');

    if (!fs.existsSync(preprocessDir)) {
      fs.mkdirSync(preprocessDir, { recursive: true });
    }

    // Procesamos de forma secuencial
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];

      const sceneDuration =
        escena.duracion_audio_real_ms && escena.duracion_audio_real_ms > 0
          ? escena.duracion_audio_real_ms / 1000
          : escena.duracion_escena_segundos;

      const outputClipPath = path.join(preprocessDir, `escena_${escena.id}.mp4`);

      // Verificar si tiene múltiples tomas definidas
      if (escena.brolls && escena.brolls.length > 1) {
        log.info(
          i18nBackend.t('pipeline.step5PreprocessingMultiTakes', {
            sceneId: escena.id,
            count: escena.brolls.length,
            duration: sceneDuration.toFixed(2),
          }),
        );

        const subClipPaths: string[] = [];
        const updatedBrolls = [...escena.brolls];

        // Calcular duración por toma respetando la duración total del audio
        const explicitSum = updatedBrolls.reduce((sum, b) => sum + (b.duracion_segundos || 0), 0);
        const hasExplicitTimes =
          explicitSum > 0 && Math.abs(explicitSum - sceneDuration) < sceneDuration * 0.1;

        for (let bIdx = 0; bIdx < updatedBrolls.length; bIdx++) {
          const brollItem = updatedBrolls[bIdx];
          const brollFilePath = brollItem.broll_path || escena.broll_path;

          if (!brollFilePath || !fs.existsSync(brollFilePath)) {
            throw new Error(
              i18nBackend.t('pipeline.step5MissingBrollTake', {
                takeIndex: bIdx + 1,
                sceneId: escena.id,
              }),
            );
          }

          let takeDuration = sceneDuration / updatedBrolls.length;
          if (hasExplicitTimes && brollItem.duracion_segundos) {
            takeDuration = (brollItem.duracion_segundos / explicitSum) * sceneDuration;
          }

          const subOutputPath = path.join(
            preprocessDir,
            `escena_${escena.id}_toma_${bIdx + 1}.mp4`,
          );

          const ext = path.extname(brollFilePath).toLowerCase();
          const isImage =
            brollItem.broll_type === 'image' ||
            ext === '.jpg' ||
            ext === '.jpeg' ||
            ext === '.png' ||
            ext === '.webp';

          if (fs.existsSync(subOutputPath)) {
            fs.unlinkSync(subOutputPath);
          }

          log.info(
            i18nBackend.t('pipeline.step5FormattingTake', {
              sceneId: escena.id,
              takeIndex: bIdx + 1,
              totalTakes: updatedBrolls.length,
              type: isImage ? 'Imagen' : 'Video',
              duration: takeDuration.toFixed(2),
              filename: path.basename(brollFilePath),
            }),
          );

          await ffmpegService.preprocessClip(
            brollFilePath,
            isImage,
            takeDuration,
            subOutputPath,
            jobId,
            escena.id * 10 + bIdx,
          );

          subClipPaths.push(subOutputPath);
          updatedBrolls[bIdx] = {
            ...brollItem,
            broll_preprocessed_path: subOutputPath,
            duracion_segundos: takeDuration,
          };
        }

        // Concatenar las sub-tomas en el clip consolidado de la escena
        if (fs.existsSync(outputClipPath)) {
          fs.unlinkSync(outputClipPath);
        }

        log.info(
          i18nBackend.t('pipeline.step5ConcatenatingTakes', {
            sceneId: escena.id,
            count: subClipPaths.length,
          }),
        );

        await ffmpegService.concatClips(subClipPaths, outputClipPath, jobId);

        escenasActualizadas[i] = {
          ...escena,
          brolls: updatedBrolls,
          broll_preprocessed_path: outputClipPath,
        };
      } else {
        // Escena estándar con un solo recurso visual
        if (!escena.broll_path) {
          throw new Error(i18nBackend.t('pipeline.step5MissingBroll', { sceneId: escena.id }));
        }

        // Determinar si es una imagen
        const ext = path.extname(escena.broll_path).toLowerCase();
        const isImage =
          (escena as any).broll_type === 'image' ||
          ext === '.jpg' ||
          ext === '.jpeg' ||
          ext === '.png' ||
          ext === '.webp';

        const canSkip =
          fs.existsSync(outputClipPath) &&
          fs.statSync(outputClipPath).size > 0 &&
          escena.broll_preprocessed_path === outputClipPath;

        if (canSkip) {
          log.info(
            i18nBackend.t('pipeline.step5ClipPreprocessed', {
              sceneId: escena.id,
              path: outputClipPath,
            }),
          );
        } else {
          if (fs.existsSync(outputClipPath)) {
            fs.unlinkSync(outputClipPath);
          }

          log.info(
            i18nBackend.t('pipeline.step5FormattingClip', {
              sceneId: escena.id,
              filename: path.basename(escena.broll_path),
            }),
          );

          await ffmpegService.preprocessClip(
            escena.broll_path,
            isImage,
            sceneDuration,
            outputClipPath,
            jobId,
            escena.id,
          );
        }

        escenasActualizadas[i] = {
          ...escena,
          broll_preprocessed_path: outputClipPath,
        };
      }
    }

    const guionActualizado: Guion = {
      ...guion,
      escenas: escenasActualizadas,
    };

    // Actualizar base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step5_done');

    log.info(i18nBackend.t('pipeline.stepSuccess', { step: 5 }));

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(i18nBackend.t('pipeline.stepFailed', { step: 5, error: errMsg }));

    jobRepository.markFailed(
      jobId,
      i18nBackend.t('pipeline.stepError', { step: 5, name: 'Pre-procesamiento', error: errMsg }),
    );

    throw new Error(
      i18nBackend.t('pipeline.stepError', {
        step: 5,
        name: 'Pre-procesamiento de Video',
        error: errMsg,
      }),
    );
  }
}
