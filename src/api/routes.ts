import { IRouter, Request, Response, Router } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';

import { jobRepository } from '../db/repository';
import { pipelineOrchestrator } from '../pipeline/pipeline.orchestrator';
import { FFMpegService } from '../services/ffmpeg.service';
import { getActiveLLMProvider } from '../services/llm.factory';
import { createTTSService } from '../services/tts.factory';
import { WhisperService } from '../services/whisper.service';
import { i18nBackend } from '../services/i18n.service';
import { YoutubeService } from '../services/youtube.service';
import { JobCreateInput, JobRuntimeOptions, TTSProvider } from '../types/script.types';
import { jobLogsMemory, logger } from '../utils/logger';
import { getAppBaseDir, getLogsDir, getOutputDir, getTempDir } from '../utils/paths';
import {
  listBgmFiles,
  normalizeBgmOptions,
  normalizeSubtitleStyle,
  normalizeVideoOptions,
  resolveBgmPath,
} from '../utils/render-options';

const router: IRouter = Router();
const youtubeService = new YoutubeService();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 250 * 1024 * 1024 },
});

function parseJobCreateInput(body: any, fallbackTopic?: string): JobCreateInput {
  return {
    topic: (body.topic ?? fallbackTopic ?? '').toString().trim(),
    tone: body.tone,
    language: body.language,
    llm_provider: body.llm_provider || undefined,
    openrouter_model: body.openrouter_model || undefined,
    tts_provider: body.tts_provider || undefined,
    image_provider: body.image_provider || undefined,
    aspect_ratio: body.aspect_ratio || undefined,
    target_duration_seconds: coerceNumber(body.target_duration_seconds),
    num_scenes: coerceNumber(body.num_scenes),
    clip_duration_seconds: coerceNumber(body.clip_duration_seconds),
    subtitle_style: body.subtitle_style,
    bgm: body.bgm,
    gemini_voice: body.gemini_voice,
    voice_instructions: body.voice_instructions,
    voice_style: body.voice_style,
    auto_mode: Boolean(body.auto_mode),
    web_search: body.web_search !== undefined ? Boolean(body.web_search) : undefined,
    feedback: body.feedback || undefined,
  } as JobCreateInput;
}

function coerceNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

// ──────────────────────────────────────────────
// POST /api/jobs — Crear un nuevo job de video
// ──────────────────────────────────────────────
router.post('/jobs', (req: Request, res: Response) => {
  const input = parseJobCreateInput(req.body);

  if (!input.topic || input.topic.length < 3) {
    res.status(400).json({
      error: 'El campo "topic" es requerido y debe tener al menos 3 caracteres',
    });

    return;
  }

  // Crear job en la base de datos
  const job = pipelineOrchestrator.createJob(input);

  // Ejecutar pipeline en background (sin await para no bloquear)
  void pipelineOrchestrator.run(job.id, input.topic, input);

  res.status(202).json({
    message: 'Job creado. El pipeline está corriendo en background.',
    job_id: job.id,
    status: job.status,
    llm_provider: input.llm_provider ?? getActiveLLMProvider(),
    options: job.options_json,
    _links: {
      status: `/api/jobs/${job.id}`,
      list: '/api/jobs',
    },
  });
});

// ──────────────────────────────────────────────
// POST /api/jobs/batch — Crear varios jobs y ejecutarlos secuencialmente
// ──────────────────────────────────────────────
router.post('/jobs/batch', (req: Request, res: Response) => {
  const rawTopics: unknown[] = Array.isArray(req.body?.topics) ? req.body.topics : [];
  const topics = rawTopics
    .map((topic) => String(topic).trim())
    .filter((topic) => topic.length >= 3);

  const limitedTopics = topics.slice(0, 5);

  if (limitedTopics.length === 0) {
    res.status(400).json({
      error: 'Envía topics[] con al menos un tema válido (mínimo 3 caracteres).',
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
    message: 'Batch creado. Los jobs se ejecutarán secuencialmente en background.',
    total: jobs.length,
    jobs: jobs.map((job) => ({
      id: job.id,
      topic: job.topic,
      status: job.status,
      _links: { status: `/api/jobs/${job.id}` },
    })),
  });
});

// ──────────────────────────────────────────────
// GET /api/jobs — Listar todos los jobs
// ──────────────────────────────────────────────
router.get('/jobs', (_req: Request, res: Response) => {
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
});

// ──────────────────────────────────────────────
// GET /api/jobs/:id — Estado y detalle de un job
// ──────────────────────────────────────────────
router.get('/jobs/:id', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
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
});

// ──────────────────────────────────────────────
// GET /api/jobs/:id/logs — Obtener logs de un job en tiempo real o históricos
// ──────────────────────────────────────────────
router.get('/jobs/:id/logs', (req: Request, res: Response) => {
  const jobId = req.params['id']!;
  const job = jobRepository.findById(jobId);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });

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
    logger.error('Error leyendo app.log de respaldo:', err);
  }

  res.json({ logs: [] });
});

// ──────────────────────────────────────────────────────────────────
// POST /api/jobs/:id/continue — Confirmar guión y reanudar pipeline
// ──────────────────────────────────────────────────────────────────
router.post('/jobs/:id/continue', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });

    return;
  }

  if (job.status !== 'step1_done' && job.status !== 'failed' && job.status !== 'done') {
    res.status(400).json({
      error: `El job no se puede reanudar. Estado actual: ${job.status}`,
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
        message: 'Pipeline reiniciado desde Paso 1. Procesando en background.',
        job_id: job.id,
        _links: { status: `/api/jobs/${job.id}` },
      });
      return;
    }

    res.status(400).json({ error: 'No hay guión disponible para continuar el pipeline' });

    return;
  }

  // El frontend envía solo los campos editables (texto_voz, texto_pantalla, descripcion_visual_broll, etc.).
  // Hacemos un merge con el guión original para preservar duracion_escena_segundos y cualquier
  // otro campo necesario para los pasos 2-6 del pipeline.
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
          `[Job ${job.id}] El texto de voz de la escena ${origEscena.id} cambió. Limpiando archivos de audio y subtítulos anteriores.`,
        );

        // 1. Borrar archivo de audio previo si existe
        if (origEscena.audio_path && fs.existsSync(origEscena.audio_path)) {
          try {
            fs.unlinkSync(origEscena.audio_path);
            logger.info(`Archivo de audio eliminado: ${origEscena.audio_path}`);
          } catch (err) {
            logger.error(`Error al eliminar archivo de audio: ${origEscena.audio_path}`, err);
          }
        }

        // 2. Borrar subtítulo previo si existe
        if (origEscena.timestamps_srt && fs.existsSync(origEscena.timestamps_srt)) {
          try {
            fs.unlinkSync(origEscena.timestamps_srt);
            logger.info(`Archivo de subtítulos eliminado: ${origEscena.timestamps_srt}`);
          } catch (err) {
            logger.error(
              `Error al eliminar archivo de subtítulos: ${origEscena.timestamps_srt}`,
              err,
            );
          }
        }

        // 3. Borrar broll preprocesado previo si existe
        if (
          origEscena.broll_preprocessed_path &&
          fs.existsSync(origEscena.broll_preprocessed_path)
        ) {
          try {
            fs.unlinkSync(origEscena.broll_preprocessed_path);
            logger.info(`Clip preprocesado eliminado: ${origEscena.broll_preprocessed_path}`);
          } catch (err) {
            logger.error(
              `Error al eliminar clip preprocesado: ${origEscena.broll_preprocessed_path}`,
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
          `[Job ${job.id}] El texto de subtítulos de la escena ${origEscena.id} cambió. Limpiando subtítulos anteriores.`,
        );

        if (origEscena.timestamps_srt && fs.existsSync(origEscena.timestamps_srt)) {
          try {
            fs.unlinkSync(origEscena.timestamps_srt);
            logger.info(
              `Archivo de subtítulos eliminado por cambio en texto_subtitulo: ${origEscena.timestamps_srt}`,
            );
          } catch (err) {
            logger.error(
              `Error al eliminar archivo de subtítulos: ${origEscena.timestamps_srt}`,
              err,
            );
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
      entregables: job.script_json.entregables, // Asegurar explícitamente entregables
    };
    // Persistir el guión mergeado en la BD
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
      `[Job ${job.id}] Cambió el modelo de voz a ${runtimeOptions.tts_provider}. Limpiando caché de audios previos...`,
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

  // Reanudar pipeline en background (sin await para no bloquear)
  void pipelineOrchestrator.resume(job.id, effectiveGuion, runtimeOptions);

  res.status(202).json({
    message: 'Pipeline reanudado. Los pasos 2-6 están procesando en background.',
    job_id: job.id,
    _links: { status: `/api/jobs/${job.id}` },
  });
});

// ──────────────────────────────────────────────────────────────────
// DELETE /api/jobs/:id — Eliminar job y video del disco
// ──────────────────────────────────────────────────────────────────
router.delete('/jobs/:id', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  // Eliminar el video del disco si existe
  if (job.output_path) {
    const resolvedPath = path.resolve(job.output_path);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
    // Borrar también el limpio si existe
    const ext = path.extname(resolvedPath);
    const cleanPath = resolvedPath.replace(ext, `_clean${ext}`);
    if (fs.existsSync(cleanPath)) {
      fs.unlinkSync(cleanPath);
    }
  }

  jobRepository.deleteById(job.id);
  res.json({ message: 'Job eliminado correctamente', id: job.id });
});

