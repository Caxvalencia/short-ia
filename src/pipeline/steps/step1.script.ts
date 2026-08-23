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
    const llmModel = options?.llm_model ?? runtimeOptions?.llm_model;
    const llmService = createLLMService(runtimeOptions?.llm_provider, llmModel);
    const script = await llmService.generateScript(topic, {
      ...options,
      llm_model: llmModel,
      jobId,
    });
    script.options = runtimeOptions;

    // Validaciones adicionales de coherencia
    const totalDuration = script.escenas.reduce(
      (acc: number, scene: Guion['escenas'][number]) => acc + scene.duracion_escena_segundos,
      0,
    );

    log.info(
      i18nBackend.t('pipeline.step1GeneratedSummary', {
        scenes: script.escenas.length,
        duration: totalDuration,
      }),
    );

    // Asignar IDs secuenciales si no están asignados correctamente
    script.escenas = script.escenas.map((scene: Guion['escenas'][number], index: number) => ({
      ...scene,
      id: index + 1,
    }));

    // Generar entregables de redes sociales síncronamente usando la LLM configurada para metadatos
    try {
      log.info(i18nBackend.t('pipeline.step1GeneratingDeliverables'));

      const deliverables = await metadataService.generateDeliverables(script, topic);
      script.entregables = deliverables;
    } catch (deliverablesError) {
      log.warn(
        i18nBackend.t('pipeline.step1DeliverablesError', { error: String(deliverablesError) }),
      );
    }

    // Persistir en base de datos
    jobRepository.updateScript(jobId, script);
    jobRepository.updateStatus(jobId, 'step1_done');

    log.info(i18nBackend.t('pipeline.stepSuccess', { step: 1 }));
    return { guion: script };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);

    log.error(i18nBackend.t('pipeline.stepFailed', { step: 1, error: errMsg }));

    jobRepository.markFailed(jobId, errMsg);
    await cleanupJobTemp(jobId);

    throw new Error(i18nBackend.t('pipeline.stepFailed', { step: 1, error: errMsg }));
  }
}
