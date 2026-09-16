import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

import { jobRepository } from '../../db/repository';
import { i18nBackend } from '../../services/i18n.service';
import { YoutubeService } from '../../services/youtube.service';
import { logger } from '../../utils/logger';

const youtubeService = new YoutubeService();

export class YoutubeController {
  /**
   * GET /api/publish/youtube/status — Consultar estado OAuth de YouTube
   */
  static async getStatus(_req: Request, res: Response): Promise<void> {
    const authenticated = youtubeService.isAuthenticated();
    let channelName: string | undefined = undefined;

    if (authenticated) {
      const info = await youtubeService.getChannelInfo();

      if (info) {
        channelName = info.channelName;
      }
    }

    res.json({ authenticated, channelName });
  }

  /**
   * GET /api/publish/youtube/auth — Obtener link de OAuth
   */
  static getAuthUrl(_req: Request, res: Response): void {
    const url = youtubeService.getAuthUrl();

    if (_req.query['json'] === 'true' || _req.headers.accept?.includes('application/json')) {
      res.json({ url });

      return;
    }

    res.redirect(url);
  }

  /**
   * GET /api/publish/youtube/callback — Callback de Google OAuth
   */
  static async handleCallback(req: Request, res: Response): Promise<void> {
    const code = req.query['code'] as string;

    if (!code) {
      res.status(400).send(i18nBackend.t('electron.youtube.missingCode'));

      return;
    }

    try {
      await youtubeService.handleCallback(code);

      const title = i18nBackend.t('electron.youtube.authSuccessTitle');
      const desc = i18nBackend.t('electron.youtube.authSuccessDesc');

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
  }

  /**
   * POST /api/jobs/:id/publish/youtube — Subir video de un Job a YouTube
   */
  static async publishJob(req: Request, res: Response): Promise<void> {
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

    const yt = job.script_json?.entregables?.youtube as any;
    const title = yt?.titulo || yt?.title || job.topic || 'Short-IA Video';

    const description =
      yt?.descripcion ||
      yt?.description ||
      yt?.caption ||
      yt?.post_text ||
      'Short video automatically generated with Short-IA.';
    const tags = yt?.tags || yt?.hashtags || [];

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
  }

  /**
   * GET /api/jobs/:id/publish/youtube/status — Consultar estado y progreso de subida a YouTube
   */
  static getJobStatus(req: Request, res: Response): void {
    const { id } = req.params;
    const status = youtubeService.getUploadStatus(id!);

    if (!status) {
      res.status(404).json({ error: 'No active or registered upload found for this video' });
      return;
    }

    res.json(status);
  }
}