// ──────────────────────────────────────────────
// GET /api/output/:id — Descargar el video final
// ──────────────────────────────────────────────
router.get('/output/:id', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  if (!job.output_path || !fs.existsSync(job.output_path)) {
    res.status(404).json({
      error: 'El video aún no está disponible',
      status: job.status,
    });
    return;
  }

  const filename = `short-ia-${job.id.slice(0, 8)}.mp4`;
  res.download(path.resolve(job.output_path), filename);
});

// ──────────────────────────────────────────────
// GET /api/output — Galería: listar todos los videos disponibles
// ──────────────────────────────────────────────
router.get('/output', (_req: Request, res: Response) => {
  const jobs = jobRepository.findAll();

  const videos = jobs
    .filter((job) => job.output_path && fs.existsSync(job.output_path))
    .map((job) => {
      const yt = job.script_json?.entregables?.youtube as any;
      const title = yt?.titulo || yt?.title || job.topic || 'Video de Short-IA';

      return {
        id: job.id,
        topic: job.topic,
        title,
        status: job.status,
        created_at: job.created_at,
        updated_at: job.updated_at,
        stream_url: `/api/output/${job.id}/stream`,
        download_url: `/api/output/${job.id}`,
      };
    });

  res.json({ total: videos.length, videos });
});

function serveStream(req: Request, res: Response, videoPath: string) {
  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers['range'];

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0]!, 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    });
    fs.createReadStream(videoPath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    });
    fs.createReadStream(videoPath).pipe(res);
  }
}

// ──────────────────────────────────────────────
// GET /api/output/:id/stream — Streaming de video con Range requests
// ──────────────────────────────────────────────
router.get('/output/:id/stream', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job || !job.output_path || !fs.existsSync(job.output_path)) {
    res.status(404).json({ error: 'Video no disponible' });
    return;
  }

  serveStream(req, res, path.resolve(job.output_path));
});

// ──────────────────────────────────────────────
// GET /api/output/:id/stream/clean — Streaming de video limpio sin subtítulos
// ──────────────────────────────────────────────
router.get('/output/:id/stream/clean', (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params['id']!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  const outputDirConf = getOutputDir();
  const cleanVideoPath = path.resolve(outputDirConf, `${job.id}_clean.mp4`);

  if (!fs.existsSync(cleanVideoPath)) {
    if (job.output_path && fs.existsSync(job.output_path)) {
      serveStream(req, res, path.resolve(job.output_path));
    } else {
      res.status(404).json({ error: 'Video limpio no disponible' });
    }

    return;
  }

  serveStream(req, res, cleanVideoPath);
});

// ──────────────────────────────────────────────
// GET /api/jobs/:id/scenes/:sceneId/media — Servir video/imagen B-Roll de una escena
// ──────────────────────────────────────────────
router.get('/jobs/:id/scenes/:sceneId/media', (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const job = jobRepository.findById(id!);

  if (!job || !job.script_json) {
    res.status(404).json({ error: 'Job o guión no encontrado' });

    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escena = job.script_json.escenas.find((e) => e.id === targetSceneId);

  if (!escena) {
    res.status(404).json({ error: 'Escena no encontrada' });

    return;
  }

  const brollIdx =
    req.query['broll_index'] !== undefined
      ? parseInt(String(req.query['broll_index']), 10)
      : undefined;

  let mediaPath: string | undefined = undefined;

  if (brollIdx !== undefined && !isNaN(brollIdx)) {
    if (escena.brolls && escena.brolls[brollIdx]) {
      const bItem = escena.brolls[brollIdx]!;
      mediaPath = bItem.broll_preprocessed_path || bItem.broll_path;
      if (!mediaPath && brollIdx === 0) {
        mediaPath = escena.broll_preprocessed_path || escena.broll_path;
      }
    } else if (brollIdx === 0) {
      mediaPath = escena.broll_preprocessed_path || escena.broll_path;
    }
  } else {
    mediaPath = escena.broll_preprocessed_path || escena.broll_path;
    if (!mediaPath && escena.brolls && escena.brolls.length > 0) {
      mediaPath = escena.brolls[0]?.broll_preprocessed_path || escena.brolls[0]?.broll_path;
    }
  }

  if (!mediaPath) {
    res.status(404).json({ error: 'Media file not available' });

    return;
  }

  // Si es URL remota (ej. previsualización web directa)
  if (mediaPath.startsWith('http://') || mediaPath.startsWith('https://')) {
    res.redirect(mediaPath);

    return;
  }

  let resolvedPath = path.resolve(mediaPath);

  if (!fs.existsSync(resolvedPath)) {
    const altPath = path.resolve(getAppBaseDir(), mediaPath);
    if (fs.existsSync(altPath)) {
      resolvedPath = altPath;
    } else {
      res.status(404).json({ error: 'Media file not available' });

      return;
    }
  }

  const ext = path.extname(resolvedPath).toLowerCase();

  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };
    res.setHeader('Content-Type', mimeMap[ext] || 'image/jpeg');
    fs.createReadStream(resolvedPath).pipe(res);
  } else {
    serveStream(req, res, resolvedPath);
  }
});

