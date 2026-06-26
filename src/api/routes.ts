import { Router, Request, Response, IRouter } from 'express';
import { pipelineOrchestrator } from '../pipeline/pipeline.orchestrator';
import { jobRepository } from '../db/repository';
import { getActiveLLMProvider } from '../services/llm.factory';
import path from 'path';
import fs from 'fs';

const router: IRouter = Router();

// ──────────────────────────────────────────────
// POST /api/jobs — Crear un nuevo job de video
// ──────────────────────────────────────────────
router.post('/jobs', (req: Request, res: Response) => {
  const { topic, tone, language, llm_provider, tts_provider, image_provider } = req.body as {
    topic?: string;
    tone?: string;
    language?: string;
    llm_provider?: string;
    tts_provider?: string;
    image_provider?: string;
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
  });

  // Ejecutar pipeline en background (sin await para no bloquear)
  void pipelineOrchestrator.run(job.id, topic.trim(), {
    topic: topic.trim(),
    tone,
    language,
    llm_provider,
    tts_provider,
    image_provider,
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

export default router;
