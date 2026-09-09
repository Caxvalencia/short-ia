import { i18nBackend } from '@i18n';
import { Provider } from '@short-ia/shared';
import { logger } from '../utils/logger';

export type FlowTaskPlatform = Provider.GOOGLE_FLOW | Provider.GEMINI_WEB | Provider.CHATGPT_WEB;
export type FlowTaskType = 'image' | 'video' | 'text';

/**
 * Tarea de generación (imagen, video o texto) que se encola para ser procesada
 * por la extensión de Chrome conectada a Google Labs Flow, Gemini Chat o ChatGPT.
 */
export interface FlowTask {
  /** ID único de la tarea */
  id: string;
  /** Tipo de tarea */
  type?: FlowTaskType;
  /** Plataforma destino */
  platform?: FlowTaskPlatform;
  /** Prompt para generar */
  prompt: string;
  /** Aspect ratio deseado (9:16, 16:9, 1:1) */
  aspectRatio?: string;
  /** Timestamp de creación */
  createdAt: number;
  /** ID del job que solicitó la imagen o texto */
  jobId?: string;
  /** ID de la escena dentro del job */
  sceneId?: number | string;
  /** Opciones adicionales */
  options?: Record<string, any>;
  /** Indica si la extensión ya confirmó la recepción */
  acknowledged?: boolean;
  /** Número de intento (1 a 3) */
  attempt?: number;
}

export interface FlowTaskResult {
  /** ID de la tarea completada */
  taskId: string;
  /** Imagen o video en base64 (PNG, JPEG, MP4) */
  imageBase64?: string;
  /** Respuesta de texto (si es tarea de LLM/guión) */
  textResponse?: string;
  /** MIME type (image/png, video/mp4, text/plain, etc.) */
  mimeType?: string;
  /** Tipo de contenido detectado ('image' | 'video' | 'text') */
  mediaType?: 'image' | 'video' | 'text';
  /** Indica si fue exitoso */
  success: boolean;
  /** Mensaje de error si falló */
  error?: string;
}

interface PendingPromise {
  task: FlowTask;
  resolve: (result: FlowTaskResult) => void;
  reject: (error: Error) => void;
  executionTimeoutId?: NodeJS.Timeout;
  ackTimeoutId?: NodeJS.Timeout;
  acknowledged: boolean;
}

class FlowBridgeService {
  /** Cola FIFO de tareas pendientes */
  private queue: FlowTask[] = [];

  /** Promesas pendientes indexadas por taskId */
  private pending: Map<string, PendingPromise> = new Map();

  /** Timestamp del último poll de la extensión */
  private lastExtensionPing: number = 0;

  /** Timeout de confirmación de recepción por la extensión (25 segundos por intento) */
  private readonly ACK_TIMEOUT_MS = 25000;

  /** Máximo número de intentos si no hay confirmación de recepción */
  private readonly MAX_ACK_ATTEMPTS = 3;

  /** Timeout de ejecución una vez confirmada la recepción (6 minutos max para video) */
  private readonly TASK_TIMEOUT_MS = 6 * 60 * 1000;

  /**
   * Encola una tarea de generación de texto (guión, ideas, prompts)
   * dirigida a la extensión (Gemini Chat o ChatGPT Web).
   */
  async enqueueText(
    prompt: string,
    platform: FlowTaskPlatform = Provider.GEMINI_WEB,
    options: Record<string, any> = {},
  ): Promise<string> {
    const result = await this.enqueue({
      prompt,
      type: 'text',
      platform,
      options,
    });

    if (!result.success || !result.textResponse) {
      throw new Error(
        result.error ||
          `[FlowBridge] La extensión no retornó una respuesta de texto válida desde ${platform}.`,
      );
    }

    return result.textResponse;
  }