// ──────────────────────────────────────────────
// GET /api/jobs/:id/scenes/:sceneId/audio — Servir audio TTS de una escena
// ──────────────────────────────────────────────
router.get('/jobs/:id/scenes/:sceneId/audio', (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const job = jobRepository.findById(id!);

  if (!job || !job.script_json) {
    res.status(404).json({ error: 'Job or script not found' });

    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escena = job.script_json.escenas.find((e) => e.id === targetSceneId);

  if (!escena || !escena.audio_path || !fs.existsSync(escena.audio_path)) {
    res.status(404).json({ error: 'Scene audio not available' });

    return;
  }

  const resolvedPath = path.resolve(escena.audio_path);
  res.setHeader('Content-Type', 'audio/mpeg');
  fs.createReadStream(resolvedPath).pipe(res);
});

// ──────────────────────────────────────────────────────────────────
// POST /api/jobs/:id/scenes/:sceneId/audio/regenerate — Regenerar audio TTS de una escena
// ──────────────────────────────────────────────────────────────────
router.post('/jobs/:id/scenes/:sceneId/audio/regenerate', async (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const job = jobRepository.findById(id!);

  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'Job has no script' });
    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

  if (escenaIndex === -1) {
    res.status(404).json({ error: 'Scene not found' });
    return;
  }

  const escena = job.script_json.escenas[escenaIndex]!;

  // Permitir override del texto desde el body; si no se envía, usar el texto actual
  const textoVoz: string =
    typeof req.body?.texto_voz === 'string' && req.body.texto_voz.trim().length > 0
      ? req.body.texto_voz.trim()
      : escena.texto_voz;

  if (!textoVoz || textoVoz.trim().length === 0) {
    res.status(400).json({ error: 'Scene has no text' });
    return;
  }

  try {
    // Determinar proveedor TTS: prioridad body > job > env global
    const ttsProviderOverride = req.body?.tts_provider as TTSProvider | undefined;
    const effectiveTtsProvider: TTSProvider | undefined =
      ttsProviderOverride ?? (job.tts_provider as TTSProvider | undefined) ?? undefined;

    const tts = createTTSService(effectiveTtsProvider);

    // Borrar audio previo si existe
    if (escena.audio_path && fs.existsSync(escena.audio_path)) {
      try {
        fs.unlinkSync(escena.audio_path);
      } catch {}
    }
    // Borrar subtítulos previos (serán inválidos con el nuevo audio)
    if (escena.timestamps_srt && fs.existsSync(escena.timestamps_srt)) {
      try {
        fs.unlinkSync(escena.timestamps_srt);
      } catch {}
    }

    // Heredar parámetros de voz del job o del body
    const opts = job.options_json ?? {};
    const geminiVoice: string | undefined =
      req.body?.gemini_voice ?? opts.gemini_voice ?? undefined;
    const voiceInstructions: string | undefined =
      req.body?.voice_instructions ?? opts.voice_instructions ?? undefined;
    const voiceStyle: string | undefined = req.body?.voice_style ?? opts.voice_style ?? undefined;

    const result = await tts.generateAudio(
      textoVoz,
      targetSceneId,
      job.id,
      geminiVoice,
      voiceInstructions,
      voiceStyle,
    );

    // Actualizar la escena en el guión
    const textoSubtitulo: string =
      typeof req.body?.texto_subtitulo === 'string' && req.body.texto_subtitulo.trim().length > 0
        ? req.body.texto_subtitulo.trim()
        : escena.texto_subtitulo;

    const updatedEscenas = [...job.script_json.escenas];
    updatedEscenas[escenaIndex] = {
      ...escena,
      texto_voz: textoVoz,
      texto_subtitulo: textoSubtitulo,
      audio_path: result.file_path,
      duracion_audio_real_ms: result.duration_ms,
      // Limpiar subtítulos: se regenerarán en el siguiente render
      timestamps_srt: undefined,
      timestamps_json: undefined,
      // Invalidar clip preprocesado para que FFmpeg vuelva a crearlo
      broll_preprocessed_path: undefined,
    };

    const updatedScript = { ...job.script_json, escenas: updatedEscenas };
    jobRepository.updateScript(job.id, updatedScript);

    logger.info(
      `[Job:${job.id.substring(0, 8)}] Audio de escena ${targetSceneId} regenerado con éxito (${result.duration_ms}ms)`,
    );

    res.json({
      message: 'Audio regenerated successfully',
      scene_id: targetSceneId,
      audio_path: result.file_path,
      duration_ms: result.duration_ms,
      tts_provider: effectiveTtsProvider ?? process.env['TTS_PROVIDER'] ?? 'gemini',
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);

    logger.error(`[Job:${id}] Error regenerando audio escena ${sceneId}: ${errMsg}`);

    res.status(500).json({ error: `Error al regenerar audio: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// PUT /api/jobs/:id/scenes/:sceneId — Guardar cambios de una escena individual
// ──────────────────────────────────────────────
router.put('/jobs/:id/scenes/:sceneId', (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const job = jobRepository.findById(id!);

  if (!job || !job.script_json) {
    res.status(404).json({ error: 'Job o guión no encontrado' });

    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

  if (escenaIndex === -1) {
    res.status(404).json({ error: 'Escena no encontrada' });

    return;
  }

  const origEscena = job.script_json.escenas[escenaIndex]!;
  const body = req.body ?? {};

  const updatedEscenas = [...job.script_json.escenas];
  updatedEscenas[escenaIndex] = {
    ...origEscena,
    texto_voz: typeof body.texto_voz === 'string' ? body.texto_voz.trim() : origEscena.texto_voz,
    texto_subtitulo:
      typeof body.texto_subtitulo === 'string'
        ? body.texto_subtitulo.trim()
        : origEscena.texto_subtitulo,
    texto_pantalla:
      typeof body.texto_pantalla === 'string'
        ? body.texto_pantalla.trim()
        : origEscena.texto_pantalla,
    descripcion_visual_broll:
      typeof body.descripcion_visual_broll === 'string'
        ? body.descripcion_visual_broll.trim()
        : origEscena.descripcion_visual_broll,
    broll_keywords:
      typeof body.broll_keywords === 'string'
        ? body.broll_keywords.trim()
        : origEscena.broll_keywords,
    brolls: Array.isArray(body.brolls) ? body.brolls : origEscena.brolls,
  };

  const updatedScript = { ...job.script_json, escenas: updatedEscenas };
  jobRepository.updateScript(job.id, updatedScript);

  logger.info(
    `[Job:${job.id.substring(0, 8)}] Escena ${targetSceneId} guardada con éxito en la BD.`,
  );
  res.json({
    message: `Escena ${targetSceneId} guardada con éxito`,
    escena: updatedEscenas[escenaIndex],
  });
});

// ──────────────────────────────────────────────
// POST /api/jobs/:id/scenes/:sceneId/generate-broll-prompt — Sugerir prompt B-roll con LLM
// ──────────────────────────────────────────────
router.post(
  '/jobs/:id/scenes/:sceneId/generate-broll-prompt',
  async (req: Request, res: Response) => {
    const { id, sceneId } = req.params;
    const { broll_index, prompt_hint } = req.body as {
      broll_index?: number | string;
      prompt_hint?: string;
    };

    const job = jobRepository.findById(id!);

    if (!job || !job.script_json) {
      res.status(404).json({ error: 'Job o guión no encontrado' });

      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escena = job.script_json.escenas.find((e) => e.id === targetSceneId);

    if (!escena) {
      res.status(404).json({ error: 'Escena no encontrada' });

      return;
    }

    const escenas = job.script_json.escenas || [];
    const escenaIdx = escenas.findIndex((e) => e.id === targetSceneId);

    const targetBrollIdx =
      broll_index !== undefined && broll_index !== null ? parseInt(String(broll_index), 10) : 0;
    const currentTake =
      escena.brolls && escena.brolls[targetBrollIdx] ? escena.brolls[targetBrollIdx] : null;

    // Obtener otras tomas existentes en esta escena
    const brollsList = escena.brolls || [];
    const otherTakesInScene = brollsList
      .map((b, idx) => ({
        index: idx,
        label: `Toma ${idx + 1}`,
        descripcion_visual_broll:
          b.descripcion_visual_broll || (idx === 0 ? escena.descripcion_visual_broll : ''),
      }))
      .filter((t) => t.index !== targetBrollIdx && !!t.descripcion_visual_broll?.trim());

    // Si es toma 1 (> 0) y no había tomas en brollsList pero sí escena.descripcion_visual_broll
    if (
      targetBrollIdx > 0 &&
      !otherTakesInScene.some((t) => t.index === 0) &&
      escena.descripcion_visual_broll
    ) {
      otherTakesInScene.unshift({
        index: 0,
        label: 'Toma 1',
        descripcion_visual_broll: escena.descripcion_visual_broll,
      });
    }

    // Escenas adyacentes (anterior y siguiente)
    const prevEscena = escenaIdx > 0 ? escenas[escenaIdx - 1] : undefined;
    const nextEscena =
      escenaIdx >= 0 && escenaIdx < escenas.length - 1 ? escenas[escenaIdx + 1] : undefined;

    const previousScene = prevEscena
      ? {
          id: prevEscena.id,
          texto_voz: prevEscena.texto_voz,
          texto_pantalla: prevEscena.texto_pantalla,
          descripcion_visual_broll: prevEscena.descripcion_visual_broll,
        }
      : undefined;

    const nextScene = nextEscena
      ? {
          id: nextEscena.id,
          texto_voz: nextEscena.texto_voz,
          texto_pantalla: nextEscena.texto_pantalla,
          descripcion_visual_broll: nextEscena.descripcion_visual_broll,
        }
      : undefined;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { generateBrollPromptWithLLM } = require('../services/broll-prompt-generator.service');
      const result = await generateBrollPromptWithLLM({
        topic: job.topic,
        sceneId: targetSceneId,
        texto_voz: escena.texto_voz,
        texto_pantalla: escena.texto_pantalla,
        takeIndex: targetBrollIdx,
        totalTakes: escena.brolls?.length || 1,
        existingPrompt: currentTake?.descripcion_visual_broll || escena.descripcion_visual_broll,
        promptHint: prompt_hint,
        language:
          job.options_json?.language ||
          (job.options_json as any)?.idioma ||
          (job.script_json?.meta as any)?.idioma ||
          (job.script_json?.meta as any)?.language ||
          (job.script_json as any)?.options?.language ||
          'en',
        otherTakesInScene,
        previousScene,
        nextScene,
      });

      res.json({
        descripcion_visual_broll: result.descripcion_visual_broll,
        broll_keywords: result.broll_keywords,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error generando prompt B-roll: ${errMsg}` });
    }
  },
);

