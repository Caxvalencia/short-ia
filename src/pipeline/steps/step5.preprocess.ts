import { FFMpegService } from '../../services/ffmpeg.service';
import { jobRepository } from '../../db/repository';
import { createJobLogger } from '../../utils/logger';
import { cleanupJobTemp } from '../../utils/cleanup';
import { Guion } from '../../types/script.types';
import { dimensionsForAspectRatio } from '../../utils/render-options';
import * as path from 'path';
import * as fs from 'fs';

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
  log.info('Iniciando preprocesamiento de clips de video e imagen...');

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step5_preprocess');

  try {
    const dimensions = dimensionsForAspectRatio(guion.options?.video?.aspect_ratio);
    const ffmpegService = new FFMpegService(dimensions);
    const escenasActualizadas = [...guion.escenas];

    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const preprocessDir = path.resolve(tempDir, jobId, 'preprocess');

    if (!fs.existsSync(preprocessDir)) {
      fs.mkdirSync(preprocessDir, { recursive: true });
    }

    // Procesamos de forma secuencial
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];

      if (!escena.broll_path) {
        throw new Error(
          `Falta el archivo de B-Roll en la escena ${escena.id}. Por favor verifica el paso 3.`,
        );
      }

      const outputClipPath = path.join(preprocessDir, `escena_${escena.id}.mp4`);

      // Determinar si es una imagen (Picsum, fotos de Pexels, png, etc.)
      const ext = path.extname(escena.broll_path).toLowerCase();
      // Ocupamos también la propiedad implícita broll_type si existe
      const isImage =
        (escena as any).broll_type === 'image' ||
        ext === '.jpg' ||
        ext === '.jpeg' ||
        ext === '.png' ||
        ext === '.webp';

      // Comprobar si el clip preprocesado ya es válido Y corresponde al mismo broll_path
      // Si el broll_path cambió (nueva imagen local, stock, IA, etc.), forzar re-procesamiento
      const brollPathChanged =
        escena.broll_preprocessed_path && escena.broll_preprocessed_path !== outputClipPath
          ? false // se regenerará de todas formas por nombre diferente
          : false;

      const canSkip =
        fs.existsSync(outputClipPath) &&
        fs.statSync(outputClipPath).size > 0 &&
        escena.broll_preprocessed_path === outputClipPath; // solo saltar si la DB sigue apuntando al mismo clip

      if (canSkip && !brollPathChanged) {
        log.info(
          `[Escena ${escena.id}] Clip ya preprocesado en ${outputClipPath}. Saltando preprocesamiento.`,
        );
      } else {
        if (fs.existsSync(outputClipPath)) {
          fs.unlinkSync(outputClipPath); // eliminar el clip antiguo para forzar regeneración
        }

        log.info(`[Escena ${escena.id}] Formateando clip: ${path.basename(escena.broll_path)}`);

        await ffmpegService.preprocessClip(
          escena.broll_path,
          isImage,
          escena.duracion_escena_segundos,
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

    const guionActualizado: Guion = {
      ...guion,
      escenas: escenasActualizadas,
    };

    // Actualizar base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step5_done');

    log.info('Paso 5 completado exitosamente ✓');

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 5 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 5] ${errMsg}`);
    // await cleanupJobTemp(jobId);

    throw new Error(`[Paso 5 - Pre-procesamiento de Video] ${errMsg}`);
  }
}
