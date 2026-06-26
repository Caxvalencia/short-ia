import { logger } from '../utils/logger';
import ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs';

export class FFMpegService {
  private width: number;
  private height: number;
  private fps: number;

  constructor() {
    this.width = parseInt(process.env['VIDEO_WIDTH'] ?? '1080', 10);
    this.height = parseInt(process.env['VIDEO_HEIGHT'] ?? '1920', 10);
    this.fps = parseInt(process.env['VIDEO_FPS'] ?? '30', 10);
  }

  /**
   * Pre-procesa un clip individual de B-Roll (video o imagen) para adaptarlo a la
   * resolución vertical de salida, frecuencia de cuadros (FPS) y duración de la escena.
   */
  async preprocessClip(
    inputPath: string,
    isImage: boolean,
    durationSeconds: number,
    outputPath: string,
    jobId: string
  ): Promise<void> {
    logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Preprocesando clip visual ${isImage ? '(Imagen)' : '(Video)'}: ${path.basename(inputPath)}`);
    logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Parámetros: duracion=${durationSeconds}s, resolucion=${this.width}x${this.height}, fps=${this.fps}`);

    return new Promise<void>((resolve, reject) => {
      const command = ffmpeg(inputPath);

      if (isImage) {
        // Para imágenes: forzar loop infinito como entrada
        command.inputOptions(['-loop', '1']);
      } else {
        // Para videos: forzar bucle infinito de entrada antes de aplicar filtros y trim
        command.inputOptions(['-stream_loop', '-1']);
      }

      // Aplicar filtros de redimensionamiento vertical exacto y FPS sin deformar
      command.videoFilters([
        `scale=${this.width}:${this.height}:force_original_aspect_ratio=increase`,
        `crop=${this.width}:${this.height}`,
        `fps=${this.fps}`
      ]);

      // Opciones de codificación final
      const outputOpts = [
        '-t', durationSeconds.toFixed(3), // Recorte de tiempo exacto al milisegundo
        '-pix_fmt', 'yuv420p',           // Formato de pixel estándar universal
        '-c:v', 'libx264'                // Forzar codificación H.264
      ];

      if (!isImage) {
        // Quitar pistas de audio para evitar conflictos con la locución en el render
        outputOpts.push('-an');
      }

      command.outputOptions(outputOpts);

      command
        .on('start', (cmdline) => {
          logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Comando FFmpeg: ${cmdline}`);
        })
        .on('end', () => {
          logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Preprocesamiento finalizado para: ${path.basename(outputPath)}`);
          resolve();
        })
        .on('error', (err) => {
          logger.error(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Error en FFmpeg al preprocesar clip:`, err);
          reject(err);
        })
        .save(outputPath);
    });
  }
}
export const ffmpegService = new FFMpegService();