// ──────────────────────────────────────────────
// POST /api/jobs/:id/scenes/:sceneId/broll/generate-ia — Generar B-roll con IA de Gemini
// ──────────────────────────────────────────────
router.post('/jobs/:id/scenes/:sceneId/broll/generate-ia', async (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const { prompt, provider, broll_index } = req.body as {
    prompt?: string;
    provider?: string;
    broll_index?: number | string;
  };

  const job = jobRepository.findById(id!);

  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });

    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'El job no tiene un guión generado' });

    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

  if (escenaIndex === -1) {
    res.status(404).json({ error: 'Escena no encontrada' });

    return;
  }

  const targetEscena = job.script_json.escenas[escenaIndex]!;
  const targetBrollIdx =
    broll_index !== undefined && broll_index !== null
      ? parseInt(String(broll_index), 10)
      : undefined;

  let promptToUse =
    prompt && prompt.trim() !== '' ? prompt.trim() : targetEscena.descripcion_visual_broll;
  let targetDuration = targetEscena.duracion_escena_segundos;

  if (
    targetBrollIdx !== undefined &&
    !isNaN(targetBrollIdx) &&
    targetEscena.brolls &&
    targetEscena.brolls[targetBrollIdx]
  ) {
    const bItem = targetEscena.brolls[targetBrollIdx]!;

    if (!prompt || prompt.trim() === '') {
      promptToUse = bItem.descripcion_visual_broll || targetEscena.descripcion_visual_broll;
    }

    if (bItem.duracion_segundos) {
      targetDuration = bItem.duracion_segundos;
    } else {
      targetDuration =
        targetEscena.duracion_escena_segundos / Math.max(1, targetEscena.brolls.length);
    }
  }

  const activeProvider = provider ?? 'gemini';

  try {
    let imageService: any;

    if (activeProvider === 'google-flow') {
      const { FlowImageService } = require('../services/flow-image.service');
      imageService = new FlowImageService();
    } else {
      const { GeminiImageService } = require('../services/gemini-image.service');
      imageService = new GeminiImageService();
    }

    const aspectRatio = job.options_json?.video?.aspect_ratio || '9:16';
    const brollResult = await imageService.getBroll(
      promptToUse,
      targetSceneId,
      job.id,
      targetDuration,
      aspectRatio,
    );

    // Actualizar la escena en el guión
    const updatedEscenas = [...job.script_json.escenas];
    const currentEscena = updatedEscenas[escenaIndex]!;

    let updatedBrolls = currentEscena.brolls ? [...currentEscena.brolls] : undefined;
    if (targetBrollIdx !== undefined && !isNaN(targetBrollIdx)) {
      if (!updatedBrolls) {
        updatedBrolls = [
          {
            id: 'broll_0',
            descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
            broll_keywords: currentEscena.broll_keywords || '',
            duracion_segundos: currentEscena.duracion_escena_segundos,
            broll_path: currentEscena.broll_path,
            broll_type: currentEscena.broll_type,
            broll_source: currentEscena.broll_source,
            broll_preprocessed_path: currentEscena.broll_preprocessed_path,
          },
        ];
      }

      while (updatedBrolls.length <= targetBrollIdx) {
        const newIdx = updatedBrolls.length;
        updatedBrolls.push({
          id: `broll_${newIdx}`,
          descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
          broll_keywords: currentEscena.broll_keywords || '',
          duracion_segundos: currentEscena.duracion_escena_segundos / (targetBrollIdx + 1),
        });
      }
      updatedBrolls[targetBrollIdx] = {
        ...updatedBrolls[targetBrollIdx]!,
        descripcion_visual_broll: promptToUse,
        broll_path: brollResult.file_path,
        broll_type: brollResult.type,
        broll_source: activeProvider === 'google-flow' ? 'google-flow' : 'gemini',
        broll_provider: activeProvider === 'google-flow' ? 'google-flow' : 'gemini',
        broll_preprocessed_path: undefined,
      };
    }

    updatedEscenas[escenaIndex] = {
      ...currentEscena,
      descripcion_visual_broll:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? promptToUse
          : currentEscena.descripcion_visual_broll,
      broll_path:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? brollResult.file_path
          : currentEscena.broll_path,
      broll_type:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? brollResult.type
          : currentEscena.broll_type,
      broll_source:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? activeProvider === 'google-flow'
            ? 'google-flow'
            : 'gemini'
          : currentEscena.broll_source,
      broll_provider:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? activeProvider === 'google-flow'
            ? 'google-flow'
            : 'gemini'
          : currentEscena.broll_provider,
      broll_preprocessed_path:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? undefined
          : currentEscena.broll_preprocessed_path,
      brolls: updatedBrolls,
    };

    const updatedScript = {
      ...job.script_json,
      escenas: updatedEscenas,
    };

    jobRepository.updateScript(job.id, updatedScript);

    res.json({
      message: 'Imagen generada por IA asignada con éxito',
      broll_path: brollResult.file_path,
      provider: activeProvider,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error generando imagen con IA: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// GET /api/providers — Proveedores disponibles
// ──────────────────────────────────────────────
router.get('/providers', (_req: Request, res: Response) => {
  res.json({
    active: {
      llm: process.env['LLM_PROVIDER'] ?? 'gemini',
      tts: process.env['TTS_PROVIDER'] ?? 'gemini',
      image: process.env['IMAGE_PROVIDER'] ?? 'pexels',
    },
    available: {
      llm: ['openai', 'gemini', 'openrouter'],
      tts: ['elevenlabs', 'gemini', 'openai'],
      image: [
        'gemini',
        'pexels',
        'pixabay',
        'unsplash',
        'nasa',
        'coverr',
        'hybrid',
        'google-flow',
        'local',
      ],
    },
  });
});

// ──────────────────────────────────────────────
// GET /api/bgm — Listar pistas de música disponibles
// ──────────────────────────────────────────────
router.get('/bgm', (_req: Request, res: Response) => {
  const tracks = listBgmFiles().map((filePath) => ({
    filename: path.basename(filePath),
    path: filePath,
  }));
  res.json({
    total: tracks.length,
    tracks,
    modes: ['none', 'tone', 'random', 'specific', 'freesound'],
  });
});

// ──────────────────────────────────────────────
// POST /api/bgm/preview — Transmitir vista previa de audio BGM
// ──────────────────────────────────────────────
router.post('/bgm/preview', async (req: Request, res: Response) => {
  const {
    mode = 'freesound',
    track,
    tone,
  } = req.body as {
    mode?: string;
    track?: string;
    tone?: string;
  };

  try {
    // 1. Si se especificó una pista local específica
    if (mode === 'specific' && track) {
      const safeFilename = path.basename(track);
      const resourcesDir = path.join(getAppBaseDir(), 'resources', 'bgm');
      const localFilePath = path.join(resourcesDir, safeFilename);

      if (fs.existsSync(localFilePath)) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
        fs.createReadStream(localFilePath).pipe(res);

        return;
      }
    }

    // 2. Intentar vista previa desde Freesound
    const { FreesoundService } = require('../services/freesound.service');
    const axios = require('axios');
    const freesoundService = new FreesoundService();
    const query = track && track.trim() !== '' ? track : tone || 'educativo';
    const previewUrl = await freesoundService.getPreviewUrl(query);

    if (previewUrl) {
      const audioResp = await axios({
        method: 'GET',
        url: previewUrl,
        responseType: 'stream',
        timeout: 15000,
      });

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', 'inline; filename="bgm-preview.mp3"');
      audioResp.data.pipe(res);

      return;
    }

    // 3. Fallback: Servir pista local disponible
    const { selectBgmPath } = require('../utils/render-options');
    const fallbackPath = selectBgmPath(tone, { mode: 'random' });

    if (fallbackPath && fs.existsSync(fallbackPath)) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', 'inline; filename="bgm-preview-local.mp3"');
      fs.createReadStream(fallbackPath).pipe(res);

      return;
    }

    res.status(404).json({ error: 'No se pudo obtener la pista de vista previa BGM' });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al reproducir vista previa de BGM: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// POST /api/tts/preview — Generar preview corto de voz
// ──────────────────────────────────────────────
router.post('/tts/preview', async (req: Request, res: Response) => {
  const {
    text = 'Hola, este es un preview de voz para Short IA.',
    tts_provider,
    gemini_voice,
    voice_instructions,
    voice_style,
  } = req.body as {
    text?: string;
    tts_provider?: any;
    gemini_voice?: string;
    voice_instructions?: string;
    voice_style?: string;
  };

  const previewText = String(text).trim().slice(0, 220);
  if (previewText.length < 3) {
    res.status(400).json({ error: 'El texto de preview debe tener al menos 3 caracteres' });
    return;
  }

  const jobId = `preview-${Date.now()}`;
  try {
    const hasGeminiSpecificOptions = Boolean(gemini_voice || voice_instructions || voice_style);
    const effectiveProvider = (tts_provider ??
      (hasGeminiSpecificOptions ? 'gemini' : undefined)) as TTSProvider | undefined;
    const tts = createTTSService(effectiveProvider);
    const result = await tts.generateAudio(
      previewText,
      1,
      jobId,
      gemini_voice,
      voice_instructions,
      voice_style,
    );
    const buffer = await fs.promises.readFile(result.file_path);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', 'inline; filename="short-ia-voice-preview.mp3"');
    res.send(buffer);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al generar preview TTS: ${errMsg}` });
  } finally {
    const tempDir = getTempDir();
    await fs.promises
      .rm(path.resolve(tempDir, jobId), { recursive: true, force: true })
      .catch(() => {});
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/jobs/:id/subtitles — Regenerar subtítulos con estilo personalizado
// ──────────────────────────────────────────────────────────────────
router.post('/jobs/:id/subtitles', async (req: Request, res: Response) => {
  const { id } = req.params;
  const subtitleStyle = normalizeSubtitleStyle({
    ...req.body,
    ...(req.body?.subtitle_style ?? {}),
  });
  const bgmOptions = normalizeBgmOptions(req.body?.bgm);

  const job = jobRepository.findById(id);
  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'El job no tiene un guión generado' });
    return;
  }

  const outputDirConf = getOutputDir();
  const cleanVideoPath = path.resolve(outputDirConf, `${job.id}_clean.mp4`);
  const finalVideoPath = path.resolve(outputDirConf, `${job.id}.mp4`);

  if (!fs.existsSync(cleanVideoPath)) {
    res.status(400).json({ error: 'No se encontró el video limpio base para re-renderizar' });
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

      // Si no hay palabras limpias o si texto_subtitulo se definió a mano, recalcular timestamps heurísticos limpios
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
    const tempAssPath = path.join(tempAssDir, 'consolidado_re-render.ass');
    fs.writeFileSync(tempAssPath, consolidatedAssContent, 'utf-8');

    const selectedBgm = await resolveBgmPath(job.id, job.script_json.meta?.tono, bgmOptions);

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
      entregables: job.script_json.entregables, // Asegurar explícitamente que no se pierdan los entregables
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
      message: 'Subtítulos re-renderizados con éxito',
      job_id: job.id,
      output_path: finalVideoPath,
      subtitle_style: subtitleStyle,
      bgm: bgmOptions,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al re-renderizar subtítulos: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// GET /api/broll/search — Buscar videos en proveedores stock
// ──────────────────────────────────────────────
router.get('/broll/search', async (req: Request, res: Response) => {
  const { query, provider } = req.query as { query?: string; provider?: string };
  if (!query || query.trim() === '') {
    res.status(400).json({ error: 'El parámetro "query" es requerido' });
    return;
  }

  const cleanQuery = query.trim();
  const selectedProvider = (provider || 'all').toLowerCase();

  try {
    const { PexelsService } = require('../services/pexels.service');
    const { PixabayService } = require('../services/pixabay.service');
    const { CoverrService } = require('../services/coverr.service');
    const { NasaService } = require('../services/nasa.service');
    const { UnsplashService } = require('../services/unsplash.service');

    const pexelsService = new PexelsService();
    const pixabayService = new PixabayService();
    const coverrService = new CoverrService();
    const nasaService = new NasaService();
    const unsplashService = new UnsplashService();

    let pexelsResults: any[] = [];
    let pixabayResults: any[] = [];
    let coverrResults: any[] = [];
    let nasaResults: any[] = [];
    let unsplashResults: any[] = [];

    const tasks: Promise<void>[] = [];

    if (selectedProvider === 'all' || selectedProvider === 'pexels') {
      tasks.push(
        pexelsService
          .searchVideosList(cleanQuery)
          .then((r: any[]) => {
            pexelsResults = r;
          })
          .catch(() => {}),
      );
    }

    if (selectedProvider === 'all' || selectedProvider === 'pixabay') {
      tasks.push(
        pixabayService
          .searchVideosList(cleanQuery)
          .then((r: any[]) => {
            pixabayResults = r;
          })
          .catch(() => {}),
      );
    }

    if (selectedProvider === 'all' || selectedProvider === 'coverr') {
      tasks.push(
        coverrService
          .searchVideosList(cleanQuery)
          .then((r: any[]) => {
            coverrResults = r;
          })
          .catch(() => {}),
      );
    }

    if (selectedProvider === 'all' || selectedProvider === 'nasa') {
      tasks.push(
        nasaService
          .searchVideosList(cleanQuery)
          .then((r: any[]) => {
            nasaResults = r;
          })
          .catch(() => {}),
      );
    }

    if (selectedProvider === 'all' || selectedProvider === 'unsplash') {
      tasks.push(
        unsplashService
          .searchVideosList(cleanQuery)
          .then((r: any[]) => {
            unsplashResults = r;
          })
          .catch(() => {}),
      );
    }

    await Promise.all(tasks);

    const results = [
      ...pexelsResults,
      ...pixabayResults,
      ...coverrResults,
      ...nasaResults,
      ...unsplashResults,
    ].slice(0, 40);

    res.json({ results });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al buscar videos: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// POST /api/jobs/:id/scenes/:sceneId/broll — Asignar B-roll manual
// ──────────────────────────────────────────────
router.post('/jobs/:id/scenes/:sceneId/broll', async (req: Request, res: Response) => {
  const { id, sceneId } = req.params;
  const { download_url, broll_index } = req.body as {
    download_url?: string;
    broll_index?: number | string;
  };

  if (!download_url) {
    res.status(400).json({ error: 'El campo "download_url" es requerido en el cuerpo' });
    return;
  }

  const job = jobRepository.findById(id!);
  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'El job no tiene un guión generado' });
    return;
  }

  const targetSceneId = parseInt(sceneId!, 10);
  const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);
  if (escenaIndex === -1) {
    res.status(404).json({ error: 'Escena no encontrada' });
    return;
  }

  const targetBrollIdx =
    broll_index !== undefined && broll_index !== null
      ? parseInt(String(broll_index), 10)
      : undefined;

  try {
    // 1. Asegurar directorios temporales
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, job.id, 'broll');
    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    const localBrollPath =
      targetBrollIdx !== undefined && !isNaN(targetBrollIdx)
        ? path.join(brollDir, `escena_${targetSceneId}_toma_${targetBrollIdx + 1}.mp4`)
        : path.join(brollDir, `escena_${targetSceneId}.mp4`);

    // 2. Descargar el video de Stock
    const { PexelsService } = require('../services/pexels.service');
    const pexelsService = new PexelsService();
    await pexelsService.downloadFile(download_url, localBrollPath, job.id);

    // 3. Actualizar la ruta en el script del Job
    const updatedEscenas = [...job.script_json.escenas];
    const currentEscena = updatedEscenas[escenaIndex]!;

    let updatedBrolls = currentEscena.brolls ? [...currentEscena.brolls] : undefined;
    if (targetBrollIdx !== undefined && !isNaN(targetBrollIdx)) {
      if (!updatedBrolls) {
        updatedBrolls = [
          {
            id: 'broll_0',
            descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
            broll_keywords: currentEscena.broll_keywords || '',
            duracion_segundos: currentEscena.duracion_escena_segundos,
            broll_path: currentEscena.broll_path,
            broll_type: currentEscena.broll_type,
            broll_source: currentEscena.broll_source,
            broll_preprocessed_path: currentEscena.broll_preprocessed_path,
          },
        ];
      }
      while (updatedBrolls.length <= targetBrollIdx) {
        const newIdx = updatedBrolls.length;
        updatedBrolls.push({
          id: `broll_${newIdx}`,
          descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
          broll_keywords: currentEscena.broll_keywords || '',
          duracion_segundos: currentEscena.duracion_escena_segundos / (targetBrollIdx + 1),
        });
      }
      updatedBrolls[targetBrollIdx] = {
        ...updatedBrolls[targetBrollIdx]!,
        broll_path: localBrollPath,
        broll_type: 'video',
        broll_source: req.body?.source === 'pixabay' ? 'pixabay' : 'pexels',
        broll_preprocessed_path: undefined,
      };
    }

    updatedEscenas[escenaIndex] = {
      ...currentEscena,
      broll_path:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? localBrollPath
          : currentEscena.broll_path,
      broll_type: 'video',
      broll_source:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? req.body?.source === 'pixabay'
            ? 'pixabay'
            : 'pexels'
          : currentEscena.broll_source,
      broll_preprocessed_path:
        targetBrollIdx === undefined || targetBrollIdx === 0
          ? undefined
          : currentEscena.broll_preprocessed_path,
      brolls: updatedBrolls,
    };

    const updatedScript = {
      ...job.script_json,
      escenas: updatedEscenas,
    };

    jobRepository.updateScript(job.id, updatedScript);

    res.json({
      message: 'Video de B-roll asignado con éxito',
      broll_path: localBrollPath,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al descargar/asignar B-roll: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// POST /api/jobs/:id/scenes/:sceneId/broll/upload — Asignar material local
// ──────────────────────────────────────────────
router.post(
  '/jobs/:id/scenes/:sceneId/broll/upload',
  upload.single('file'),
  async (req: Request, res: Response) => {
    const { id, sceneId } = req.params;
    const job = jobRepository.findById(id!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });

      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Please upload a file in the multipart field "file"' });

      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

    if (escenaIndex === -1) {
      res.status(404).json({ error: 'Scene not found' });

      return;
    }

    const targetBrollIdx =
      req.body.broll_index !== undefined && req.body.broll_index !== null
        ? parseInt(String(req.body.broll_index), 10)
        : undefined;

    const originalExt = path.extname(req.file.originalname).toLowerCase();
    const isImage = req.file.mimetype.startsWith('image/');
    const ext = originalExt || (isImage ? '.jpg' : '.mp4');

    if (!['.mp4', '.mov', '.m4v', '.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      res.status(400).json({ error: 'Unsupported format. Use mp4, mov, jpg, jpeg, png, or webp.' });

      return;
    }

    try {
      const tempDir = getTempDir();
      const brollDir = path.resolve(tempDir, job.id, 'broll');

      await fs.promises.mkdir(brollDir, { recursive: true });
      const localBrollPath =
        targetBrollIdx !== undefined && !isNaN(targetBrollIdx)
          ? path.join(brollDir, `escena_${targetSceneId}_toma_${targetBrollIdx + 1}_local${ext}`)
          : path.join(brollDir, `escena_${targetSceneId}_local${ext}`);

      await fs.promises.writeFile(localBrollPath, req.file.buffer);

      const updatedEscenas = [...job.script_json.escenas];
      const currentEscena = updatedEscenas[escenaIndex]!;

      let updatedBrolls = currentEscena.brolls ? [...currentEscena.brolls] : undefined;

      if (targetBrollIdx !== undefined && !isNaN(targetBrollIdx)) {
        if (!updatedBrolls) {
          updatedBrolls = [
            {
              id: 'broll_0',
              descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
              broll_keywords: currentEscena.broll_keywords || '',
              duracion_segundos: currentEscena.duracion_escena_segundos,
              broll_path: currentEscena.broll_path,
              broll_type: currentEscena.broll_type,
              broll_source: currentEscena.broll_source,
              broll_preprocessed_path: currentEscena.broll_preprocessed_path,
            },
          ];
        }

        while (updatedBrolls.length <= targetBrollIdx) {
          const newIdx = updatedBrolls.length;

          updatedBrolls.push({
            id: `broll_${newIdx}`,
            descripcion_visual_broll: currentEscena.descripcion_visual_broll || '',
            broll_keywords: currentEscena.broll_keywords || '',
            duracion_segundos: currentEscena.duracion_escena_segundos / (targetBrollIdx + 1),
          });
        }

        updatedBrolls[targetBrollIdx] = {
          ...updatedBrolls[targetBrollIdx]!,
          broll_path: localBrollPath,
          broll_type: isImage ? 'image' : 'video',
          broll_source: 'local',
          broll_preprocessed_path: undefined,
        };
      }

      updatedEscenas[escenaIndex] = {
        ...currentEscena,
        broll_path:
          targetBrollIdx === undefined || targetBrollIdx === 0
            ? localBrollPath
            : currentEscena.broll_path,
        broll_type: isImage ? 'image' : 'video',
        broll_source:
          targetBrollIdx === undefined || targetBrollIdx === 0
            ? 'local'
            : currentEscena.broll_source,
        broll_preprocessed_path:
          targetBrollIdx === undefined || targetBrollIdx === 0
            ? undefined
            : currentEscena.broll_preprocessed_path,
        brolls: updatedBrolls,
      };

      const updatedScript = {
        ...job.script_json,
        escenas: updatedEscenas,
      };
      jobRepository.updateScript(job.id, updatedScript);

      res.json({
        message: 'Local media assigned successfully',
        broll_path: localBrollPath,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error assigning local media: ${errMsg}` });
    }
  },
);

// ──────────────────────────────────────────────
// GET /api/publish/youtube/status — Consultar estado OAuth de YouTube
// ──────────────────────────────────────────────
router.get('/publish/youtube/status', async (_req: Request, res: Response) => {
  const authenticated = youtubeService.isAuthenticated();
  let channelName: string | undefined = undefined;

  if (authenticated) {
    const info = await youtubeService.getChannelInfo();

    if (info) {
      channelName = info.channelName;
    }
  }

  res.json({ authenticated, channelName });
});

// ──────────────────────────────────────────────
// GET /api/publish/youtube/auth — Obtener link de OAuth
// ──────────────────────────────────────────────
router.get('/publish/youtube/auth', (_req: Request, res: Response) => {
  const url = youtubeService.getAuthUrl();

  res.redirect(url);
});

// ──────────────────────────────────────────────
// GET /api/publish/youtube/callback — Callback de Google OAuth
// ──────────────────────────────────────────────
router.get('/publish/youtube/callback', async (req: Request, res: Response) => {
  const code = req.query['code'] as string;

  if (!code) {
    res.status(400).send(i18nBackend.t('electron.youtube.missingCode'));

    return;
  }

  try {
    await youtubeService.handleCallback(code);

    const title = i18nBackend.t('electron.youtube.authSuccessTitle');
    const desc = i18nBackend.t('electron.youtube.authSuccessDesc');

    // Redirigir de vuelta a la WebUI con diseño limpio y texto traducido
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              text-align: center;
              padding: 50px 20px;
              background: #090d16;
              color: #f8fafc;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 70vh;
              margin: 0;
            }
            .card {
              background: #111827;
              border: 1px solid rgba(255, 255, 255, 0.1);
              border-radius: 16px;
              padding: 32px 28px;
              max-width: 420px;
              box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
            }
            h2 { color: #38bdf8; margin: 0 0 12px 0; font-size: 1.25rem; font-weight: 700; }
            p { color: #94a3b8; font-size: 0.88rem; line-height: 1.5; margin: 0; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>${title}</h2>
            <p>${desc}</p>
          </div>

          <script>
            setTimeout(() => {
              window.close();
            }, 2500);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).send(i18nBackend.t('electron.youtube.oauthError', { error: errMsg }));
  }
});

// ──────────────────────────────────────────────
// POST /api/jobs/:id/publish/youtube — Subir video de un Job a YouTube
// ──────────────────────────────────────────────
router.post('/jobs/:id/publish/youtube', async (req: Request, res: Response) => {
  const { id } = req.params;
  const job = jobRepository.findById(id!);

  if (!job) {
    res.status(404).json({ error: 'Job not found' });

    return;
  }

  if (!job.output_path || !fs.existsSync(job.output_path)) {
    res.status(400).json({ error: 'Video does not exist or rendering is not finished' });

    return;
  }

  if (!youtubeService.isAuthenticated()) {
    res.status(401).json({ error: 'YouTube authentication required.' });

    return;
  }

  // Extraer metadatos generados (soportando nombres en inglés o español)
  const yt = job.script_json?.entregables?.youtube as any;
  const title = yt?.titulo || yt?.title || job.topic || 'Short-IA Video';

  const description =
    yt?.descripcion ||
    yt?.description ||
    yt?.caption ||
    yt?.post_text ||
    'Short video automatically generated with Short-IA.';
  const tags = yt?.tags || yt?.hashtags || [];

  // Iniciar la subida de forma asíncrona (background) para no bloquear la request HTTP
  void (async () => {
    try {
      const result = await youtubeService.uploadVideo(
        path.resolve(job.output_path!),
        { title, description, tags },
        job.id,
      );

      if (result.success) {
        logger.info(
          `[Job:${job.id.substring(0, 8)}] YouTube publishing completed with ID: ${result.videoId}`,
        );
      } else {
        logger.error(
          `[Job:${job.id.substring(0, 8)}] YouTube publishing failed: ${result.error}`,
        );
      }
    } catch (err) {
      logger.error(
        `[Job:${job.id.substring(0, 8)}] Unexpected error in YouTube background worker: ${err}`,
      );
    }
  })();

  res.status(202).json({
    message: 'YouTube video upload initiated in background.',
    job_id: job.id,
    metadata: { title, description, tags },
  });
});

// ──────────────────────────────────────────────
// GET /api/jobs/:id/publish/youtube/status — Consultar estado y progreso de subida a YouTube
// ──────────────────────────────────────────────
router.get('/jobs/:id/publish/youtube/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const status = youtubeService.getUploadStatus(id!);

  if (!status) {
    res.status(404).json({ error: 'No active or registered upload found for this video' });

    return;
  }

  res.json(status);
});

// ──────────────────────────────────────────────
// POST /api/jobs/:id/regenerate-metadata — Regenerar metadatos para redes sociales
// ──────────────────────────────────────────────
router.post('/jobs/:id/regenerate-metadata', async (req: Request, res: Response) => {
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
    const { metadataService } = require('../services/metadata.service');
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
});

// ──────────────────────────────────────────────────────────────────
// POST /api/jobs/:id/regenerate-script — Regenerar guión usando feedback de la IA
// ──────────────────────────────────────────────────────────────────
router.post('/jobs/:id/regenerate-script', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { feedback } = req.body as { feedback?: string };

  if (!feedback || feedback.trim().length < 3) {
    res.status(400).json({ error: 'Feedback is required and must be at least 3 characters long' });

    return;
  }

  const job = jobRepository.findById(id!);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });

    return;
  }

  try {
    const continueOptions = parseJobCreateInput(req.body ?? {}, job.topic);
    continueOptions.feedback = feedback;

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
});

