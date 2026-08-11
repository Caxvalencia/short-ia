import { v4 as uuidv4 } from 'uuid';
import { jobRepository } from '../db/repository';
import type { Job } from '../types/script.types';
import { Guion, JobCreateInput, JobRuntimeOptions } from '../types/script.types';
import { createJobLogger } from '../utils/logger';
import {
  normalizeBgmOptions,
  normalizeRuntimeOptions,
  normalizeSubtitleStyle,
  normalizeVideoOptions,
} from '../utils/render-options';
import { runStep1Script } from './steps/step1.script';
import { runStep2Audio } from './steps/step2.audio';
import { runStep3Broll } from './steps/step3.broll';
import { runStep4Subtitles } from './steps/step4.subtitles';
import { runStep5Preprocess } from './steps/step5.preprocess';
import { runStep6Render } from './steps/step6.render';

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
  async run(jobId: string, topic: string, options?: JobCreateInput): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(`=== Iniciando pipeline para job: ${jobId} ===`);
    log.info(`Tema: "${topic}"`);

    try {
      const runtimeOptions = normalizeRuntimeOptions({
        topic,
        ...options,
      });

      const { guion } = await runStep1Script(
        jobId,
        topic,
        {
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
        },
        runtimeOptions,
      );

      log.info(`✓ Paso 1 completado — ${guion.escenas.length} escenas generadas`);

      if (options?.auto_mode) {
        log.info('Modo automático activo: Reanudando automáticamente con los pasos 2 al 6...');

        await this.resume(jobId, guion, options);
      } else {
        log.info('Pipeline pausado en step1_done — esperando confirmación del usuario.');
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
    options?: JobCreateInput | JobRuntimeOptions,
  ): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(`=== Reanudando pipeline desde Paso 2 para job: ${jobId} ===`);

    try {
      const job = jobRepository.findById(jobId);
      const runtimeOptions = this.mergeRuntimeOptions(
        job?.options_json,
        guion.options,
        options,
        job?.topic,
      );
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

      log.info('✓ Paso 2 completado — Audio TTS generado y duraciones validadas');

      // ── PASO 3: B-Roll ────────────────────────────────────────────
      const { guion: guionConBroll } = await runStep3Broll(jobId, guionConAudio, {
        image_provider: runtimeOptions.image_provider,
      });

      log.info('✓ Paso 3 completado — Recursos B-Roll adquiridos');

      // ── PASO 4: Subtítulos ──────────────────────────────────────────
      const { guion: guionConSubtitulos } = await runStep4Subtitles(jobId, guionConBroll, {
        subtitle_style: runtimeOptions.subtitle_style,
      });

      log.info('✓ Paso 4 completado — Subtítulos generados con timestamps');

      // ── PASO 5: Pre-procesamiento ──────────────────────────────────
      const { guion: guionPreprocesado } = await runStep5Preprocess(jobId, guionConSubtitulos);
      log.info('✓ Paso 5 completado — Clips de B-Roll redimensionados y ajustados');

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
    input?: JobCreateInput | JobRuntimeOptions,
    fallbackTopic = '',
  ): JobRuntimeOptions {
    const inputVideo = (input as JobRuntimeOptions)?.video;
    const inputCreate = input as JobCreateInput;

    const rawVideo = {
      ...persisted?.video,
      ...scriptOptions?.video,
      ...inputVideo,
      ...(inputCreate?.aspect_ratio ? { aspect_ratio: inputCreate.aspect_ratio } : {}),
      ...(inputCreate?.target_duration_seconds
        ? { target_duration_seconds: inputCreate.target_duration_seconds }
        : {}),
      ...(inputCreate?.num_scenes ? { num_scenes: inputCreate.num_scenes } : {}),
      ...(inputCreate?.clip_duration_seconds
        ? { clip_duration_seconds: inputCreate.clip_duration_seconds }
        : {}),
    };

    const rawSubtitleStyle = {
      ...persisted?.subtitle_style,
      ...scriptOptions?.subtitle_style,
      ...input?.subtitle_style,
    };

    const rawBgm = {
      ...persisted?.bgm,
      ...scriptOptions?.bgm,
      ...input?.bgm,
    };

    return {
      llm_provider: input?.llm_provider ?? persisted?.llm_provider ?? scriptOptions?.llm_provider,
      tts_provider: input?.tts_provider ?? persisted?.tts_provider ?? scriptOptions?.tts_provider,
      image_provider:
        input?.image_provider ?? persisted?.image_provider ?? scriptOptions?.image_provider,
      language: input?.language ?? persisted?.language ?? scriptOptions?.language,
      tone: input?.tone ?? persisted?.tone ?? scriptOptions?.tone,
      gemini_voice: input?.gemini_voice ?? persisted?.gemini_voice ?? scriptOptions?.gemini_voice,
      voice_instructions:
        input?.voice_instructions ??
        persisted?.voice_instructions ??
        scriptOptions?.voice_instructions,
      voice_style: input?.voice_style ?? persisted?.voice_style ?? scriptOptions?.voice_style,
      video: normalizeVideoOptions(rawVideo),
      subtitle_style: normalizeSubtitleStyle(rawSubtitleStyle),
      bgm: normalizeBgmOptions(rawBgm),
    };
  }
}

export const pipelineOrchestrator = new PipelineOrchestrator();
