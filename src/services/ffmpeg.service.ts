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

  /**
   * Une un video preprocesado (.mp4 sin audio) y una narración (.mp3)
   * en un solo clip ensamblado (.mp4 con audio AAC) de forma rápida.
   */
  async assembleScene(
    videoPath: string,
    audioPath: string,
    outputPath: string,
    jobId: string
  ): Promise<void> {
    logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Ensamblando video y audio para escena: ${path.basename(outputPath)}`);

    return new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .input(audioPath)
        .outputOptions([
          '-c:v', 'copy',       // Copiado directo de video (sin re-codificación, velocidad máxima)
          '-c:a', 'aac',        // Codificar pista de audio a AAC
          '-map', '0:v',        // Tomar video de la entrada 0
          '-map', '1:a'         // Tomar audio de la entrada 1
        ])
        .on('start', (cmdline) => {
          logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Comando FFmpeg (assemble): ${cmdline}`);
        })
        .on('end', () => {
          resolve();
        })
        .on('error', (err) => {
          logger.error(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Error al ensamblar escena:`, err);
          reject(err);
        })
        .save(outputPath);
    });
  }

  /**
   * Concatena múltiples clips de video que comparten idénticos formatos, códecs,
   * dimensiones y tasas de cuadros (demuxer concat) de forma instantánea.
   */
  async concatClips(
    clipPaths: string[],
    outputPath: string,
    jobId: string
  ): Promise<void> {
    logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Concatenando ${clipPaths.length} clips de video...`);

    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const listFilePath = path.join(tempDir, `concat_${jobId}.txt`);

    // Crear el archivo de lista de clips para el demuxer concat
    const fileContent = clipPaths.map(p => `file '${path.resolve(p)}'`).join('\n');
    fs.writeFileSync(listFilePath, fileContent, 'utf-8');
    logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Creado archivo de lista concat en: ${listFilePath}`);

    return new Promise<void>((resolve, reject) => {
      ffmpeg(listFilePath)
        .inputOptions(['-f', 'concat', '-safe', '0'])
        .outputOptions(['-c', 'copy']) // Copiado de streams directo sin re-codificación
        .on('start', (cmdline) => {
          logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Comando FFmpeg (concat): ${cmdline}`);
        })
        .on('end', () => {
          logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Concatenación finalizada en: ${outputPath}`);
          // Limpiar archivo de lista
          fs.unlinkSync(listFilePath);
          resolve();
        })
        .on('error', (err) => {
          logger.error(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Error al concatenar clips:`, err);
          // Intentar limpiar el archivo si hay error
          if (fs.existsSync(listFilePath)) fs.unlinkSync(listFilePath);
          reject(err);
        })
        .save(outputPath);
    });
  }

  /**
   * Quema los subtítulos consolidados en el video final aplicando un estilo visual.
   */
  async burnSubtitles(
    videoPath: string,
    srtPath: string,
    outputPath: string,
    jobId: string
  ): Promise<void> {
    logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Quemando subtítulos consolidados en el video final...`);

    // Obtener la ruta relativa de los subtítulos desde la perspectiva del proceso actual de Node (raíz del proyecto)
    // para evitar fallos de escape de caracteres de FFmpeg
    const relativeSrtPath = path.relative(process.cwd(), srtPath);
    logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Ruta relativa subtítulos para FFmpeg: "${relativeSrtPath}"`);

    return new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .videoFilters([
          // Filtro subtitles con force_style para quemarlos con un diseño de Shorts moderno:
          // Fontname=Arial (para compatibilidad), Fontsize=18, PrimaryColour=&H00FFFF (Amarillo), OutlineColour=&H000000 (Negro), Outline=3 (grosor contorno), Alignment=2 (centrado inferior)
          `subtitles=${relativeSrtPath}:force_style='Fontname=Arial,Fontsize=18,PrimaryColour=&H00FFFF,OutlineColour=&H000000,Outline=3,Alignment=2'`
        ])
        .outputOptions([
          '-c:v', 'libx264',     // Codificar de nuevo el video con los subtítulos quemados
          '-pix_fmt', 'yuv420p',  // Asegurar formato de color compatible
          '-c:a', 'copy'          // Copiar la pista de audio sin alterar (ya en AAC)
        ])
        .on('start', (cmdline) => {
          logger.debug(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Comando FFmpeg (burn subtitles): ${cmdline}`);
        })
        .on('end', () => {
          logger.info(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Subtítulos quemados exitosamente en: ${outputPath}`);
          resolve();
        })
        .on('error', (err) => {
          logger.error(`[FFMpegService] [Job:${jobId.substring(0, 8)}] Error al quemar subtítulos:`, err);
          reject(err);
        })
        .save(outputPath);
    });
  }
}
export const ffmpegService = new FFMpegService();