// ──────────────────────────────────────────────────────────────────
// FLOW BRIDGE — Puente de comunicación con la extensión de Chrome
// para generar imágenes gratuitamente vía Google Labs Flow
// ──────────────────────────────────────────────────────────────────

/**
 * GET /api/flow-bridge/pending
 * La extensión de Chrome hace polling a este endpoint cada ~1.5s.
 * Retorna la siguiente tarea pendiente o null si no hay.
 */
router.get('/flow-bridge/pending', (req: Request, res: Response) => {
  const { flowBridgeService } = require('../services/flow-bridge.service');
  const isPeek = req.query['peek'] === 'true' || req.query['peek'] === '1';
  const task = flowBridgeService.getNextTask(isPeek);

  res.json({ task });
});

/**
 * POST /api/flow-bridge/ack
 * La extensión envía este ACK inmediatamente al descargar una tarea
 * para confirmar su recepción y evitar reintentos/timeouts.
 */
router.post('/flow-bridge/ack', (req: Request, res: Response) => {
  const { flowBridgeService } = require('../services/flow-bridge.service');
  const { taskId } = req.body ?? {};

  if (!taskId) {
    res.status(400).json({ error: 'taskId is required', acknowledged: false });

    return;
  }

  const confirmed = flowBridgeService.acknowledgeTask(taskId);

  if (confirmed) {
    res.json({ message: 'Task reception acknowledged', taskId, acknowledged: true });
  } else {
    res.status(404).json({ error: 'Task not found or expired', taskId, acknowledged: false });
  }
});