  /**
   * Encola una nueva tarea de generación con sistema de envío-confirmación (handshake).
   * Si la extensión no confirma recepción tras 3 intentos (con 25s de timeout c/u),
   * la promesa se rechaza para permitir que el cliente use un proveedor de respaldo (fallback).
   */
  async enqueue(taskData: Omit<FlowTask, 'id' | 'createdAt'>): Promise<FlowTaskResult> {
    const baseId = `flow_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    for (let attempt = 1; attempt <= this.MAX_ACK_ATTEMPTS; attempt++) {
      const taskId = `${baseId}_att${attempt}`;
      const task: FlowTask = {
        ...taskData,
        platform: taskData.platform || Provider.GOOGLE_FLOW,
        type: taskData.type || 'image',
        id: taskId,
        createdAt: Date.now(),
        acknowledged: false,
        attempt,
      };

      logger.info(
        `[FlowBridge] Intento ${attempt}/${this.MAX_ACK_ATTEMPTS}: Encolando tarea ${taskId} (Tipo: ${task.type}, Plataforma: ${task.platform})...`,
      );

      try {
        const result = await this.executeAttempt(task, attempt);

        return result;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        const isAckTimeout = errorMsg.includes('ack timeout') || errorMsg.includes('no confirmó');

        if (isAckTimeout && attempt < this.MAX_ACK_ATTEMPTS) {
          logger.warn(
            `[FlowBridge] Intento ${attempt}/${this.MAX_ACK_ATTEMPTS} no verificado (sin confirmación de extensión). Reintentando encolado (${attempt + 1}/${this.MAX_ACK_ATTEMPTS})...`,
          );

          // Limpiar cola previo al nuevo intento
          this.queue = this.queue.filter((t) => t.id !== taskId);

          continue;
        }

        // Si falló por error durante la ejecución o se agotaron los intentos de ACK
        throw err;
      }
    }

    throw new Error(
      `[FlowBridge] La extensión de Chrome no confirmó la recepción de la tarea tras ${this.MAX_ACK_ATTEMPTS} intentos. Sin conexión con el navegador.`,
    );
  }

  private executeAttempt(task: FlowTask, attempt: number): Promise<FlowTaskResult> {
    return new Promise<FlowTaskResult>((resolve, reject) => {
      // Poner en cola para que la extensión la recoja vía GET /api/flow-bridge/pending
      this.queue.push(task);

      // 1. Timeout de ACK (recepción): si en 25s la extensión no responde a POST /api/flow-bridge/ack
      const ackTimeoutId = setTimeout(() => {
        const entry = this.pending.get(task.id);

        if (entry && !entry.acknowledged) {
          this.pending.delete(task.id);
          this.queue = this.queue.filter((t) => t.id !== task.id);

          logger.warn(
            `[FlowBridge] [Intento ${attempt}/${this.MAX_ACK_ATTEMPTS}] ACK Timeout: La extensión no confirmó la recepción de ${task.id} en ${this.ACK_TIMEOUT_MS / 1000}s.`,
          );

          reject(
            new Error(
              `FlowBridge ack timeout: la extensión no confirmó la recepción en el intento ${attempt}`,
            ),
          );
        }
      }, this.ACK_TIMEOUT_MS);

      this.pending.set(task.id, {
        task,
        resolve,
        reject,
        ackTimeoutId,
        acknowledged: false,
      });
    });
  }

  /**
   * La extensión envía una confirmación de recepción (ACK) cuando descarga la tarea.
   * `POST /api/flow-bridge/ack`
   */
  acknowledgeTask(taskId: string): boolean {
    this.lastExtensionPing = Date.now();
    const entry = this.pending.get(taskId);

    if (!entry) {
      logger.warn(i18nBackend.t('flowBridge.unknownTask', { taskId }));

      return false;
    }

    if (entry.acknowledged) {
      return true; // Ya confirmada previamente
    }

    entry.acknowledged = true;

    if (entry.ackTimeoutId) {
      clearTimeout(entry.ackTimeoutId);
      entry.ackTimeoutId = undefined;
    }

    // Iniciar timeout principal de ejecución (6 min)
    entry.executionTimeoutId = setTimeout(() => {
      this.pending.delete(taskId);
      logger.warn(`[FlowBridge] Timeout de ejecución para tarea ${taskId}.`);

      entry.reject(
        new Error(
          `[FlowBridge] Timeout: La extensión confirmó la tarea pero no envió el resultado en ${this.TASK_TIMEOUT_MS / 1000}s.`,
        ),
      );
    }, this.TASK_TIMEOUT_MS);

    logger.info(`[FlowBridge] Recepción de tarea confirmada por la extensión: ${taskId} ✓`);

    return true;
  }

  /**
   * Retorna la siguiente tarea pendiente de la cola (FIFO).
   * Si peek === true, solo la consulta sin removerla de la cola.
   * Si platform está definido, solo retorna tareas destinadas a esa plataforma.
   * Si la cola está vacía pero hay una tarea en proceso (acknowledged), la re-entrega para recuperación tras F5.
   */
  getNextTask(peek: boolean = false, platform?: string): FlowTask | null {
    this.lastExtensionPing = Date.now();

    const isMatch = (task: FlowTask) => {
      if (!platform) {
        return true;
      }

      const normPlatform = (platform || '').toLowerCase().replace(/[-_]/g, '');
      const taskPlatform = String(task.platform || Provider.GOOGLE_FLOW)
        .toLowerCase()
        .replace(/[-_]/g, '');

      if (normPlatform.includes('flow')) {
        return taskPlatform.includes('flow') || task.type === 'image' || task.type === 'video';
      }

      if (normPlatform.includes('gemini')) {
        return (
          taskPlatform.includes('gemini') ||
          (task.type === 'text' && !taskPlatform.includes('chatgpt'))
        );
      }

      if (normPlatform.includes('chatgpt')) {
        return taskPlatform.includes('chatgpt');
      }

      return taskPlatform === normPlatform;
    };

    if (peek) {
      if (this.queue.length > 0) {
        const candidate = this.queue.find(isMatch);

        if (candidate) {
          return candidate;
        }
      }

      for (const entry of this.pending.values()) {
        if (entry.task && isMatch(entry.task)) {
          return entry.task;
        }
      }

      return null;
    }

    if (this.queue.length > 0) {
      const index = this.queue.findIndex(isMatch);

      if (index !== -1) {
        const [task] = this.queue.splice(index, 1);

        return task ?? null;
      }
    }

    // Recuperación tras F5 / refresco: si no hay tareas nuevas en cola, pero hay una tarea activa pendiente de resultado
    for (const entry of this.pending.values()) {
      if (entry.acknowledged && entry.task && isMatch(entry.task)) {
        logger.info(
          `[FlowBridge] Re-entregando tarea activa tras refresco/reconexión de la extensión: ${entry.task.id}`,
        );

        return entry.task;
      }
    }

    return null;
  }

  /**
   * Recibe el resultado de una tarea completada por la extensión.
   */
  completeTask(result: FlowTaskResult): boolean {
    this.lastExtensionPing = Date.now();
    const pendingPromise = this.pending.get(result.taskId);

    if (!pendingPromise) {
      logger.warn(
        `[FlowBridge] Resultado recibido para tarea desconocida o expirada: ${result.taskId}`,
      );

      return false;
    }

    if (pendingPromise.executionTimeoutId) {
      clearTimeout(pendingPromise.executionTimeoutId);
    }

    if (pendingPromise.ackTimeoutId) {
      clearTimeout(pendingPromise.ackTimeoutId);
    }

    this.pending.delete(result.taskId);

    if (result.success) {
      logger.info(`[FlowBridge] Tarea completada exitosamente: ${result.taskId}`);
      pendingPromise.resolve(result);
    } else {
      logger.warn(`[FlowBridge] Tarea fallida: ${result.taskId} — ${result.error}`);
      pendingPromise.reject(new Error(result.error ?? 'Error desconocido en la extensión'));
    }

    return true;
  }

  /**
   * Indica si la extensión de Chrome está activamente conectada
   * (ha hecho polling en los últimos 15 segundos).
   */
  isExtensionOnline(): boolean {
    return Date.now() - this.lastExtensionPing < 15_000;
  }

  /**
   * Retorna estadísticas del estado actual del puente.
   */
  getStatus() {
    return {
      extensionOnline: this.isExtensionOnline(),
      lastPing: this.lastExtensionPing > 0 ? new Date(this.lastExtensionPing).toISOString() : null,
      queueLength: this.queue.length,
      pendingTasks: this.pending.size,
    };
  }
}

/** Instancia singleton del puente de comunicación */
export const flowBridgeService = new FlowBridgeService();
