import { createImageService } from '../../services/image.factory';
import { jobRepository } from '../../db/repository';
import { createJobLogger } from '../../utils/logger';
import { cleanupJobTemp } from '../../utils/cleanup';
import { Guion } from '../../types/script.types';

export interface Step3Result {
  guion: Guion;
}

/**
 * PASO 3: Adquisición de B-Roll (Video/Imágenes)
 *
 * - Carga el guión y actualiza el estado del job a 'step3_broll'.
 * - Descarga un recurso visual (video vertical de Pexels o fallback a foto/Picsum) para cada escena.
 * - Registra la ruta local en la propiedad 'broll_path' de la escena.
 * - Guarda el guión actualizado y marca el estado del job como 'step3_done'.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep3Broll(
  jobId: string,
  guion: Guion
): Promise<Step3Result> {
  const log = createJobLogger(jobId, 'PASO-3');
  log.info('Iniciando adquisición de clips visuales (B-Roll)...');

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step3_broll');

  try {
    const imageService = createImageService();
    const escenasActualizadas = [...guion.escenas];

    // Procesamos secuencialmente para evitar saturar las APIs de stock/red
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];
      log.info(`[Escena ${escena.id}] Buscando B-Roll para: "${escena.descripcion_visual_broll.substring(0, 50)}..."`);

      const result = await imageService.getBroll(
        escena.descripcion_visual_broll,
        escena.id,
        jobId,
        escena.duracion_escena_segundos
      );

      log.info(`[Escena ${escena.id}] Recurso visual adquirido: (${result.type}) en ${result.file_path}`);

      escenasActualizadas[i] = {
        ...escena,
        broll_path: result.file_path,
        // Guardamos también de forma implícita el tipo para pasos posteriores de procesamiento
        // (por ejemplo si se requiere aplicar zoom a fotos o estirar videos)
        ...(result.type ? { broll_type: result.type } : {})
      } as any;
    }

    const guionActualizado: Guion = {
      ...guion,
      escenas: escenasActualizadas,
    };

    // Guardar el guión actualizado en base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step3_done');

    log.info('Paso 3 completado exitosamente ✓');

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 3 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 3] ${errMsg}`);
    await cleanupJobTemp(jobId);

    throw new Error(`[Paso 3 - Adquisición de B-Roll] ${errMsg}`);
  }
}
