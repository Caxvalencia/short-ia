import { i18nBackend } from '@i18n';
import { jobRepository } from '../../db/repository';
import { createLLMService } from '../../services/llm.factory';
import { metadataService } from '../../services/metadata.service';
import { Guion, JobRuntimeOptions, ScriptOptions } from '../../types/script.types';
import { cleanupJobTemp } from '../../utils/cleanup';
import { createJobLogger } from '../../utils/logger';

export interface Step1Result {
  guion: Guion;
}

/**
 * PASO 1: Generación y Estructuración del Guión
 *
 * - Llama al servicio LLM activo para generar el guión en JSON tipado
 * - Valida la estructura del guión (via Zod en el servicio)
 * - Persiste el guión en la base de datos
 * - Actualiza el estado del job
 *
 * Si falla, marca el job como 'failed', limpia temporales y lanza el error.
 */
export async function runStep1Script(
  jobId: string,
  topic: string,
  options?: ScriptOptions,
  runtimeOptions?: JobRuntimeOptions,
): Promise<Step1Result> {
  const log = createJobLogger(jobId, 'PASO-1');
  log.info(i18nBackend.t('pipeline.step1Start'));

  // Actualizar estado a "generando guión"
  jobRepository.updateStatus(jobId, 'step1_script');

  try {
    const llmService = createLLMService(runtimeOptions?.llm_provider);
    const guion = await llmService.generateScript(topic, { ...options, jobId });
    guion.options = runtimeOptions;

    // Validaciones adicionales de coherencia
    const totalDuration = guion.escenas.reduce(
      (acc: number, e: Guion['escenas'][number]) => acc + e.duracion_escena_segundos,
      0,
    );
    log.info(
      `Guión generado: ${guion.escenas.length} escenas, ${totalDuration}s de duración total`,
    );

    // Asignar IDs secuenciales si no están asignados correctamente
    guion.escenas = guion.escenas.map((escena: Guion['escenas'][number], index: number) => ({
      ...escena,
      id: index + 1,
    }));

    // Generar entregables de redes sociales síncronamente usando la LLM configurada para metadatos
    try {
      log.info('Generando entregables de redes sociales (YouTube, TikTok, Instagram, Facebook)...');
      const entregables = await metadataService.generateDeliverables(guion, topic);
      guion.entregables = entregables;
    } catch (metaErr) {
      log.warn(`Error no crítico al generar entregables: ${metaErr}`);
    }

    // Persistir en base de datos
    jobRepository.updateScript(jobId, guion);
    jobRepository.updateStatus(jobId, 'step1_done');

    log.info('Paso 1 completado exitosamente ✓');
    return { guion };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 1 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 1] ${errMsg}`);
    await cleanupJobTemp(jobId);

    throw new Error(`[Paso 1 - Generación de Guión] ${errMsg}`);
  }
}
