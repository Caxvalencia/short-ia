import { Request, Response } from 'express';

export class FlowBridgeController {
  /**
   * GET /api/flow-bridge/pending
   * La extensión de Chrome hace polling a este endpoint cada ~1.5s.
   * Retorna la siguiente tarea pendiente o null si no hay.
   */
  static getPendingTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const isPeek = req.query['peek'] === 'true' || req.query['peek'] === '1';
    const task = flowBridgeService.getNextTask(isPeek);

    res.json({ task });
  }

  /**
   * POST /api/flow-bridge/ack
   * La extensión envía este ACK inmediatamente al descargar una tarea
   * para confirmar su recepción y evitar reintentos/timeouts.
   */
  static acknowledgeTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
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
  }

  /**
   * POST /api/flow-bridge/complete
   * La extensión envía aquí la imagen generada en base64.
   */
  static completeTask(req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    const { taskId, imageBase64, mediaBase64, mimeType, mediaType, success, error } =
      req.body ?? {};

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
  }

  /**
   * GET /api/flow-bridge/status
   * Retorna el estado de conexión de la extensión y la cola.
   */
  static getStatus(_req: Request, res: Response): void {
    const { flowBridgeService } = require('../../services/flow-bridge.service');
    res.json(flowBridgeService.getStatus());
  }

  /**
   * GET /api/flow-bridge/download
   * Descarga el paquete ZIP de la extensión de Chrome.
   */
  static downloadExtension(_req: Request, res: Response): void {
    const fs = require('fs');
    const path = require('path');
    const rootDir = path.resolve(__dirname, '../../..');
    const distZip = path.join(rootDir, 'dist', 'short-ia-extension.zip');
    const toolsDir = path.join(rootDir, 'tools', 'chrome-extension');

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="short-ia-flow-bridge.zip"');

    if (fs.existsSync(distZip)) {
      res.sendFile(distZip);

      return;
    }

    if (fs.existsSync(toolsDir)) {
      const AdmZip = require('adm-zip');
      const zip = new AdmZip();
      zip.addLocalFolder(toolsDir);
      const buffer = zip.toBuffer();
      res.send(buffer);

      return;
    }

    res.status(404).json({ error: 'Extensión no encontrada en el servidor' });
  }
}
