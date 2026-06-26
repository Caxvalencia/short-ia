import { FFMpegService } from '../../services/ffmpeg.service';
import { jobRepository } from '../../db/repository';
import { createJobLogger } from '../../utils/logger';
import { cleanupJobTemp } from '../../utils/cleanup';
import { Guion } from '../../types/script.types';
import * as path from 'path';
import * as fs from 'fs';

export interface Step6Result {
  guion: Guion;
  output_path: string;
}

/**
 * PASO 6: Renderizado Final
 *
 * - Carga el guión y actualiza el estado del job a 'step6_render'.
 * - Une la narración de audio y los clips visuales preprocesados por cada escena.
 * - Concatenar todas las escenas individuales en una línea de tiempo continua.
 * - Quema los subtítulos consolidados en el video final aplicando estilos visuales.
 * - Mueve el archivo resultante a la carpeta definitiva 'output/' con el ID del Job.
 * - Registra la ruta en DB y cambia el estado a 'done'.
 * - Limpia los directorios y archivos temporales del Job.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep6Render(
  jobId: string,
  guion: Guion
): Promise<Step6Result> {
  const log = createJobLogger(jobId, 'PASO-6');
  log.info('Iniciando renderizado final del video vertical...');

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step6_render');

  const tempDir = process.env['TEMP_DIR'] ?? './temp';
  const outputDirConf = process.env['OUTPUT_DIR'] ?? './output';
  
  const brollPreprocessDir = path.resolve(tempDir, jobId, 'preprocess');
  const subtitlesDir = path.resolve(tempDir, jobId, 'subtitles');
  const finalOutputDir = path.resolve(outputDirConf);

  // Asegurar que el directorio de salida existe
  if (!fs.existsSync(finalOutputDir)) {
    fs.mkdirSync(finalOutputDir, { recursive: true });
  }

  const finalVideoPath = path.join(finalOutputDir, `${jobId}.mp4`);
  const consolidatedSrtPath = path.join(subtitlesDir, 'consolidado.srt');

  const assembledClips: string[] = [];

  try {
    const ffmpegService = new FFMpegService();
    const escenas = guion.escenas;

    // ── FASE 1: Ensamble Individual de Escenas (Video + Audio) ────
    log.info('Fase 1/3: Ensamblando pistas de audio y video por escena...');
    for (const escena of escenas) {
      if (!escena.broll_preprocessed_path || !escena.audio_path) {
        throw new Error(`Faltan recursos visuales o de audio en escena ${escena.id} para el render.`);
      }

      const sceneAssembledPath = path.join(brollPreprocessDir, `ensamblado_${escena.id}.mp4`);

      await ffmpegService.assembleScene(
        escena.broll_preprocessed_path,
        escena.audio_path,
        sceneAssembledPath,
        jobId
      );

      assembledClips.push(sceneAssembledPath);
    }

    // ── FASE 2: Concatenación de Escenas ───────────────────────────
    log.info('Fase 2/3: Concatenando escenas individuales...');
    const tempConcatenatedPath = path.join(brollPreprocessDir, 'consolidado_sin_sub.mp4');
    
    await ffmpegService.concatClips(
      assembledClips,
      tempConcatenatedPath,
      jobId
    );

    // ── FASE 3: Inyección de Subtítulos Quemados ───────────────────
    log.info('Fase 3/3: Quemando subtítulos consolidados en el video final...');
    if (!fs.existsSync(consolidatedSrtPath)) {
      throw new Error(`No se encontró el archivo de subtítulos consolidados en: ${consolidatedSrtPath}`);
    }

    await ffmpegService.burnSubtitles(
      tempConcatenatedPath,
      consolidatedSrtPath,
      finalVideoPath,
      jobId
    );

    // ── REGISTRO Y PERSISTENCIA ────────────────────────────────────
    // Actualizar base de datos
    jobRepository.markDone(jobId, finalVideoPath);

    log.info(`¡RENDER FINALIZADO EXITOSAMENTE! Video guardado en: ${finalVideoPath}`);

    // Limpiar archivos temporales del Job de forma segura
    log.info('Limpiando archivos temporales del Job...');
    await cleanupJobTemp(jobId);

    return {
      guion,
      output_path: finalVideoPath,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 6 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 6] ${errMsg}`);
    
    // Intentamos limpiar a pesar de fallas para no saturar disco
    await cleanupJobTemp(jobId);

    throw new Error(`[Paso 6 - Renderizado Final] ${errMsg}`);
  }
}
