import { v4 as uuidv4 } from 'uuid';
import { jobRepository } from '../db/repository';
import { i18nBackend } from '../services/i18n.service';
import type { Job } from '../types/script.types';
import { Guion, JobCreateInput, JobRuntimeOptions, VideoAspectRatio } from '../types/script.types';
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
    const options = normalizeRuntimeOptions(input);

    return jobRepository.create(id, input, options);
  }

  /**
   * Ejecuta el Paso 1 del pipeline: genera el guión con IA.
   * Al finalizar, deja el job en estado 'step1_done' y se detiene,
   * esperando que el usuario confirme (y opcionalmente edite) el guión
   * a través del endpoint POST /api/jobs/:id/continue.
   */
  async run(jobId: string, topic: string, options?: JobCreateInput): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(i18nBackend.t('pipeline.pipelineStart', { jobId }));
    log.info(i18nBackend.t('pipeline.pipelineTopic', { topic }));

    try {
      const job = jobRepository.findById(jobId);
      const runtimeOptions = this.mergeRuntimeOptions(
        job?.options_json,
        undefined,
        options,
        topic,
      );

      const resolvedLanguage =
        options?.language ||
        runtimeOptions.language ||
        job?.options_json?.language;

      const resolvedTone =
        options?.tone ||
        runtimeOptions.tone ||
        job?.options_json?.tone;

      const { guion: script } = await runStep1Script(
        jobId,
        topic,
        {
          tone: resolvedTone,
          language: resolvedLanguage,
          platform:
            runtimeOptions.video?.aspect_ratio === VideoAspectRatio.LANDSCAPE
              ? 'YouTube horizontal'
              : 'YouTube Shorts / TikTok',
          target_duration_seconds: runtimeOptions.video?.target_duration_seconds,
          num_scenes: runtimeOptions.video?.num_scenes,
          web_search: options?.web_search ?? (job?.options_json as any)?.web_search,
          llm_model: runtimeOptions.llm_model,
          openrouter_model:
            options?.openrouter_model ?? (job?.options_json as any)?.openrouter_model,
          feedback: options?.feedback,
        },
        runtimeOptions,
      );

      log.info(i18nBackend.t('pipeline.step1DoneScenes', { count: script.escenas.length }));

      if (options?.auto_mode) {
        log.info(i18nBackend.t('pipeline.autoModeResume'));

        await this.resume(jobId, script, options);
      } else {
        log.info(i18nBackend.t('pipeline.pipelinePausedStep1'));
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      log.error(i18nBackend.t('pipeline.pipelineFailedStep1', { error: errMsg }));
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
    script: Guion,
    options?: JobCreateInput | JobRuntimeOptions,
  ): Promise<void> {
    const log = createJobLogger(jobId, 'PIPELINE');
    log.info(i18nBackend.t('pipeline.pipelineResumeStep2', { jobId }));

    try {
      const job = jobRepository.findById(jobId);
      const runtimeOptions = this.mergeRuntimeOptions(
        job?.options_json,
        script.options,
        options,
        job?.topic,
      );
      const scriptWithOptions: Guion = {
        ...script,
        options: runtimeOptions,
      };
      jobRepository.updateOptions(jobId, runtimeOptions);
      jobRepository.updateScript(jobId, scriptWithOptions);

      // ── PASO 2: Audio (narración TTS) ─────────────────────────────
      const { guion: scriptWithAudio } = await runStep2Audio(jobId, scriptWithOptions, {
        tts_provider: runtimeOptions.tts_provider,
        tts_model: runtimeOptions.tts_model,
        voice: runtimeOptions.voice,
        voice_instructions: options?.voice_instructions,
        voice_style: options?.voice_style,
      });

      log.info(i18nBackend.t('pipeline.step2AudioValidated'));

      // ── PASO 3: B-Roll ────────────────────────────────────────────
      const { guion: scriptWithBroll } = await runStep3Broll(jobId, scriptWithAudio, {
        image_provider: runtimeOptions.image_provider,
      });

      log.info(i18nBackend.t('pipeline.step3BrollAcquired'));

      // ── PASO 4: Subtítulos ──────────────────────────────────────────
      const { guion: scriptWithSubtitles } = await runStep4Subtitles(jobId, scriptWithBroll, {
        subtitle_style: runtimeOptions.subtitle_style,
      });

      log.info(i18nBackend.t('pipeline.step4SubtitlesDone'));

      // ── PASO 5: Pre-procesamiento ──────────────────────────────────
      const { guion: preprocessedScript } = await runStep5Preprocess(jobId, scriptWithSubtitles);
      log.info(i18nBackend.t('pipeline.step5PreprocessDone'));

      // ── PASO 6: Renderizado Final ──────────────────────────────────
      const { output_path: outputPath } = await runStep6Render(jobId, preprocessedScript);
      log.info(i18nBackend.t('pipeline.pipelineSuccess', { jobId }));
      log.info(i18nBackend.t('pipeline.finalVideoExported', { path: outputPath }));
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      log.error(i18nBackend.t('pipeline.pipelineFailed', { error: errMsg }));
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

    const resolvedVoice = input?.voice ?? persisted?.voice ?? scriptOptions?.voice;

    return {
      llm_provider: input?.llm_provider ?? persisted?.llm_provider ?? scriptOptions?.llm_provider,
      llm_model: input?.llm_model ?? persisted?.llm_model ?? scriptOptions?.llm_model,

      tts_provider: input?.tts_provider ?? persisted?.tts_provider ?? scriptOptions?.tts_provider,
      tts_model: input?.tts_model ?? persisted?.tts_model ?? scriptOptions?.tts_model,

      image_provider:
        input?.image_provider ?? persisted?.image_provider ?? scriptOptions?.image_provider,

      language: input?.language ?? persisted?.language ?? scriptOptions?.language,
      tone: input?.tone ?? persisted?.tone ?? scriptOptions?.tone,
      voice: resolvedVoice,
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
