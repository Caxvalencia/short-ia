import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

import { jobRepository } from '../../db/repository';
import { pipelineOrchestrator } from '../../pipeline/pipeline.orchestrator';
import { FFMpegService } from '../../services/ffmpeg.service';
import { getActiveLLMProvider } from '../../services/llm.factory';
import { WhisperService } from '../../services/whisper.service';
import { JobCreateInput, JobRuntimeOptions } from '../../types/script.types';
import { jobLogsMemory, logger } from '../../utils/logger';
import { getLogsDir, getOutputDir, getTempDir } from '../../utils/paths';
import {
  normalizeBgmOptions,
  normalizeSubtitleStyle,
  normalizeVideoOptions,
  resolveBgmPath,
} from '../../utils/render-options';

export function coerceNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

export function parseJobCreateInput(body: any, fallbackTopic?: string): JobCreateInput {
  return {
    topic: (body.topic ?? fallbackTopic ?? '').toString().trim(),
    tone: body.tone,
    language: body.language,
    llm_provider: body.llm_provider || undefined,
    llm_model: body.llm_model || body.openrouter_model || undefined,
    openrouter_model: body.openrouter_model || body.llm_model || undefined,
    tts_provider: body.tts_provider || undefined,
    tts_model: body.tts_model || undefined,
    image_provider: body.image_provider || undefined,
    aspect_ratio: body.aspect_ratio || undefined,
    target_duration_seconds: coerceNumber(body.target_duration_seconds),
    num_scenes: coerceNumber(body.num_scenes),
    clip_duration_seconds: coerceNumber(body.clip_duration_seconds),
    subtitle_style: body.subtitle_style,
    bgm: body.bgm,
    voice: body.voice || undefined,
    voice_instructions: body.voice_instructions,
    voice_style: body.voice_style,
    auto_mode: Boolean(body.auto_mode),
    web_search: body.web_search !== undefined ? Boolean(body.web_search) : undefined,
    feedback: body.feedback || undefined,
  } as JobCreateInput;
}

export class JobController {
  /**
   * POST /api/jobs — Crear un nuevo job de video
   */
  static createJob(req: Request, res: Response): void {
    const input = parseJobCreateInput(req.body);

    if (!input.topic || input.topic.length < 3) {
      res.status(400).json({
        error: 'The "topic" field is required and must be at least 3 characters long',
      });

      return;
    }

    // Crear job en la base de datos
    const job = pipelineOrchestrator.createJob(input);

    // Ejecutar pipeline en background (sin await para no bloquear)
    void pipelineOrchestrator.run(job.id, input.topic, input);

    res.status(202).json({
      message: 'Job created. The pipeline is running in background.',
      job_id: job.id,
      status: job.status,
      llm_provider: input.llm_provider ?? getActiveLLMProvider(),
      options: job.options_json,
      _links: {
        status: `/api/jobs/${job.id}`,
        list: '/api/jobs',
      },
    });
  }

