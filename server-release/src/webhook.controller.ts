import crypto from 'crypto';
import { Request, Response } from 'express';
import { BuilderService } from './builder.service';
import { config } from './config';

export class WebhookController {
  /**
   * Endpoint receptor de Webhooks de GitHub.
   * POST /api/webhook/github
   */
  public static async handleGithubWebhook(req: Request, res: Response) {
    const signature = req.headers['x-hub-signature-256'] as string | undefined;
    const event = req.headers['x-github-event'] as string | undefined;

    // 1. Validar secreto de Webhook si está configurado
    if (config.githubWebhookSecret) {
      if (!signature) {
        res.status(401).json({ error: 'Falta la firma x-hub-signature-256' });

        return;
      }

      const hmac = crypto.createHmac('sha256', config.githubWebhookSecret);
      const rawBody =
        (req as unknown as { rawBody?: Buffer }).rawBody || Buffer.from(JSON.stringify(req.body));
      const digest = 'sha256=' + hmac.update(rawBody).digest('hex');

      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest))) {
        res.status(401).json({ error: 'Firma de GitHub inválida' });

        return;
      }
    }

    // 2. Procesar evento
    if (event === 'ping') {
      res.json({ message: 'Pong! Webhook configurado correctamente.' });

      return;
    }

    if (event === 'push' || event === 'release') {
      const ref = req.body?.ref as string | undefined; // ej. 'refs/tags/v0.1.8' o 'refs/heads/main'
      let targetTag: string | undefined;

      if (ref && ref.startsWith('refs/tags/')) {
        targetTag = ref.replace('refs/tags/', '');
      } else if (req.body?.release?.tag_name) {
        targetTag = req.body.release.tag_name;
      }

      console.log(`[Webhook] Evento ${event} recibido. Target tag: ${targetTag || 'main branch'}`);

      // Iniciar compilación en segundo plano
      const buildResult = await BuilderService.runBuild(targetTag);

      res.status(202).json({
        received: true,
        event,
        tag: targetTag || 'main',
        buildResult,
      });

      return;
    }

    res.json({ received: true, ignoredEvent: event });
  }

  /**
   * Endpoint para disparo manual de compilación protegido por clave API.
   * POST /api/build
   */
  public static async handleManualBuild(req: Request, res: Response) {
    const apiKey = (req.headers['x-api-key'] || req.query['api_key']) as string | undefined;

    if (!apiKey || apiKey !== config.adminApiKey) {
      res.status(401).json({ error: 'No autorizado. API key requerida.' });

      return;
    }

    const targetTag = req.body?.tag || (req.query['tag'] as string | undefined);
    const result = await BuilderService.runBuild(targetTag);

    res.status(result.success ? 202 : 400).json(result);
  }

  /**
   * Estado actual del builder
   * GET /api/build/status
   */
  public static getBuildStatus(_req: Request, res: Response) {
    res.json(BuilderService.getStatus());
  }
}