/**
 * POST /api/flow-bridge/complete
 * La extensión envía aquí la imagen generada en base64.
 */
router.post('/flow-bridge/complete', (req: Request, res: Response) => {
  const { flowBridgeService } = require('../services/flow-bridge.service');
  const { taskId, imageBase64, mediaBase64, mimeType, mediaType, success, error } = req.body ?? {};

  if (!taskId) {
    res.status(400).json({ error: 'taskId is required', acknowledged: false });

    return;
  }

  const accepted = flowBridgeService.completeTask({
    taskId,
    imageBase64: mediaBase64 ?? imageBase64 ?? '',
    mimeType: mimeType ?? 'image/png',
    mediaType: mediaType ?? (mimeType?.includes('video') ? 'video' : 'image'),
    success: success ?? false,
    error: error ?? undefined,
  });

  if (accepted) {
    res.json({ message: 'Result accepted', taskId, acknowledged: true });
  } else {
    res.status(404).json({ error: 'Task not found or expired', taskId, acknowledged: false });
  }
});

/**
 * GET /api/flow-bridge/status
 * Retorna el estado de conexión de la extensión y la cola.
 */
router.get('/flow-bridge/status', (_req: Request, res: Response) => {
  const { flowBridgeService } = require('../services/flow-bridge.service');
  res.json(flowBridgeService.getStatus());
});

