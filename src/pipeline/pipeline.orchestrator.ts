import { runStep1Script } from './steps/step1.script';
import { runStep2Audio } from './steps/step2.audio';
import { runStep3Broll } from './steps/step3.broll';
import { runStep4Subtitles } from './steps/step4.subtitles';
import { runStep5Preprocess } from './steps/step5.preprocess';
import { runStep6Render } from './steps/step6.render';
import { jobRepository } from '../db/repository';
import { createJobLogger } from '../utils/logger';
import { cleanupJobTemp } from '../utils/cleanup';
import { JobCreateInput, Guion } from '../types/script.types';
import type { Job } from '../types/script.types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Orquestador principal del pipeline de generación de video.
 *
 * Ejecuta cada paso en secuencia. Si un paso falla, se detiene,
 * limpia los archivos temporales y marca el job como fallido.
 */
export class PipelineOrchestrator {
  /**
   * Crea un nuevo job en la base de datos y lo devuelve.
   */
  createJob(input: JobCreateInput): Job {
    const id = uuidv4();
    return jobRepository.create(id, input);
  }

  /**
   * Ejecuta el Paso 1 del pipeline: genera el guión con IA.
   * Al finalizar, deja el job en estado 'step1_done' y se detiene,
   * esperando que el usuario confirme (y opcionalmente edite) el guión
   * a través del endpoint POST /api/jobs/:id/continue.
   */
  async run(
    jobId: string,
    topic: string,
    options?: JobCreateInput,
  ): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(`=== Iniciando pipeline para job: ${jobId} ===`);
    log.info(`Tema: "${topic}"`);

    try {
      const { guion } = await runStep1Script(jobId, topic, {
        tone: options?.tone,
        language: options?.language,
      });
      log.info(
        `✓ Paso 1 completado — ${guion.escenas.length} escenas generadas`,
      );
      if (options?.auto_mode) {
        log.info(
          'Modo automático activo: Reanudando automáticamente con los pasos 2 al 6...',
        );
        await this.resume(jobId, guion, options);
      } else {
        log.info(
          'Pipeline pausado en step1_done — esperando confirmación del usuario.',
        );
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      log.error(`Pipeline fallido en Paso 1: ${errMsg}`);
      jobRepository.markFailed(jobId, errMsg);
      // Se conserva la carpeta temporal en caso de error para permitir la reanudación
      // await cleanupJobTemp(jobId);
    }
  }

  /**
   * Reanuda el pipeline desde el Paso 2 al 6 usando el guión confirmado.
   * Se llama cuando el usuario aprueba (y opcionalmente edita) el guión.
   */
  async resume(
    jobId: string,
    guion: Guion,
    options?: JobCreateInput,
  ): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(`=== Reanudando pipeline desde Paso 2 para job: ${jobId} ===`);

    try {
      // ── PASO 2: Audio (narración TTS) ─────────────────────────────
      const { guion: guionConAudio } = await runStep2Audio(jobId, guion, {
        gemini_voice: options?.gemini_voice,
        voice_instructions: options?.voice_instructions,
      });
      log.info(
        '✓ Paso 2 completado — Audio TTS generado y duraciones validadas',
      );

      // ── PASO 3: B-Roll ────────────────────────────────────────────
      const { guion: guionConBroll } = await runStep3Broll(
        jobId,
        guionConAudio,
      );
      log.info('✓ Paso 3 completado — Recursos B-Roll adquiridos');

      // ── PASO 4: Subtítulos ──────────────────────────────────────────
      const { guion: guionConSubtitulos } = await runStep4Subtitles(
        jobId,
        guionConBroll,
      );
      log.info('✓ Paso 4 completado — Subtítulos generados con timestamps');

      // ── PASO 5: Pre-procesamiento ──────────────────────────────────
      const { guion: guionPreprocesado } = await runStep5Preprocess(
        jobId,
        guionConSubtitulos,
      );
      log.info(
        '✓ Paso 5 completado — Clips de B-Roll redimensionados y ajustados',
      );

      // ── PASO 6: Renderizado Final ──────────────────────────────────
      const { output_path } = await runStep6Render(jobId, guionPreprocesado);
      log.info(`=== Pipeline completado con éxito para job: ${jobId} ===`);
      log.info(`Video final exportado en: ${output_path}`);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      log.error(`Pipeline fallido: ${errMsg}`);
      jobRepository.markFailed(jobId, errMsg);
      // Se conserva la carpeta temporal en caso de error para permitir la reanudación
      // await cleanupJobTemp(jobId);
    }
  }
}

export const pipelineOrchestrator = new PipelineOrchestrator();
