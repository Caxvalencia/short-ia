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
      i18nBackend.t('pipeline.step1GeneratedSummary', {
        scenes: guion.escenas.length,
        duration: totalDuration,
      }),
    );

    // Asignar IDs secuenciales si no están asignados correctamente
    guion.escenas = guion.escenas.map((escena: Guion['escenas'][number], index: number) => ({
      ...escena,
      id: index + 1,
    }));

    // Generar entregables de redes sociales síncronamente usando la LLM configurada para metadatos
    try {
      log.info(i18nBackend.t('pipeline.step1GeneratingDeliverables'));
      const entregables = await metadataService.generateDeliverables(guion, topic);
      guion.entregables = entregables;
    } catch (metaErr) {
      log.warn(i18nBackend.t('pipeline.step1DeliverablesError', { error: String(metaErr) }));
    }

    // Persistir en base de datos
    jobRepository.updateScript(jobId, guion);
    jobRepository.updateStatus(jobId, 'step1_done');

    log.info(i18nBackend.t('pipeline.stepSuccess', { step: 1 }));
    return { guion };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(i18nBackend.t('pipeline.stepFailed', { step: 1, error: errMsg }));

    jobRepository.markFailed(jobId, `[Paso 1] ${errMsg}`);
    await cleanupJobTemp(jobId);

    throw new Error(`[Paso 1 - Generación de Guión] ${errMsg}`);
  }
}
