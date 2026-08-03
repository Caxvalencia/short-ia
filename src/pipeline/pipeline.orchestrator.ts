import { runStep1Script } from './steps/step1.script';
import { runStep2Audio } from './steps/step2.audio';
import { runStep3Broll } from './steps/step3.broll';
import { runStep4Subtitles } from './steps/step4.subtitles';
import { runStep5Preprocess } from './steps/step5.preprocess';
import { runStep6Render } from './steps/step6.render';
import { jobRepository } from '../db/repository';
import { createJobLogger } from '../utils/logger';
import { cleanupJobTemp } from '../utils/cleanup';
import { JobCreateInput, Guion, JobRuntimeOptions } from '../types/script.types';
import type { Job } from '../types/script.types';
import { normalizeRuntimeOptions } from '../utils/render-options';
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
      const runtimeOptions = normalizeRuntimeOptions({
        topic,
        ...options,
      });
      const { guion } = await runStep1Script(jobId, topic, {
        tone: options?.tone,
        language: options?.language,
        platform:
          runtimeOptions.video?.aspect_ratio === '16:9'
            ? 'YouTube horizontal'
            : 'YouTube Shorts / TikTok',
        target_duration_seconds: runtimeOptions.video?.target_duration_seconds,
        num_scenes: runtimeOptions.video?.num_scenes,
        web_search: options?.web_search,
        openrouter_model: options?.openrouter_model,
      }, runtimeOptions);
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
      const job = jobRepository.findById(jobId);
      const runtimeOptions = this.mergeRuntimeOptions(job?.options_json, guion.options, options, job?.topic);
      const guionConOpciones: Guion = {
        ...guion,
        options: runtimeOptions,
      };
      jobRepository.updateOptions(jobId, runtimeOptions);
      jobRepository.updateScript(jobId, guionConOpciones);

      // ── PASO 2: Audio (narración TTS) ─────────────────────────────
      const { guion: guionConAudio } = await runStep2Audio(jobId, guionConOpciones, {
        tts_provider: runtimeOptions.tts_provider,
        gemini_voice: options?.gemini_voice,
        voice_instructions: options?.voice_instructions,
        voice_style: options?.voice_style,
      });
      log.info(
        '✓ Paso 2 completado — Audio TTS generado y duraciones validadas',
      );

      // ── PASO 3: B-Roll ────────────────────────────────────────────
      const { guion: guionConBroll } = await runStep3Broll(
        jobId,
        guionConAudio,
        { image_provider: runtimeOptions.image_provider },
      );
      log.info('✓ Paso 3 completado — Recursos B-Roll adquiridos');

      // ── PASO 4: Subtítulos ──────────────────────────────────────────
      const { guion: guionConSubtitulos } = await runStep4Subtitles(
        jobId,
        guionConBroll,
        { subtitle_style: runtimeOptions.subtitle_style },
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

  private mergeRuntimeOptions(
    persisted?: JobRuntimeOptions | null,
    scriptOptions?: JobRuntimeOptions,
    input?: JobCreateInput,
    fallbackTopic = '',
  ): JobRuntimeOptions {
    const normalizedInput = normalizeRuntimeOptions({
      topic: input?.topic ?? fallbackTopic,
      ...input,
    });

    return {
      ...normalizedInput,
      ...persisted,
      ...scriptOptions,
      video: {
        ...normalizedInput.video,
        ...persisted?.video,
        ...scriptOptions?.video,
      },
      subtitle_style: {
        ...normalizedInput.subtitle_style,
        ...persisted?.subtitle_style,
        ...scriptOptions?.subtitle_style,
      },
      bgm: {
        ...normalizedInput.bgm,
        ...persisted?.bgm,
        ...scriptOptions?.bgm,
      },
    };
  }
}

export const pipelineOrchestrator = new PipelineOrchestrator();
