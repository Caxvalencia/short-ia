import { Request, Response } from 'express';

export class FlowBridgeController {
  /**
   * GET /api/flow-bridge/pending
   * La extensión de Chrome hace polling a este endpoint cada ~1.5s.
   * Retorna la siguiente tarea pendiente o null si no hay.
   */
  static getPendingTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const { configService } = require('../../services/config.service');

    const isPeek = req.query['peek'] === 'true' || req.query['peek'] === '1';
    const platform = typeof req.query['platform'] === 'string' ? req.query['platform'] : undefined;
    const task = flowBridgeService.getNextTask(isPeek, platform);
    const language = configService.getConfig().APP_LANGUAGE || 'en';

    res.json({ task, language });
  }

  /**
   * POST /api/flow-bridge/ack
   * La extensión envía este ACK inmediatamente al descargar una tarea
   * para confirmar su recepción y evitar reintentos/timeouts.
   */
  static acknowledgeTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const { configService } = require('../../services/config.service');

    const { taskId } = req.body ?? {};
    const language = configService.getConfig().APP_LANGUAGE || 'en';

    if (!taskId) {
      res.status(400).json({ error: 'taskId is required', acknowledged: false, language });

      return;
    }

    const confirmed = flowBridgeService.acknowledgeTask(taskId);

    if (confirmed) {
      res.json({ message: 'Task reception acknowledged', taskId, acknowledged: true, language });
    } else {
      res
        .status(404)
        .json({ error: 'Task not found or expired', taskId, acknowledged: false, language });
    }
  }

  /**
   * POST /api/flow-bridge/complete
   * La extensión envía aquí la imagen generada en base64.
   */
  static completeTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const { configService } = require('../../services/config.service');
    const { taskId, imageBase64, mediaBase64, textResponse, mimeType, mediaType, success, error } =
      req.body ?? {};
    const language = configService.getConfig().APP_LANGUAGE || 'en';

    if (!taskId) {
      res.status(400).json({ error: 'taskId is required', acknowledged: false, language });

      return;
    }

    const accepted = flowBridgeService.completeTask({
      taskId,
      imageBase64: mediaBase64 ?? imageBase64 ?? '',
      textResponse: textResponse ?? undefined,
      mimeType: mimeType ?? (textResponse ? 'text/plain' : 'image/png'),
      mediaType:
        mediaType ?? (textResponse ? 'text' : mimeType?.includes('video') ? 'video' : 'image'),
      success: success ?? false,
      error: error ?? undefined,
    });

    if (accepted) {
      res.json({ message: 'Result accepted', taskId, acknowledged: true, language });
    } else {
      res
        .status(404)
        .json({ error: 'Task not found or expired', taskId, acknowledged: false, language });
    }
  }

  /**
   * GET /api/flow-bridge/status
   * Retorna el estado de conexión de la extensión y la cola.
   */
  static getStatus(_req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const { configService } = require('../../services/config.service');

    const status = flowBridgeService.getStatus();
    const language = configService.getConfig().APP_LANGUAGE || 'en';
    res.json({ ...status, language });
  }
}