// ──────────────────────────────────────────────────────────────────
// GET /api/settings — Consultar configuración global
// ──────────────────────────────────────────────────────────────────
router.get('/settings', (_req: Request, res: Response) => {
  const { configService } = require('../services/config.service');

  res.json(configService.getPublicConfig());
});

// ──────────────────────────────────────────────────────────────────
// POST /api/settings — Actualizar configuración global
// ──────────────────────────────────────────────────────────────────
router.post('/settings', (req: Request, res: Response) => {
  const { configService } = require('../services/config.service');

  try {
    const updated = configService.updateConfig(req.body ?? {});
    res.json({ message: 'Settings saved successfully', settings: updated });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error saving settings: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/settings/test-key — Probar validez de una API Key en tiempo real
// ──────────────────────────────────────────────────────────────────
router.post('/settings/test-key', async (req: Request, res: Response) => {
  const { provider, key } = req.body ?? {};

  if (!provider) {
    res.status(400).json({ error: 'The "provider" field is required.' });

    return;
  }

  try {
    delete require.cache[require.resolve('../services/api-key-verifier.service')];
  } catch {}

  const { ApiKeyVerifierService } = require('../services/api-key-verifier.service');
  const result = await ApiKeyVerifierService.testKey(
    String(provider),
    key ? String(key) : undefined,
  );

  if (result) {
    try {
      const { settingsRepository } = require('../db/repository');
      const statusVal = result.success ? 'connected' : 'error';

      settingsRepository.setSetting(`STATUS_${String(provider).toUpperCase()}`, statusVal);
    } catch {}
  }

  res.json(result);
});

// ──────────────────────────────────────────────────────────────────
// GET /api/license/status — Consultar estado de activación de Gumroad
// ──────────────────────────────────────────────────────────────────
router.get('/license/status', (_req: Request, res: Response) => {
  try {
    delete require.cache[require.resolve('../services/license.service')];
  } catch {}

  const { LicenseService } = require('../services/license.service');

  res.json(LicenseService.getStatus());
});

// ──────────────────────────────────────────────────────────────────
// POST /api/license/verify — Validar y activar licencia con Gumroad
// ──────────────────────────────────────────────────────────────────
router.post('/license/verify', async (req: Request, res: Response) => {
  const { license_key, product_permalink } = req.body ?? {};

  if (!license_key) {
    res.status(400).json({ error: 'The "license_key" field is required.' });

    return;
  }

  const { LicenseService } = require('../services/license.service');
  const result = await LicenseService.verifyAndActivate(
    String(license_key),
    product_permalink ? String(product_permalink) : undefined,
  );

  res.json(result);
});

// ──────────────────────────────────────────────────────────────────
// POST /api/license/deactivate — Desactivar licencia localmente
// ──────────────────────────────────────────────────────────────────
router.post('/license/deactivate', (_req: Request, res: Response) => {
  const { LicenseService } = require('../services/license.service');

  res.json(LicenseService.deactivate());
});

// ──────────────────────────────────────────────────────────────────
// GET /api/settings/master-key — Consultar Clave Maestra activa
// ──────────────────────────────────────────────────────────────────
router.get('/settings/master-key', (_req: Request, res: Response) => {
  const { getMasterSecret } = require('../utils/encryption');
  res.json({ masterKey: getMasterSecret() });
});

// ──────────────────────────────────────────────────────────────────
// POST /api/settings/backup/export — Exportar copia de seguridad cifrada
// ──────────────────────────────────────────────────────────────────
router.post('/settings/backup/export', (req: Request, res: Response) => {
  try {
    const { password } = req.body ?? {};
    const { settingsRepository } = require('../db/repository');
    const { encryptText, decryptText, getMasterSecret } = require('../utils/encryption');

    const allSettings: Record<string, { value: string; is_secret: boolean }> =
      settingsRepository.getAllSettings();
    const cleanSettings: Record<string, string> = {};

    for (const [key, item] of Object.entries(allSettings)) {
      if (item && item.value !== undefined) {
        // Desencriptar valores secretos para que el paquete de backup contenga el valor original
        cleanSettings[key] = item.is_secret ? decryptText(item.value) : item.value;
      }
    }

    const payloadJson = JSON.stringify(cleanSettings);
    const encryptionSecret =
      password && String(password).trim() ? String(password).trim() : getMasterSecret();
    const encryptedData = encryptText(payloadJson, encryptionSecret);

    const backup = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      appName: 'Short-IA Studio',
      isCustomPassword: Boolean(password && String(password).trim()),
      data: encryptedData,
    };

    res.json({ success: true, backup });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ success: false, error: `Error exporting backup: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/settings/backup/restore — Restaurar copia de seguridad
// ──────────────────────────────────────────────────────────────────
router.post('/settings/backup/restore', (req: Request, res: Response) => {
  try {
    const { backup, password } = req.body ?? {};

    if (!backup || !backup.data) {
      res.status(400).json({
        success: false,
        error: 'The backup file is invalid or empty.',
      });

      return;
    }

    const { settingsRepository } = require('../db/repository');
    const { decryptText, encryptText, getMasterSecret } = require('../utils/encryption');
    const { configService } = require('../services/config.service');

    const decryptionSecret =
      password && String(password).trim() ? String(password).trim() : getMasterSecret();
    const decryptedJson = decryptText(backup.data, decryptionSecret);

    let parsedSettings: Record<string, string>;
    try {
      parsedSettings = JSON.parse(decryptedJson);

      if (typeof parsedSettings !== 'object' || parsedSettings === null) {
        throw new Error('Invalid structure');
      }
    } catch {
      res.status(400).json({
        success: false,
        requiresPassword: true,
        error:
          'Failed to decrypt backup. Requires source Master Key or password.',
      });

      return;
    }

    const SECRET_KEYS = new Set([
      'OPENAI_API_KEY',
      'GEMINI_API_KEY',
      'OPEN_ROUTER_API_KEY',
      'ELEVENLABS_API_KEY',
      'PEXELS_API_KEY',
      'PIXABAY_API_KEY',
      'UNSPLASH_API_KEY',
      'FREESOUND_API_KEY',
      'YOUTUBE_CLIENT_SECRET',
      'GUMROAD_LICENSE_KEY',
    ]);

    let restoredCount = 0;
    for (const [key, val] of Object.entries(parsedSettings)) {
      if (val === undefined || val === null) continue;

      const strVal = String(val);
      const isSecret = SECRET_KEYS.has(key);
      const dbVal = isSecret ? encryptText(strVal) : strVal;

      settingsRepository.setSetting(key, dbVal, isSecret);
      restoredCount++;
    }

    // Invalidar cache de configService
    try {
      delete require.cache[require.resolve('../services/config.service')];
    } catch {}

    res.json({
      success: true,
      message: 'Backup restored successfully.',
      restoredCount,
      settings: configService.getPublicConfig(),
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ success: false, error: `Error restoring backup: ${errMsg}` });
  }
});

export default router;
