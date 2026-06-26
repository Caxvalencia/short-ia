import { Router, Request, Response, IRouter } from "express";
import { pipelineOrchestrator } from "../pipeline/pipeline.orchestrator";
import { jobRepository } from "../db/repository";
import { getActiveLLMProvider } from "../services/llm.factory";
import path from "path";
import fs from "fs";

const router: IRouter = Router();

// ──────────────────────────────────────────────
// POST /api/jobs — Crear un nuevo job de video
// ──────────────────────────────────────────────
router.post("/jobs", (req: Request, res: Response) => {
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

  if (!topic || typeof topic !== "string" || topic.trim().length < 3) {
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
    message: "Job creado. El pipeline está corriendo en background.",
    job_id: job.id,
    status: job.status,
    llm_provider: llm_provider ?? getActiveLLMProvider(),
    _links: {
      status: `/api/jobs/${job.id}`,
      list: "/api/jobs",
    },
  });
});

// ──────────────────────────────────────────────
// GET /api/jobs — Listar todos los jobs
// ──────────────────────────────────────────────
router.get("/jobs", (_req: Request, res: Response) => {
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
router.get("/jobs/:id", (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params["id"]!);

  if (!job) {
    res.status(404).json({ error: "Job no encontrado" });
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
router.post("/jobs/:id/continue", (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params["id"]!);

  if (!job) {
    res.status(404).json({ error: "Job no encontrado" });
    return;
  }

  if (job.status !== "step1_done" && job.status !== "failed") {
    res.status(400).json({
      error: `El job no se puede reanudar. Estado actual: ${job.status}`,
    });
    return;
  }

  if (!job.script_json) {
    res
      .status(400)
      .json({ error: "No hay guión disponible para continuar el pipeline" });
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
      const editedEscena = editedGuion.escenas!.find(
        (e) => e.id === origEscena.id,
      );
      if (!editedEscena) return origEscena;
      // Solo sobreescribimos los campos de texto; el resto (duraciones, paths, timestamps) se preserva
      return {
        ...origEscena,
        texto_voz: editedEscena.texto_voz?.trim() || origEscena.texto_voz,
        texto_pantalla:
          editedEscena.texto_pantalla?.trim() || origEscena.texto_pantalla,
        descripcion_visual_broll:
          editedEscena.descripcion_visual_broll?.trim() ||
          origEscena.descripcion_visual_broll,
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
    message:
      "Pipeline reanudado. Los pasos 2-6 están procesando en background.",
    job_id: job.id,
    _links: { status: `/api/jobs/${job.id}` },
  });
});

// ──────────────────────────────────────────────────────────────────
// DELETE /api/jobs/:id — Eliminar job y video del disco
// ──────────────────────────────────────────────────────────────────
router.delete("/jobs/:id", (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params["id"]!);

  if (!job) {
    res.status(404).json({ error: "Job no encontrado" });
    return;
  }

  // Eliminar el video del disco si existe
  if (job.output_path) {
    const resolvedPath = path.resolve(job.output_path);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  }

  jobRepository.deleteById(job.id);
  res.json({ message: "Job eliminado correctamente", id: job.id });
});

// ──────────────────────────────────────────────
// GET /api/output/:id — Descargar el video final
// ──────────────────────────────────────────────
router.get("/output/:id", (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params["id"]!);

  if (!job) {
    res.status(404).json({ error: "Job no encontrado" });
    return;
  }

  if (!job.output_path || !fs.existsSync(job.output_path)) {
    res.status(404).json({
      error: "El video aún no está disponible",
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
router.get("/output", (_req: Request, res: Response) => {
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

// ──────────────────────────────────────────────
// GET /api/output/:id/stream — Streaming de video con Range requests
// ──────────────────────────────────────────────
router.get("/output/:id/stream", (req: Request, res: Response) => {
  const job = jobRepository.findById(req.params["id"]!);

  if (!job || !job.output_path || !fs.existsSync(job.output_path)) {
    res.status(404).json({ error: "Video no disponible" });
    return;
  }

  const videoPath = path.resolve(job.output_path);
  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers["range"];

  if (range) {
    // Parsear cabecera Range: bytes=start-end
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0]!, 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": "video/mp4",
    });
    fs.createReadStream(videoPath, { start, end }).pipe(res);
  } else {
    // Devolver el archivo completo si no hay Range
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(videoPath).pipe(res);
  }
});

// ──────────────────────────────────────────────
// GET /api/providers — Proveedores disponibles
// ──────────────────────────────────────────────
router.get("/providers", (_req: Request, res: Response) => {
  res.json({
    active: {
      llm: process.env["LLM_PROVIDER"] ?? "gemini",
      tts: process.env["TTS_PROVIDER"] ?? "gemini",
      image: process.env["IMAGE_PROVIDER"] ?? "pexels",
    },
    available: {
      llm: ["openai", "gemini", "openrouter"],
      tts: ["elevenlabs", "gemini", "openai"],
      image: ["gemini", "pexels"],
    },
  });
});

export default router;
