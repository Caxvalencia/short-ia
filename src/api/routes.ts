import { Router, Request, Response, IRouter } from 'express';
import { pipelineOrchestrator } from '../pipeline/pipeline.orchestrator';
import { jobRepository } from '../db/repository';
import { getActiveLLMProvider } from '../services/llm.factory';
import { WhisperService } from '../services/whisper.service';
import { FFMpegService } from '../services/ffmpeg.service';
import path from 'path';
import fs from 'fs';

const router: IRouter = Router();

// ──────────────────────────────────────────────
// POST /api/jobs — Crear un nuevo job de video
// ──────────────────────────────────────────────
router.post('/jobs', (req: Request, res: Response) => {
  const {
    topic,
    tone,
    language,
    llm_provider,
    tts_provider,
    image_provider,
    gemini_voice,
    voice_instructions,
    voice_style,
    auto_mode,
  } = req.body as {
    topic?: string;
    tone?: string;
    language?: string;
    llm_provider?: string;
    tts_provider?: string;
    image_provider?: string;
    gemini_voice?: string;
    voice_instructions?: string;
    voice_style?: string;
    auto_mode?: boolean;
  };

  if (!topic || typeof topic !== 'string' || topic.trim().length < 3) {
    res.status(400).json({
      error: 'El campo "topic" es requerido y debe tener al menos 3 caracteres',
    });
    return;
  }

  // Crear job en la base de datos
  const job = pipelineOrchestrator.createJob({
    topic: topic.trim(),
    llm_provider,
    tts_provider,
    image_provider,
    tone,
    language,
    gemini_voice,
    voice_instructions,
    voice_style,
    auto_mode,
  });

  // Ejecutar pipeline en background (sin await para no bloquear)
  void pipelineOrchestrator.run(job.id, topic.trim(), {
    topic: topic.trim(),
    tone,
    language,
    llm_provider,
    tts_provider,
    image_provider,
    gemini_voice,
    voice_instructions,
    voice_style,
    auto_mode,
  });

  res.status(202).json({
    message: 'Job creado. El pipeline está corriendo en background.',
    job_id: job.id,
    status: job.status,
    llm_provider: llm_provider ?? getActiveLLMProvider(),
    _links: {
      status: `/api/jobs/${job.id}`,
      list: '/api/jobs',
    },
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
    has_video: job.output_path !== null,
    _links: {
      download: job.output_path ? `/api/output/${job.id}` : null,
    },
  });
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

  if (job.status !== 'step1_done' && job.status !== 'failed') {
    res.status(400).json({
      error: `El job no se puede reanudar. Estado actual: ${job.status}`,
    });
    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'No hay guión disponible para continuar el pipeline' });
    return;
  }

  // El frontend envía solo los campos editables (texto_voz, texto_pantalla, descripcion_visual_broll).
  // Hacemos un merge con el guión original para preservar duracion_escena_segundos y cualquier
  // otro campo necesario para los pasos 2-6 del pipeline.
  const editedGuion = req.body?.guion as
    | {
        escenas?: Array<{
          id: number;
          texto_voz?: string;
          texto_pantalla?: string;
          descripcion_visual_broll?: string;
        }>;
      }
    | undefined;

  let effectiveGuion = job.script_json;

  if (editedGuion?.escenas) {
    const mergedEscenas = job.script_json.escenas.map((origEscena) => {
      const editedEscena = editedGuion.escenas!.find((e) => e.id === origEscena.id);
      if (!editedEscena) return origEscena;
      // Solo sobreescribimos los campos de texto; el resto (duraciones, paths, timestamps) se preserva
      return {
        ...origEscena,
        texto_voz: editedEscena.texto_voz?.trim() || origEscena.texto_voz,
        texto_pantalla: editedEscena.texto_pantalla?.trim() || origEscena.texto_pantalla,
        descripcion_visual_broll:
          editedEscena.descripcion_visual_broll?.trim() || origEscena.descripcion_visual_broll,
      };
    });
    effectiveGuion = { ...job.script_json, escenas: mergedEscenas };
    // Persistir el guión mergeado en la BD
    jobRepository.updateScript(job.id, effectiveGuion);
  }

  // Extraer opciones de voz opcionales del body
  const { gemini_voice, voice_instructions, voice_style } = req.body as {
    gemini_voice?: string;
    voice_instructions?: string;
    voice_style?: string;
  };

  // Reanudar pipeline en background (sin await para no bloquear)
  void pipelineOrchestrator.resume(job.id, effectiveGuion, {
    topic: job.topic,
    gemini_voice,
    voice_instructions,
    voice_style,
  });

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
    .filter((j) => j.output_path && fs.existsSync(j.output_path))
    .map((j) => ({
      id: j.id,
      topic: j.topic,
      status: j.status,
      created_at: j.created_at,
      updated_at: j.updated_at,
      stream_url: `/api/output/${j.id}/stream`,
      download_url: `/api/output/${j.id}`,
    }));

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
    });
    fs.createReadStream(videoPath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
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

  const outputDirConf = process.env['OUTPUT_DIR'] ?? './output';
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
      image: ['gemini', 'pexels'],
    },
  });
});

