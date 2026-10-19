import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

import { jobRepository } from '../../db/repository';
import { configService } from '../../services/config.service';
import { createTTSService } from '../../services/tts.factory';
import { TTSProvider, VideoAspectRatio } from '../../types/script.types';
import { logger } from '../../utils/logger';
import { getAppBaseDir, getTempDir } from '../../utils/paths';

export function serveVideoStream(req: Request, res: Response, videoPath: string): void {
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

export class SceneController {
  /**
   * GET /api/jobs/:id/scenes/:sceneId/media — Servir video/imagen B-Roll de una escena
   */
  static getSceneMedia(req: Request, res: Response): void {
    const { id, sceneId } = req.params;
    const job = jobRepository.findById(id!);

    if (!job || !job.script_json) {
      res.status(404).json({ error: 'Job or script not found' });

      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escena = job.script_json.escenas.find((e) => e.id === targetSceneId);

    if (!escena) {
      res.status(404).json({ error: 'Scene not found' });

      return;
    }

    const brollIdx =
      req.query['broll_index'] !== undefined
        ? parseInt(String(req.query['broll_index']), 10)
        : undefined;

    const getValidPath = (p1?: string, p2?: string): string | undefined => {
      if (
        p1 &&
        (p1.startsWith('http://') ||
          p1.startsWith('https://') ||
          fs.existsSync(path.resolve(p1)) ||
          fs.existsSync(path.resolve(getAppBaseDir(), p1)))
      ) {
        return p1;
      }

      if (
        p2 &&
        (p2.startsWith('http://') ||
          p2.startsWith('https://') ||
          fs.existsSync(path.resolve(p2)) ||
          fs.existsSync(path.resolve(getAppBaseDir(), p2)))
      ) {
        return p2;
      }

      return p1 || p2;
    };

    let mediaPath: string | undefined = undefined;

    if (brollIdx !== undefined && !isNaN(brollIdx)) {
      if (escena.brolls && escena.brolls[brollIdx]) {
        const bItem = escena.brolls[brollIdx]!;

        mediaPath = getValidPath(bItem.broll_path, bItem.broll_preprocessed_path);

        if (!mediaPath && brollIdx === 0) {
          mediaPath = getValidPath(escena.broll_path, escena.broll_preprocessed_path);
        }
      } else if (brollIdx === 0) {
        mediaPath = getValidPath(escena.broll_path, escena.broll_preprocessed_path);
      }
    } else {
      mediaPath = getValidPath(escena.broll_path, escena.broll_preprocessed_path);

      if (!mediaPath && escena.brolls && escena.brolls.length > 0) {
        mediaPath = getValidPath(
          escena.brolls[0]?.broll_path,
          escena.brolls[0]?.broll_preprocessed_path,
        );
      }
    }

    if (!mediaPath) {
      res.status(404).json({ error: 'Media file not available' });

      return;
    }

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
      serveVideoStream(req, res, resolvedPath);
    }
  }

  /**
   * GET /api/jobs/:id/scenes/:sceneId/audio — Servir audio TTS de una escena
   */
  static getSceneAudio(req: Request, res: Response): void {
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
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/audio/regenerate — Regenerar audio TTS de una escena
   */
  static async regenerateSceneAudio(req: Request, res: Response): Promise<void> {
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

    const textoVoz: string =
      typeof req.body?.texto_voz === 'string' && req.body.texto_voz.trim().length > 0
        ? req.body.texto_voz.trim()
        : escena.texto_voz;

    if (!textoVoz || textoVoz.trim().length === 0) {
      res.status(400).json({ error: 'Scene has no text' });
      return;
    }

    try {
      const ttsProviderOverride = req.body?.tts_provider as TTSProvider | undefined;
      const effectiveTtsProvider: TTSProvider | undefined =
        ttsProviderOverride ?? (job.tts_provider as TTSProvider | undefined) ?? undefined;

      const tts = createTTSService(effectiveTtsProvider);

      if (escena.audio_path && fs.existsSync(escena.audio_path)) {
        try {
          fs.unlinkSync(escena.audio_path);
        } catch {}
      }
      if (escena.timestamps_srt && fs.existsSync(escena.timestamps_srt)) {
        try {
          fs.unlinkSync(escena.timestamps_srt);
        } catch {}
      }

      const opts = job.options_json ?? {};
      const voiceName: string | undefined = req.body?.voice ?? opts.voice ?? undefined;

      const voiceInstructions: string | undefined =
        req.body?.voice_instructions ?? opts.voice_instructions ?? undefined;

      const voiceStyle: string | undefined = req.body?.voice_style ?? opts.voice_style ?? undefined;

      const result = await tts.generateAudio(
        textoVoz,
        targetSceneId,
        job.id,
        voiceName,
        voiceInstructions,
        voiceStyle,
      );

      const textoSubtitulo: string =
        typeof req.body?.texto_subtitulo === 'string' && req.body.texto_subtitulo.trim().length > 0
          ? req.body.texto_subtitulo.trim()
          : escena.texto_subtitulo;

      const freshJob = jobRepository.findById(job.id) || job;
      const freshEscenas = freshJob.script_json
        ? [...freshJob.script_json.escenas]
        : [...job.script_json.escenas];
      const targetIdx = freshEscenas.findIndex((e) => e.id === targetSceneId);
      const actualIdx = targetIdx !== -1 ? targetIdx : escenaIndex;
      const baseEscena = freshEscenas[actualIdx] || escena;

      freshEscenas[actualIdx] = {
        ...baseEscena,
        texto_voz: textoVoz,
        texto_subtitulo: textoSubtitulo,
        audio_path: result.file_path,
        duracion_audio_real_ms: result.duration_ms,
        duracion_escena_segundos: result.duration_ms / 1000,
        timestamps_srt: undefined,
        timestamps_json: undefined,
        broll_preprocessed_path: undefined,
      };

      const updatedScript = { ...(freshJob.script_json || job.script_json), escenas: freshEscenas };
      jobRepository.updateScript(job.id, updatedScript);

      logger.info(
        `[Job:${job.id.substring(0, 8)}] Audio for scene ${targetSceneId} regenerated successfully (${result.duration_ms}ms)`,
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
      logger.error(`[Job:${id}] Error regenerating audio for scene ${sceneId}: ${errMsg}`);
      res.status(500).json({ error: `Error regenerating audio: ${errMsg}` });
    }
  }

  /**
   * PUT /api/jobs/:id/scenes/:sceneId — Guardar cambios de una escena individual
   */
  static updateScene(req: Request, res: Response): void {
    const { id, sceneId } = req.params;
    const job = jobRepository.findById(id!);

    if (!job || !job.script_json) {
      res.status(404).json({ error: 'Job or script not found' });
      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

    if (escenaIndex === -1) {
      res.status(404).json({ error: 'Scene not found' });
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
      broll_path: body.broll_path !== undefined ? body.broll_path : origEscena.broll_path,
      broll_type: body.broll_type !== undefined ? body.broll_type : origEscena.broll_type,
      broll_source: body.broll_source !== undefined ? body.broll_source : origEscena.broll_source,
      broll_preprocessed_path:
        body.broll_preprocessed_path !== undefined
          ? body.broll_preprocessed_path
          : origEscena.broll_preprocessed_path,
      brolls: Array.isArray(body.brolls) ? body.brolls : origEscena.brolls,
    };

    if (Array.isArray(body.brolls) && body.brolls.length > 0 && body.brolls[0]) {
      updatedEscenas[escenaIndex].broll_path =
        body.brolls[0].broll_path ?? updatedEscenas[escenaIndex].broll_path;
      updatedEscenas[escenaIndex].broll_type =
        body.brolls[0].broll_type ?? updatedEscenas[escenaIndex].broll_type;
      updatedEscenas[escenaIndex].broll_source =
        body.brolls[0].broll_source ?? updatedEscenas[escenaIndex].broll_source;
      updatedEscenas[escenaIndex].broll_preprocessed_path = body.brolls[0].broll_preprocessed_path;
    }

    const updatedScript = { ...job.script_json, escenas: updatedEscenas };
    jobRepository.updateScript(job.id, updatedScript);

    logger.info(`[Job:${job.id.substring(0, 8)}] Scene ${targetSceneId} saved successfully.`);
    res.json({
      message: `Scene ${targetSceneId} saved successfully`,
      escena: updatedEscenas[escenaIndex],
    });
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/generate-broll-prompt — Sugerir prompt B-roll con LLM
   */
  static async generateBrollPrompt(req: Request, res: Response): Promise<void> {
    const { id, sceneId } = req.params;
    const { broll_index, prompt_hint } = req.body as {
      broll_index?: number | string;
      prompt_hint?: string;
    };

    const job = jobRepository.findById(id!);

    if (!job || !job.script_json) {
      res.status(404).json({ error: 'Job or script not found' });
      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escena = job.script_json.escenas.find((e) => e.id === targetSceneId);

    if (!escena) {
      res.status(404).json({ error: 'Scene not found' });
      return;
    }

    const escenas = job.script_json.escenas || [];
    const escenaIdx = escenas.findIndex((e) => e.id === targetSceneId);

    const targetBrollIdx =
      broll_index !== undefined && broll_index !== null ? parseInt(String(broll_index), 10) : 0;
    const currentTake =
      escena.brolls && escena.brolls[targetBrollIdx] ? escena.brolls[targetBrollIdx] : null;

    const brollsList = escena.brolls || [];
    const otherTakesInScene = brollsList
      .map((b, idx) => ({
        index: idx,
        label: `Toma ${idx + 1}`,
        descripcion_visual_broll:
          b.descripcion_visual_broll || (idx === 0 ? escena.descripcion_visual_broll : ''),
      }))
      .filter((t) => t.index !== targetBrollIdx && !!t.descripcion_visual_broll?.trim());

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
      const {
        generateBrollPromptWithLLM,
      } = require('../../services/broll-prompt-generator.service');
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
        llm_provider:
          (req.body as any).llm_provider ||
          configService.getConfig().LLM_PROVIDER ||
          job.options_json?.llm_provider ||
          job.llm_provider,
        llm_model: (req.body as any).llm_model || job.options_json?.llm_model,
        openrouter_model:
          (req.body as any).openrouter_model || (job.options_json as any)?.openrouter_model,
      });

      res.json({
        descripcion_visual_broll: result.descripcion_visual_broll,
        broll_keywords: result.broll_keywords,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error generating B-roll prompt: ${errMsg}` });
    }
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/broll/generate-ia — Generar B-roll con IA de Gemini/Flow
   */
  static async generateIaBroll(req: Request, res: Response): Promise<void> {
    const { id, sceneId } = req.params;
    const { prompt, provider, broll_index } = req.body as {
      prompt?: string;
      provider?: string;
      broll_index?: number | string;
    };

    const job = jobRepository.findById(id!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });
      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

    if (escenaIndex === -1) {
      res.status(404).json({ error: 'Scene not found' });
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
        const { FlowImageService } = require('../../services/flow-image.service');
        imageService = new FlowImageService();
      } else {
        const { GeminiImageService } = require('../../services/gemini-image.service');
        imageService = new GeminiImageService();
      }

      const aspectRatio = job.options_json?.video?.aspect_ratio || VideoAspectRatio.PORTRAIT;
      const brollResult = await imageService.getBroll(
        promptToUse,
        targetSceneId,
        job.id,
        targetDuration,
        aspectRatio,
      );

      const freshJob = jobRepository.findById(job.id) || job;
      const freshEscenas = freshJob.script_json
        ? [...freshJob.script_json.escenas]
        : [...job.script_json.escenas];
      const targetIdx = freshEscenas.findIndex((e) => e.id === targetSceneId);
      const actualIdx = targetIdx !== -1 ? targetIdx : escenaIndex;
      const currentEscena = freshEscenas[actualIdx]!;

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

      freshEscenas[actualIdx] = {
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
        ...(freshJob.script_json || job.script_json),
        escenas: freshEscenas,
      };

      jobRepository.updateScript(job.id, updatedScript);

      res.json({
        message: 'AI generated image assigned successfully',
        broll_path: brollResult.file_path,
        provider: activeProvider,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error generating image with AI: ${errMsg}` });
    }
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/broll — Asignar B-roll manual
   */
  static async assignSceneBroll(req: Request, res: Response): Promise<void> {
    const { id, sceneId } = req.params;
    const { download_url, broll_index } = req.body as {
      download_url?: string;
      broll_index?: number | string;
    };

    if (!download_url) {
      res.status(400).json({ error: 'The "download_url" field is required in request body' });
      return;
    }

    const job = jobRepository.findById(id!);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });
      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);
    if (escenaIndex === -1) {
      res.status(404).json({ error: 'Scene not found' });
      return;
    }

    const targetBrollIdx =
      broll_index !== undefined && broll_index !== null
        ? parseInt(String(broll_index), 10)
        : undefined;

    try {
      const tempDir = getTempDir();
      const brollDir = path.resolve(tempDir, job.id, 'broll');
      if (!fs.existsSync(brollDir)) {
        fs.mkdirSync(brollDir, { recursive: true });
      }

      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const localBrollPath =
        targetBrollIdx !== undefined && !isNaN(targetBrollIdx)
          ? path.join(
              brollDir,
              `scene_${targetSceneId}_take_${targetBrollIdx + 1}_stock_${uniqueSuffix}.mp4`,
            )
          : path.join(brollDir, `scene_${targetSceneId}_stock_${uniqueSuffix}.mp4`);

      const { PexelsService } = require('../../services/pexels.service');
      const pexelsService = new PexelsService();
      await pexelsService.downloadFile(download_url, localBrollPath, job.id);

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
        message: 'B-roll video assigned successfully',
        broll_path: localBrollPath,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error downloading/assigning B-roll: ${errMsg}` });
    }
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/broll/upload — Asignar material local
   */
  static async uploadSceneBroll(req: Request, res: Response): Promise<void> {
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
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const localBrollPath =
        targetBrollIdx !== undefined && !isNaN(targetBrollIdx)
          ? path.join(
              brollDir,
              `scene_${targetSceneId}_take_${targetBrollIdx + 1}_local_${uniqueSuffix}${ext}`,
            )
          : path.join(brollDir, `scene_${targetSceneId}_local_${uniqueSuffix}${ext}`);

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
  }

  /**
   * POST /api/jobs/:id/scenes/:sceneId/broll/assign-library — Asignar material desde la biblioteca local
   */
  static async assignLibraryMedia(req: Request, res: Response): Promise<void> {
    const { id, sceneId } = req.params;
    const { filePath, sourceJobId, sourceSceneId, sourceBrollIndex, targetBrollIndex } = req.body;

    const job = jobRepository.findById(id!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    if (!job.script_json) {
      res.status(400).json({ error: 'Job does not have a generated script' });

      return;
    }

    const targetSceneId = parseInt(sceneId!, 10);
    const escenaIndex = job.script_json.escenas.findIndex((e) => e.id === targetSceneId);

    if (escenaIndex === -1) {
      res.status(404).json({ error: 'Scene not found' });

      return;
    }

    // Determine the source file
    let sourcePath = filePath;
    if (!sourcePath && sourceJobId && sourceSceneId !== undefined) {
      const sourceJob = jobRepository.findById(sourceJobId);

      if (sourceJob && sourceJob.script_json) {
        const sourceEscena = sourceJob.script_json.escenas.find(
          (e) => e.id === parseInt(sourceSceneId, 10),
        );

        if (sourceEscena) {
          const bIdx = sourceBrollIndex !== undefined ? parseInt(sourceBrollIndex, 10) : 0;

          if (sourceEscena.brolls && sourceEscena.brolls[bIdx]) {
            sourcePath =
              sourceEscena.brolls[bIdx]?.broll_path ||
              sourceEscena.brolls[bIdx]?.broll_preprocessed_path;
          } else {
            sourcePath = sourceEscena.broll_path || sourceEscena.broll_preprocessed_path;
          }
        }
      }
    }

    if (!sourcePath) {
      res.status(400).json({ error: 'Source media path is required' });

      return;
    }

    let resolvedSourcePath = path.resolve(sourcePath);

    if (!fs.existsSync(resolvedSourcePath)) {
      const baseDir = getAppBaseDir();
      const altPath = path.resolve(baseDir, sourcePath);

      if (fs.existsSync(altPath)) {
        resolvedSourcePath = altPath;
      } else {
        res.status(404).json({ error: 'Source media file not found on disk' });

        return;
      }
    }

    try {
      const tempDir = getTempDir();
      const brollDir = path.resolve(tempDir, job.id, 'broll');
      await fs.promises.mkdir(brollDir, { recursive: true });

      const ext = path.extname(resolvedSourcePath).toLowerCase() || '.mp4';
      const isImage = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const targetBrollIdx =
        targetBrollIndex !== undefined && targetBrollIndex !== null
          ? parseInt(String(targetBrollIndex), 10)
          : undefined;

      const localBrollPath =
        targetBrollIdx !== undefined && !isNaN(targetBrollIdx)
          ? path.join(
              brollDir,
              `scene_${targetSceneId}_take_${targetBrollIdx + 1}_lib_${uniqueSuffix}${ext}`,
            )
          : path.join(brollDir, `scene_${targetSceneId}_lib_${uniqueSuffix}${ext}`);

      // Copy source media into current job's broll directory
      await fs.promises.copyFile(resolvedSourcePath, localBrollPath);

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
          broll_source: req.body.source || 'library',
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
            ? req.body.source || 'library'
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
        message: 'Library media assigned successfully',
        broll_path: localBrollPath,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error assigning library media: ${errMsg}` });
    }
  }
}
