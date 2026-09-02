import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

import { jobRepository } from '../../db/repository';
import { createTTSService } from '../../services/tts.factory';
import { TTSProvider } from '../../types/script.types';
import { getAppBaseDir, getOutputDir, getTempDir } from '../../utils/paths';
import { listBgmFiles } from '../../utils/render-options';
import { serveVideoStream } from './scene.controller';

export class MediaController {
  /**
   * GET /api/output/:id — Descargar el video final
   */
  static downloadOutput(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    if (!job.output_path || !fs.existsSync(job.output_path)) {
      res.status(404).json({
        error: 'Video is not available yet',
        status: job.status,
      });

      return;
    }

    const filename = `short-ia-${job.id.slice(0, 8)}.mp4`;
    res.download(path.resolve(job.output_path), filename);
  }

  /**
   * GET /api/output — Galería: listar todos los videos disponibles
   */
  static listOutputs(_req: Request, res: Response): void {
    const jobs = jobRepository.findAll();

    const videos = jobs
      .filter((job) => job.output_path && fs.existsSync(job.output_path))
      .map((job) => {
        const yt = job.script_json?.entregables?.youtube as any;
        const title = yt?.titulo || yt?.title || job.topic || 'Short-IA Video';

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
  }

  /**
   * GET /api/output/:id/stream — Streaming de video con Range requests
   */
  static streamOutput(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job || !job.output_path || !fs.existsSync(job.output_path)) {
      res.status(404).json({ error: 'Video not available' });

      return;
    }

    serveVideoStream(req, res, path.resolve(job.output_path));
  }

  /**
   * GET /api/output/:id/stream/clean — Streaming de video limpio sin subtítulos
   */
  static streamCleanOutput(req: Request, res: Response): void {
    const job = jobRepository.findById(req.params['id']!);

    if (!job) {
      res.status(404).json({ error: 'Job not found' });

      return;
    }

    const outputDirConf = getOutputDir();
    const cleanVideoPath = path.resolve(outputDirConf, `${job.id}_clean.mp4`);

    if (!fs.existsSync(cleanVideoPath)) {
      if (job.output_path && fs.existsSync(job.output_path)) {
        serveVideoStream(req, res, path.resolve(job.output_path));
      } else {
        res.status(404).json({ error: 'Clean video not available' });
      }

      return;
    }

    serveVideoStream(req, res, cleanVideoPath);
  }

  /**
   * GET /api/providers — Proveedores disponibles
   */
  static getProviders(_req: Request, res: Response): void {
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
  }

  /**
   * GET /api/bgm — Listar pistas de música disponibles
   */
  static listBgm(_req: Request, res: Response): void {
    const tracks = listBgmFiles().map((filePath) => ({
      filename: path.basename(filePath),
      path: filePath,
    }));

    res.json({
      total: tracks.length,
      tracks,
      modes: ['none', 'tone', 'random', 'specific', 'freesound'],
    });
  }

  /**
   * POST /api/bgm/preview — Transmitir vista previa de audio BGM
   */
  static async previewBgm(req: Request, res: Response): Promise<void> {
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

      const { FreesoundService } = require('../../services/freesound.service');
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

      const { selectBgmPath } = require('../../utils/render-options');
      const fallbackPath = selectBgmPath(tone, { mode: 'random' });

      if (fallbackPath && fs.existsSync(fallbackPath)) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', 'inline; filename="bgm-preview-local.mp3"');
        fs.createReadStream(fallbackPath).pipe(res);

        return;
      }

      res.status(404).json({ error: 'Could not obtain BGM preview track' });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error playing BGM preview: ${errMsg}` });
    }
  }

  /**
   * GET /api/bgm/search — Buscar pistas de música y sonidos en múltiples proveedores
   */
  static async searchBgm(req: Request, res: Response): Promise<void> {
    try {
      const { query, provider, limit, page } = req.query as {
        query?: string;
        provider?: 'all' | 'jamendo' | 'freesound' | 'local';
        limit?: string;
        page?: string;
      };

      const { BgmSearchService } = require('../../services/bgm-search.service');
      const bgmSearchService = new BgmSearchService();
      const result = await bgmSearchService.search({
        query,
        provider,
        limit: limit ? parseInt(limit, 10) : 20,
        page: page ? parseInt(page, 10) : 1,
      });

      res.json(result);
    } catch (error: any) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error searching BGM: ${errMsg}` });
    }
  }

  /**
   * GET /api/bgm/stream — Streaming proxy de audio para reproductor en frontend
   */
  static async streamBgm(req: Request, res: Response): Promise<void> {
    const { url, track } = req.query as { url?: string; track?: string };

    try {
      if (track) {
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

      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        const axios = require('axios');
        const audioResp = await axios({
          method: 'GET',
          url,
          responseType: 'stream',
          timeout: 20000,
        });

        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', 'inline; filename="bgm-stream.mp3"');
        audioResp.data.pipe(res);

        return;
      }

      res.status(404).json({ error: 'Audio source not found' });
    } catch (error: any) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error streaming audio: ${errMsg}` });
    }
  }

  /**
   * POST /api/tts/preview — Generar preview corto de voz
   */
  static async previewTts(req: Request, res: Response): Promise<void> {
    const {
      text = 'Hola, este es un preview de voz para Short IA.',
      tts_provider,
      tts_model,
      voice,
      voice_instructions,
      voice_style,
    } = req.body as {
      text?: string;
      tts_provider?: any;
      tts_model?: string;
      voice?: string;
      voice_instructions?: string;
      voice_style?: string;
    };

    const previewText = String(text).trim().slice(0, 220);
    if (previewText.length < 3) {
      res.status(400).json({ error: 'Preview text must be at least 3 characters long' });

      return;
    }

    const jobId = `preview-${Date.now()}`;
    try {
      const hasGeminiSpecificOptions = Boolean(voice || voice_instructions || voice_style);
      const effectiveProvider = (tts_provider ??
        (hasGeminiSpecificOptions ? 'gemini' : undefined)) as TTSProvider | undefined;
      const tts = createTTSService(effectiveProvider, tts_model);

      const result = await tts.generateAudio(
        previewText,
        1,
        jobId,
        voice,
        voice_instructions,
        voice_style,
      );
      const buffer = await fs.promises.readFile(result.file_path);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', 'inline; filename="short-ia-voice-preview.mp3"');
      res.send(buffer);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error generating TTS preview: ${errMsg}` });
    } finally {
      const tempDir = getTempDir();

      await fs.promises
        .rm(path.resolve(tempDir, jobId), { recursive: true, force: true })
        .catch(() => {});
    }
  }

  /**
   * GET /api/broll/search — Buscar videos en proveedores stock
   */
  static async searchBroll(req: Request, res: Response): Promise<void> {
    const { query, provider } = req.query as { query?: string; provider?: string };

    if (!query || query.trim() === '') {
      res.status(400).json({ error: 'The "query" parameter is required' });

      return;
    }

    const cleanQuery = query.trim();
    const selectedProvider = (provider || 'all').toLowerCase();

    try {
      const { PexelsService } = require('../../services/pexels.service');
      const { PixabayService } = require('../../services/pixabay.service');
      const { CoverrService } = require('../../services/coverr.service');
      const { NasaService } = require('../../services/nasa.service');
      const { UnsplashService } = require('../../services/unsplash.service');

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
      res.status(500).json({ error: `Error searching videos: ${errMsg}` });
    }
  }

  /**
   * GET /api/media/library — Listar tomas/escenas previas disponibles en disco para reutilización
   */
  static listMediaLibrary(req: Request, res: Response): void {
    try {
      const query = ((req.query['query'] as string) || '').toLowerCase().trim();
      const filterType = ((req.query['type'] as string) || 'all').toLowerCase(); // 'all' | 'video' | 'image'

      const jobs = jobRepository.findAll();
      const items: Array<{
        id: string;
        jobId: string;
        jobTopic: string;
        sceneId: number;
        takeIndex: number;
        description: string;
        keywords: string;
        type: 'video' | 'image';
        source: string;
        mediaUrl: string;
        filePath: string;
        createdAt: string;
      }> = [];

      const seenPaths = new Set<string>();

      for (const job of jobs) {
        if (!job.script_json || !job.script_json.escenas) {
          continue;
        }

        for (const escena of job.script_json.escenas) {
          const brolls =
            escena.brolls && escena.brolls.length > 0
              ? escena.brolls
              : [
                  {
                    id: 'broll_0',
                    descripcion_visual_broll: escena.descripcion_visual_broll || '',
                    broll_keywords: escena.broll_keywords || '',
                    broll_path: escena.broll_path,
                    broll_type: escena.broll_type,
                    broll_source: escena.broll_source,
                    broll_preprocessed_path: escena.broll_preprocessed_path,
                  },
                ];

          brolls.forEach((bItem, takeIdx) => {
            const rawPath = bItem.broll_path || bItem.broll_preprocessed_path;

            if (!rawPath) {
              return;
            }

            // Resolve file path on disk
            let resolvedPath = path.resolve(rawPath);

            if (!fs.existsSync(resolvedPath)) {
              const baseDir = getAppBaseDir();
              const altPath = path.resolve(baseDir, rawPath);

              if (fs.existsSync(altPath)) {
                resolvedPath = altPath;
              } else {
                return; // File doesn't exist on disk, skip
              }
            }

            if (seenPaths.has(resolvedPath)) return;
            seenPaths.add(resolvedPath);

            const ext = path.extname(resolvedPath).toLowerCase();
            const isImage =
              ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) || bItem.broll_type === 'image';
            const mediaType: 'video' | 'image' = isImage ? 'image' : 'video';

            if (filterType === 'video' && mediaType !== 'video') return;
            if (filterType === 'image' && mediaType !== 'image') return;

            const desc = bItem.descripcion_visual_broll || escena.descripcion_visual_broll || '';
            const keywords = bItem.broll_keywords || escena.broll_keywords || '';
            const topic = job.topic || '';

            if (query) {
              const match =
                topic.toLowerCase().includes(query) ||
                desc.toLowerCase().includes(query) ||
                keywords.toLowerCase().includes(query) ||
                (bItem.broll_source || '').toLowerCase().includes(query) ||
                path.basename(resolvedPath).toLowerCase().includes(query);

              if (!match) return;
            }

            items.push({
              id: `${job.id}_scene_${escena.id}_take_${takeIdx}`,
              jobId: job.id,
              jobTopic: topic,
              sceneId: escena.id,
              takeIndex: takeIdx,
              description: desc,
              keywords: keywords,
              type: mediaType,
              source: bItem.broll_source || 'local',
              mediaUrl: `/api/jobs/${job.id}/scenes/${escena.id}/media?broll_index=${takeIdx}`,
              filePath: resolvedPath,
              createdAt: job.created_at,
            });
          });
        }
      }

      // Sort newest first
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        items,
        total: items.length,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `Error listing media library: ${errMsg}` });
    }
  }
}