  /**
   * POST /api/jobs/batch — Crear varios jobs y ejecutarlos secuencialmente
   */
  static createBatchJobs(req: Request, res: Response): void {
    const rawTopics: unknown[] = Array.isArray(req.body?.topics) ? req.body.topics : [];
    const topics = rawTopics
      .map((topic) => String(topic).trim())
      .filter((topic) => topic.length >= 3);

    const limitedTopics = topics.slice(0, 5);

    if (limitedTopics.length === 0) {
      res.status(400).json({
        error: 'Send topics[] with at least one valid topic (minimum 3 characters).',
      });

      return;
    }

    const inputs: JobCreateInput[] = limitedTopics.map((topic: string) => ({
      ...parseJobCreateInput(req.body, topic),
      topic,
      auto_mode: req.body?.auto_mode ?? true,
    }));
    const jobs = inputs.map((input) => pipelineOrchestrator.createJob(input));

    void (async () => {
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i]!;
        const input = inputs[i]!;

        await pipelineOrchestrator.run(job.id, input.topic, input);
      }
    })();

    res.status(202).json({
      message: 'Batch created. Jobs will execute sequentially in background.',
      total: jobs.length,
      jobs: jobs.map((job) => ({
        id: job.id,
        topic: job.topic,
        status: job.status,
        _links: { status: `/api/jobs/${job.id}` },
      })),
    });
  }

  /**
   * GET /api/jobs — Listar todos los jobs
   */
  static listJobs(_req: Request, res: Response): void {
    const jobs = jobRepository.findAll();

    res.json({
      total: jobs.length,
      jobs: jobs.map((j) => ({
        id: j.id,
        topic: j.topic,
        status: j.status,
        created_at: j.created_at,
        updated_at: j.updated_at,
        has_script: j.script_json !== null,
        has_video: j.output_path !== null,
        llm_provider: j.llm_provider,
        tts_provider: j.tts_provider,
        image_provider: j.image_provider,
        options: j.options_json,
      })),
    });
  }

  /**
   * GET /api/jobs/:id — Estado y detalle de un job
   */
  static getJob(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    res.json({
      id: job.id,
      topic: job.topic,
      status: job.status,
      error: job.error,
      created_at: job.created_at,
      updated_at: job.updated_at,
      script: job.script_json,
      llm_provider: job.llm_provider,
      tts_provider: job.tts_provider,
      image_provider: job.image_provider,
      options: job.options_json,
      has_video: job.output_path !== null,
      _links: {
        download: job.output_path ? `/api/output/${job.id}` : null,
      },
    });
  }

  /**
   * GET /api/jobs/:id/logs — Obtener logs de un job en tiempo real o históricos
   */
  static getJobLogs(req: Request, res: Response): void {
    const jobId = req.params['id']!;
    const job = jobRepository.findById(jobId);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    // Primero buscar en el búfer en memoria
    if (jobLogsMemory.has(jobId)) {
      res.json({ logs: jobLogsMemory.get(jobId) });

      return;
    }

    // De respaldo, leer el archivo app.log
    try {
      const logFilePath = path.join(getLogsDir(), 'app.log');

      if (fs.existsSync(logFilePath)) {
        const fileContent = fs.readFileSync(logFilePath, 'utf8');
        const lines = fileContent.split('\n');
        const filteredLogs = [];

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const logObj = JSON.parse(line);

            if (logObj.jobId === jobId) {
              filteredLogs.push({
                timestamp: logObj.timestamp,
                level: logObj.level,
                message: logObj.message,
                step: logObj.step,
              });
            }
          } catch {
            // Ignorar líneas corruptas o texto no JSON
          }
        }

        res.json({ logs: filteredLogs });

        return;
      }
    } catch (err: any) {
      logger.error('Error reading backup app.log:', err);
    }

    res.json({ logs: [] });
  }

  /**
   * POST /api/jobs/:id/continue — Confirmar guión y reanudar pipeline
   */
  static continueJob(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    if (job.status !== 'step1_done' && job.status !== 'failed' && job.status !== 'done') {
      res.status(400).json({
        error: `Job cannot be resumed. Current status: ${job.status}`,
      });

      return;
    }

    if (job.status === 'done') {
      jobRepository.updateStatus(job.id, 'step1_done');
    }

    if (!job.script_json) {
      if (job.status === 'failed') {
        const continueOptions = parseJobCreateInput(req.body ?? {}, job.topic);
        jobRepository.updateStatus(job.id, 'pending');
        void pipelineOrchestrator.run(job.id, job.topic, continueOptions);

        res.status(202).json({
          message: 'Pipeline restarted from Step 1. Processing in background.',
          job_id: job.id,
          _links: { status: `/api/jobs/${job.id}` },
        });

        return;
      }

      res.status(400).json({ error: 'Job does not have a generated script to continue' });

      return;
    }

    // El frontend envía solo los campos editables
    const editedGuion = (req.body?.script || req.body?.guion) as
      | {
          escenas?: Array<{
            id: number;
            texto_voz?: string;
            texto_pantalla?: string;
            texto_subtitulo?: string;
            descripcion_visual_broll?: string;
            broll_keywords?: string;
            broll_provider?: any;
          }>;
        }
      | undefined;

    let effectiveGuion = job.script_json;

    if (editedGuion?.escenas) {
      const mergedEscenas = job.script_json.escenas.map((origEscena) => {
        const editedEscena = editedGuion.escenas!.find((e) => e.id === origEscena.id);

        if (!editedEscena) return origEscena;

        const origTextoVoz = (origEscena.texto_voz || '').replace(/\r\n/g, '\n').trim();
        const nuevoTextoVoz = (editedEscena.texto_voz || '').replace(/\r\n/g, '\n').trim();
        const textoVozCambio = origTextoVoz !== nuevoTextoVoz;

        const origTextoSubtitulo = (origEscena.texto_subtitulo || '').replace(/\r\n/g, '\n').trim();
        const nuevoTextoSubtitulo = (editedEscena.texto_subtitulo || '')
          .replace(/\r\n/g, '\n')
          .trim();
        const textoSubtituloCambio =
          origTextoSubtitulo !== nuevoTextoSubtitulo && editedEscena.texto_subtitulo !== undefined;

        let brollPath = origEscena.broll_path;
        let brollPreprocessedPath = origEscena.broll_preprocessed_path;
        let brollSource = origEscena.broll_source;
        let brollType = origEscena.broll_type;

        if ('broll_path' in editedEscena) {
          brollPath = editedEscena.broll_path as string | undefined;
        }
        if ('broll_preprocessed_path' in editedEscena) {
          brollPreprocessedPath = editedEscena.broll_preprocessed_path as string | undefined;
        }
        if ('broll_source' in editedEscena) {
          brollSource = editedEscena.broll_source as any;
        }
        if ('broll_type' in editedEscena) {
          brollType = editedEscena.broll_type as any;
        }

        let audioPath = origEscena.audio_path;
        let duracionAudioRealMs = origEscena.duracion_audio_real_ms;
        let timestampsSrt = origEscena.timestamps_srt;
        let timestampsJson = origEscena.timestamps_json;

        if (textoVozCambio) {
          logger.info(
            `[Job ${job.id}] Voice text for scene ${origEscena.id} changed. Cleaning previous audio and subtitle cache.`,
          );

          // 1. Borrar archivo de audio previo si existe
          if (origEscena.audio_path && fs.existsSync(origEscena.audio_path)) {
            try {
              fs.unlinkSync(origEscena.audio_path);
            } catch (err) {
              logger.error(`Error deleting audio file: ${origEscena.audio_path}`, err);
            }
          }

          // 2. Borrar subtítulo previo si existe
          if (origEscena.timestamps_srt && fs.existsSync(origEscena.timestamps_srt)) {
            try {
              fs.unlinkSync(origEscena.timestamps_srt);
            } catch (err) {
              logger.error(`Error deleting subtitle file: ${origEscena.timestamps_srt}`, err);
            }
          }

          // 3. Borrar broll preprocesado previo si existe
          if (
            origEscena.broll_preprocessed_path &&
            fs.existsSync(origEscena.broll_preprocessed_path)
          ) {
            try {
              fs.unlinkSync(origEscena.broll_preprocessed_path);
            } catch (err) {
              logger.error(
                `Error deleting preprocessed clip: ${origEscena.broll_preprocessed_path}`,
                err,
              );
            }
          }

          audioPath = undefined;
          duracionAudioRealMs = undefined;
          timestampsSrt = undefined;
          timestampsJson = undefined;
          brollPreprocessedPath = undefined;
        } else if (textoSubtituloCambio) {
          logger.info(
            `[Job ${job.id}] Subtitle text for scene ${origEscena.id} changed. Cleaning previous subtitles.`,
          );

          if (origEscena.timestamps_srt && fs.existsSync(origEscena.timestamps_srt)) {
            try {
              fs.unlinkSync(origEscena.timestamps_srt);
            } catch (err) {
              logger.error(`Error deleting subtitle file: ${origEscena.timestamps_srt}`, err);
            }
          }

          timestampsSrt = undefined;
          timestampsJson = undefined;
        }

        return {
          ...origEscena,
          texto_voz:
            editedEscena.texto_voz !== undefined
              ? editedEscena.texto_voz?.trim() || origEscena.texto_voz
              : origEscena.texto_voz,
          texto_subtitulo:
            editedEscena.texto_subtitulo !== undefined
              ? editedEscena.texto_subtitulo?.trim()
              : origEscena.texto_subtitulo,
          texto_pantalla:
            editedEscena.texto_pantalla !== undefined
              ? editedEscena.texto_pantalla?.trim() || origEscena.texto_pantalla
              : origEscena.texto_pantalla,
          descripcion_visual_broll:
            editedEscena.descripcion_visual_broll !== undefined
              ? editedEscena.descripcion_visual_broll?.trim() || origEscena.descripcion_visual_broll
              : origEscena.descripcion_visual_broll,
          broll_keywords:
            editedEscena.broll_keywords !== undefined
              ? editedEscena.broll_keywords?.trim()
              : origEscena.broll_keywords,
          broll_provider: editedEscena.broll_provider || origEscena.broll_provider,
          broll_path: brollPath,
          broll_preprocessed_path: brollPreprocessedPath,
          broll_source: brollSource,
          broll_type: brollType,
          audio_path: audioPath,
          duracion_audio_real_ms: duracionAudioRealMs,
          timestamps_srt: timestampsSrt,
          timestamps_json: timestampsJson,
        };
      });

      effectiveGuion = {
        ...job.script_json,
        escenas: mergedEscenas,
        entregables: job.script_json.entregables,
      };
      jobRepository.updateScript(job.id, effectiveGuion);
    }

    const continueOptions = parseJobCreateInput(req.body ?? {}, job.topic);

    const rawSubtitleStyle = {
      ...job.options_json?.subtitle_style,
      ...effectiveGuion.options?.subtitle_style,
      ...continueOptions.subtitle_style,
    };

    const rawBgm = {
      ...job.options_json?.bgm,
      ...effectiveGuion.options?.bgm,
      ...continueOptions.bgm,
    };

    const rawVideo = {
      ...job.options_json?.video,
      ...effectiveGuion.options?.video,
      ...(req.body?.video ?? {}),
      ...(continueOptions.aspect_ratio ? { aspect_ratio: continueOptions.aspect_ratio } : {}),
      ...(continueOptions.target_duration_seconds
        ? { target_duration_seconds: continueOptions.target_duration_seconds }
        : {}),
      ...(continueOptions.num_scenes ? { num_scenes: continueOptions.num_scenes } : {}),
      ...(continueOptions.clip_duration_seconds
        ? { clip_duration_seconds: continueOptions.clip_duration_seconds }
        : {}),
    };

    const runtimeOptions: JobRuntimeOptions = {
      ...job.options_json,
      ...effectiveGuion.options,
      llm_provider:
        continueOptions.llm_provider ||
        job.options_json?.llm_provider ||
        effectiveGuion.options?.llm_provider,
      tts_provider:
        continueOptions.tts_provider ||
        job.options_json?.tts_provider ||
        effectiveGuion.options?.tts_provider,
      image_provider:
        continueOptions.image_provider ||
        job.options_json?.image_provider ||
        effectiveGuion.options?.image_provider,
      video: normalizeVideoOptions(rawVideo),
      subtitle_style: normalizeSubtitleStyle(rawSubtitleStyle),
      bgm: normalizeBgmOptions(rawBgm),
    };

    const currentTtsProvider =
      job.options_json?.tts_provider || job.tts_provider || process.env['TTS_PROVIDER'] || 'gemini';

    const ttsChanged = Boolean(
      req.body?.tts_provider && req.body.tts_provider !== currentTtsProvider,
    );

    if (ttsChanged) {
      logger.info(
        `[Job ${job.id}] Voice provider changed to ${runtimeOptions.tts_provider}. Cleaning previous audio cache...`,
      );

      effectiveGuion = {
        ...effectiveGuion,
        escenas: effectiveGuion.escenas.map((e) => ({
          ...e,
          audio_path: undefined,
          duracion_audio_real_ms: undefined,
        })),
      };
    }

    effectiveGuion = { ...effectiveGuion, options: runtimeOptions };
    jobRepository.updateOptions(job.id, runtimeOptions);
    jobRepository.updateScript(job.id, effectiveGuion);

    // Reanudar pipeline en background
    void pipelineOrchestrator.resume(job.id, effectiveGuion, runtimeOptions);

    res.status(202).json({
      message: 'Pipeline resumed. Steps 2-6 are processing in background.',
      job_id: job.id,
      _links: { status: `/api/jobs/${job.id}` },
    });
  }

  /**
   * DELETE /api/jobs/:id — Eliminar job y video del disco
   */
  static deleteJob(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    // Eliminar el video del disco si existe
    if (job.output_path) {
      const resolvedPath = path.resolve(job.output_path);
      if (fs.existsSync(resolvedPath)) {
        fs.unlinkSync(resolvedPath);
      }
      const ext = path.extname(resolvedPath);
      const cleanPath = resolvedPath.replace(ext, `_clean${ext}`);
      if (fs.existsSync(cleanPath)) {
        fs.unlinkSync(cleanPath);
      }
    }

    jobRepository.deleteById(job.id);
    res.json({ message: 'Job deleted successfully', id: job.id });
  }

  /**
   * POST /api/jobs/:id/regenerate-metadata — Regenerar metadatos para redes sociales
   */
  static async regenerateMetadata(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const job = jobRepository.findById(id!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });
      return;
    }

    try {
      const { metadataService } = require('../../services/metadata.service');
      const entregables = await metadataService.generateDeliverables(job.script_json, job.topic);

      const updatedScript = {
        ...job.script_json,
        entregables,
      };

      jobRepository.updateScript(job.id, updatedScript);

      res.json({
        message: 'Metadata regenerated successfully',
        entregables,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error regenerating metadata: ${errMsg}` });
    }
  }

  /**
   * POST /api/jobs/:id/regenerate-script — Regenerar guión usando feedback de la IA
   */
  static async regenerateScript(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { feedback } = req.body as { feedback?: string };

    const job = jobRepository.findById(id!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    try {
      const continueOptions = parseJobCreateInput(req.body ?? {}, job.topic);
      const trimmedFeedback = feedback?.trim();

      if (trimmedFeedback && trimmedFeedback.length > 0) {
        continueOptions.feedback = trimmedFeedback;
      }

      // Actualizar estado para reflejar la regeneración
      jobRepository.updateStatus(job.id, 'pending');

      // Lanzar pipeline de regeneración en background
      void pipelineOrchestrator.run(job.id, job.topic, continueOptions);

      res.status(202).json({
        message: 'Script regeneration initiated successfully. Processing in background.',
        job_id: job.id,
        _links: { status: `/api/jobs/${job.id}` },
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error regenerating script: ${errMsg}` });
    }
  }

  /**
   * POST /api/jobs/:id/subtitles — Re-renderizar subtítulos
   */
  static async updateSubtitles(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const subtitleStyle = normalizeSubtitleStyle({
      ...req.body,
      ...(req.body?.subtitle_style ?? {}),
    });
    const bgmOptions = normalizeBgmOptions(req.body?.bgm);

    const job = jobRepository.findById(id!);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });
      return;
    }

    const outputDirConf = getOutputDir();
    const cleanVideoPath = path.resolve(outputDirConf, `${job.id}_clean.mp4`);
    const finalVideoPath = path.resolve(outputDirConf, `${job.id}.mp4`);

    if (!fs.existsSync(cleanVideoPath)) {
      res.status(400).json({ error: 'Clean base video not found for re-rendering' });
      return;
    }

    try {
      const whisperService = new WhisperService();
      const ffmpegService = new FFMpegService();
      const runtimeOptions = {
        ...job.options_json,
        ...job.script_json.options,
        subtitle_style: subtitleStyle,
        bgm: bgmOptions,
      };

      // 1. Generar nuevo contenido ASS
      let consolidatedAssContent = whisperService.getASSHeader(
        subtitleStyle.font_name,
        subtitleStyle.font_size,
        subtitleStyle.position,
        subtitleStyle,
      );

      let timeOffsetSec = 0;
      for (const escena of job.script_json.escenas) {
        let words = (escena.timestamps_json ?? []).filter(
          (w) => !w.word.includes('[') && !w.word.includes(']'),
        );

        if (
          (words.length === 0 || escena.texto_subtitulo) &&
          (escena.duracion_audio_real_ms ?? 0) > 0
        ) {
          const textoLimpio = escena.texto_subtitulo
            ? escena.texto_subtitulo
            : (escena.texto_voz || '')
                .replace(/\[.*?\]/g, '')
                .replace(/\s+/g, ' ')
                .trim();
          words = (whisperService as any).alignHeuristically(
            textoLimpio,
            escena.duracion_audio_real_ms!,
          );
        }

        consolidatedAssContent += whisperService.generateASSEvents(
          words,
          timeOffsetSec,
          subtitleStyle,
        );
        timeOffsetSec += (escena.duracion_audio_real_ms ?? 0) / 1000;
      }

      // Escribir archivo ASS temporal
      const tempDir = getTempDir();
      const tempAssDir = path.resolve(tempDir, job.id, 'subtitles');
      if (!fs.existsSync(tempAssDir)) {
        fs.mkdirSync(tempAssDir, { recursive: true });
      }
      const tempAssPath = path.join(tempAssDir, 'consolidated_rerender.ass');
      fs.writeFileSync(tempAssPath, consolidatedAssContent, 'utf-8');

      const selectedBgm = await resolveBgmPath(
        job.id,
        job.script_json.meta?.tono,
        bgmOptions,
        undefined,
        true,
      );

      // 3. Quemar subtítulos
      await ffmpegService.burnSubtitles(
        cleanVideoPath,
        tempAssPath,
        finalVideoPath,
        job.id,
        selectedBgm,
        bgmOptions.volume,
      );

      const updatedScript = {
        ...job.script_json,
        options: runtimeOptions,
        entregables: job.script_json.entregables,
      };
      jobRepository.updateOptions(job.id, runtimeOptions);
      jobRepository.updateScript(job.id, updatedScript);

      // Limpiar el ASS temporal
      try {
        if (fs.existsSync(tempAssPath)) {
          fs.unlinkSync(tempAssPath);
        }
      } catch {}

      res.json({
        message: 'Subtitles re-rendered successfully',
        job_id: job.id,
        output_path: finalVideoPath,
        subtitle_style: subtitleStyle,
        bgm: bgmOptions,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error re-rendering subtitles: ${errMsg}` });
    }
  }
}