// ──────────────────────────────────────────────────────────────────
// POST /api/jobs/:id/subtitles — Regenerar subtítulos con estilo personalizado
// ──────────────────────────────────────────────────────────────────
router.post('/jobs/:id/subtitles', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { font_name, font_size, position } = req.body as {
    font_name?: string;
    font_size?: number;
    position?: 'top' | 'center' | 'bottom';
  };

  const job = jobRepository.findById(id);
  if (!job) {
    res.status(404).json({ error: 'Job no encontrado' });
    return;
  }

  if (!job.script_json) {
    res.status(400).json({ error: 'El job no tiene un guión generado' });
    return;
  }

  const outputDirConf = process.env['OUTPUT_DIR'] ?? './output';
  const cleanVideoPath = path.resolve(outputDirConf, `${job.id}_clean.mp4`);
  const finalVideoPath = path.resolve(outputDirConf, `${job.id}.mp4`);

  if (!fs.existsSync(cleanVideoPath)) {
    res.status(400).json({ error: 'No se encontró el video limpio base para re-renderizar' });
    return;
  }

  try {
    const whisperService = new WhisperService();
    const ffmpegService = new FFMpegService();

    // 1. Generar nuevo contenido ASS
    let consolidatedAssContent = whisperService.getASSHeader(
      font_name || 'Arial Black',
      font_size || 150,
      position || 'bottom',
    );

    let timeOffsetSec = 0;
    for (const escena of job.script_json.escenas) {
      const words = escena.timestamps_json ?? [];
      consolidatedAssContent += whisperService.generateASSEvents(words, timeOffsetSec);
      timeOffsetSec += (escena.duracion_audio_real_ms ?? 0) / 1000;
    }

    // Escribir archivo ASS temporal
    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const tempAssDir = path.resolve(tempDir, job.id, 'subtitles');
    if (!fs.existsSync(tempAssDir)) {
      fs.mkdirSync(tempAssDir, { recursive: true });
    }
    const tempAssPath = path.join(tempAssDir, 'consolidado_re-render.ass');
    fs.writeFileSync(tempAssPath, consolidatedAssContent, 'utf-8');

    // 2. Determinar BGM
    const tono = (job.script_json.meta?.tono ?? 'educativo').toLowerCase();
    let bgmFilename = 'inspiring.mp3';
    if (tono.includes('dram') || tono.includes('serio') || tono.includes('tension')) {
      bgmFilename = 'dramatic.mp3';
    } else if (
      tono.includes('happy') ||
      tono.includes('energ') ||
      tono.includes('divert') ||
      tono.includes('alegre')
    ) {
      bgmFilename = 'happy.mp3';
    } else if (
      tono.includes('educ') ||
      tono.includes('info') ||
      tono.includes('inspir') ||
      tono.includes('standard')
    ) {
      bgmFilename = 'inspiring.mp3';
    }

    const bgmPath = path.resolve(process.cwd(), 'resources', 'bgm', bgmFilename);
    const selectedBgm = fs.existsSync(bgmPath) ? bgmPath : null;

    // 3. Quemar subtítulos
    await ffmpegService.burnSubtitles(
      cleanVideoPath,
      tempAssPath,
      finalVideoPath,
      job.id,
      selectedBgm,
    );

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
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al re-renderizar subtítulos: ${errMsg}` });
  }
});

// ──────────────────────────────────────────────
// GET /api/broll/search — Buscar videos en Pexels
// ──────────────────────────────────────────────
router.get('/broll/search', async (req: Request, res: Response) => {
  const { query } = req.query as { query?: string };
  if (!query || query.trim() === '') {
    res.status(400).json({ error: 'El parámetro "query" es requerido' });
    return;
  }

  try {
    const { PexelsService } = require('../services/pexels.service');
    const pexelsService = new PexelsService();
    const results = await pexelsService.searchVideosList(query.trim());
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
  const { download_url } = req.body as { download_url?: string };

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

  try {
    // 1. Asegurar directorios temporales
    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const brollDir = path.resolve(tempDir, job.id, 'broll');
    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    const localBrollPath = path.join(brollDir, `escena_${targetSceneId}.mp4`);

    // 2. Descargar el video de Pexels
    const { PexelsService } = require('../services/pexels.service');
    const pexelsService = new PexelsService();
    await pexelsService.downloadFile(download_url, localBrollPath, job.id);

    // 3. Actualizar la ruta en el script del Job
    const updatedEscenas = [...job.script_json.escenas];
    updatedEscenas[escenaIndex] = {
      ...updatedEscenas[escenaIndex]!,
      broll_path: localBrollPath,
      // Forzar que se invalide el clip preprocesado anterior para que FFmpeg lo re-genere
      broll_preprocessed_path: undefined,
    };

    const updatedScript = {
      ...job.script_json,
      escenas: updatedEscenas,
    };

    jobRepository.updateScript(job.id, updatedScript);

    // 4. Si el video ya fue renderizado o falló, relanzar automáticamente el renderizado
    const reTrigger = ['done', 'failed', 'step6_render', 'step5_done'].includes(job.status);
    if (reTrigger) {
      // Poner estado en step1_done para que la orquestación continúe desde el audio/broll
      // Pero dado que los archivos de audio e imágenes pueden haberse borrado,
      // se re-ejecutará de manera limpia reconstruyendo lo que falte.
      jobRepository.updateStatus(job.id, 'step1_done');
      void pipelineOrchestrator.run(job.id, job.topic, {
        topic: job.topic,
        auto_mode: true,
      });
    }

    res.json({
      message: 'Video de B-roll asignado con éxito',
      re_triggered: reTrigger,
      broll_path: localBrollPath,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: `Error al descargar/asignar B-roll: ${errMsg}` });
  }
});

export default router;

