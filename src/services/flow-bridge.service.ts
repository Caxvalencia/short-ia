import { logger } from '../utils/logger';

/**
 * Tarea de generación de imagen que se encola para ser procesada
 * por la extensión de Chrome conectada a Google Labs Flow.
 */
export interface FlowTask {
  /** ID único de la tarea */
  id: string;
  /** Prompt para generar la imagen */
  prompt: string;
  /** Aspect ratio deseado (9:16, 16:9, 1:1) */
  aspectRatio: string;
  /** Timestamp de creación */
  createdAt: number;
  /** ID del job que solicitó la imagen */
  jobId: string;
  /** ID de la escena dentro del job */
  sceneId: number;
}

export interface FlowTaskResult {
  /** ID de la tarea completada */
  taskId: string;
  /** Imagen o video en base64 (PNG, JPEG, MP4) */
  imageBase64: string;
  /** MIME type (image/png, video/mp4, etc.) */
  mimeType: string;
  /** Tipo de contenido detectado ('image' | 'video') */
  mediaType?: 'image' | 'video';
  /** Indica si fue exitoso */
  success: boolean;
  /** Mensaje de error si falló */
  error?: string;
}

interface PendingPromise {
  resolve: (result: FlowTaskResult) => void;
  reject: (error: Error) => void;
  timeoutId: NodeJS.Timeout;
}

class FlowBridgeService {
  /** Cola FIFO de tareas pendientes */
  private queue: FlowTask[] = [];

  /** Promesas pendientes indexadas por taskId */
  private pending: Map<string, PendingPromise> = new Map();

  /** Timestamp del último poll de la extensión */
  private lastExtensionPing: number = 0;

  /** Timeout por defecto para una tarea (6 minutos max para video) */
  private readonly TASK_TIMEOUT_MS = 6 * 60 * 1000;

  /**
   * Encola una nueva tarea de generación de imagen y retorna una promesa
   * que se resuelve cuando la extensión envía el resultado.
   */
  enqueue(task: Omit<FlowTask, 'id' | 'createdAt'>): Promise<FlowTaskResult> {
    const id = `flow_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const fullTask: FlowTask = {
      ...task,
      id,
      createdAt: Date.now(),
    };

    logger.info(`[FlowBridge] Tarea encolada: ${id} (Job: ${task.jobId}, Escena: ${task.sceneId})`);

    this.queue.push(fullTask);

    return new Promise<FlowTaskResult>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(id);
        // Remover de la cola si aún está ahí
        this.queue = this.queue.filter((t) => t.id !== id);

        logger.warn(
          `[FlowBridge] Timeout para tarea ${id}. La extensión de Chrome no respondió a tiempo.`,
        );

        reject(
          new Error(
            `[FlowBridge] Timeout: La extensión de Chrome no completó la tarea en ${this.TASK_TIMEOUT_MS / 1000}s. ` +
              'Verifica que la extensión esté activa y que tengas abierta la pestaña de Google Labs Flow.',
          ),
        );
      }, this.TASK_TIMEOUT_MS);

      this.pending.set(id, { resolve, reject, timeoutId });
    });
  }

  /**
   * Retorna la siguiente tarea pendiente de la cola (FIFO).
   * Llamado por la extensión de Chrome vía polling.
   */
  getNextTask(): FlowTask | null {
    this.lastExtensionPing = Date.now();

    if (this.queue.length === 0) return null;

    return this.queue.shift() ?? null;
  }

  /**
   * Recibe el resultado de una tarea completada por la extensión.
   */
  completeTask(result: FlowTaskResult): boolean {
    const pendingPromise = this.pending.get(result.taskId);

    if (!pendingPromise) {
      logger.warn(
        `[FlowBridge] Resultado recibido para tarea desconocida o expirada: ${result.taskId}`,
      );

      return false;
    }

    clearTimeout(pendingPromise.timeoutId);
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
   * (ha hecho polling en los últimos 10 segundos).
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
