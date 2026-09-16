import { i18nBackend } from '@i18n';
import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';

import { BinaryManagerService } from './binary-manager.service';

// Configurar ruta de ffmpeg automáticamente o mediante FFMPEG_PATH
if (!process.env['FFMPEG_PATH']) {
  BinaryManagerService.isFfmpegInstalled();
}

if (process.env['FFMPEG_PATH']) {
  ffmpeg.setFfmpegPath(process.env['FFMPEG_PATH']);
  logger.debug(i18nBackend.t('ffmpeg.usingPath', { path: process.env['FFMPEG_PATH'] }));
}

// Configurar ruta de ffprobe automáticamente o mediante FFPROBE_PATH
if (!process.env['FFPROBE_PATH']) {
  BinaryManagerService.isFfprobeInstalled();
}

if (process.env['FFPROBE_PATH']) {
  ffmpeg.setFfprobePath(process.env['FFPROBE_PATH']);
  logger.debug(`[FFMpegService] Usando ffprobe en: ${process.env['FFPROBE_PATH']}`);
}

export class FFMpegService {
  private width: number;
  private height: number;
  private fps: number;

  constructor(options?: { width?: number; height?: number; fps?: number }) {
    this.width = options?.width ?? parseInt(process.env['VIDEO_WIDTH'] ?? '1080', 10);
    this.height = options?.height ?? parseInt(process.env['VIDEO_HEIGHT'] ?? '1920', 10);
    this.fps = parseInt(process.env['VIDEO_FPS'] ?? '30', 10);

    if (options?.fps) {
      this.fps = options.fps;
    }
  }

  /**
   * Construye el filtro zoompan de FFmpeg para el efecto Ken Burns en imágenes.
   * Usa 4 variantes determinísticas basadas en el ID de escena para evitar
   * que todas las escenas tengan el mismo movimiento.
   */
  private buildKenBurnsFilter(sceneId: number, totalFrames: number): string {
    const w = this.width;
    const h = this.height;
    const fps = this.fps;
    // Pre-escalamos la imagen al 150% del target para que haya margen de movimiento
    const scaledW = Math.round(w * 1.5);
    const scaledH = Math.round(h * 1.5);
    const variant = sceneId % 4;

    // En todas las variantes:
    //   - La entrada ya viene pre-escalada a scaledW x scaledH
    //   - El parámetro s= de zoompan es el target final (w x h)
    //   - El zoom 1.0 = imagen completa, 1.5 = zoom máximo (sin pixelar, porque pre-escalamos)
    const cx = `iw/2-(iw/zoom/2)`;
    const cy = `ih/2-(ih/zoom/2)`;

    let zoompan: string;
    switch (variant) {
      case 0: // Zoom-in lento al centro
        zoompan = `zoompan=z='min(zoom+0.0005,1.4)':x='${cx}':y='${cy}':d=${totalFrames}:s=${w}x${h}:fps=${fps}`;
        break;
      case 1: // Zoom-in con leve pan hacia la derecha
        zoompan = `zoompan=z='min(zoom+0.0005,1.4)':x='${cx}+on*0.8':y='${cy}':d=${totalFrames}:s=${w}x${h}:fps=${fps}`;
        break;
      case 2: // Pan vertical de arriba a abajo (zoom fijo ligero)
        zoompan = `zoompan=z='1.25':x='${cx}':y='ih/2-(ih/zoom/2)+on*0.7':d=${totalFrames}:s=${w}x${h}:fps=${fps}`;
        break;
      case 3: // Zoom-out lento desde 1.4x hasta 1.0x
        zoompan = `zoompan=z='if(eq(on\\,1)\\,1.4\\,max(zoom-${(0.4 / Math.max(totalFrames, 1)).toFixed(5)}\\,1.0))':x='${cx}':y='${cy}':d=${totalFrames}:s=${w}x${h}:fps=${fps}`;
        break;
      default:
        zoompan = `zoompan=z='min(zoom+0.0005,1.4)':x='${cx}':y='${cy}':d=${totalFrames}:s=${w}x${h}:fps=${fps}`;
    }

    // scale (pre-escala al 150%) → zoompan (movimiento) → fps
    return [
      `scale=${scaledW}:${scaledH}:force_original_aspect_ratio=increase`,
      `crop=${scaledW}:${scaledH}`,
      zoompan,
    ].join(',');
  }

  /**
   * Obtiene la duración exacta de un archivo de media (en segundos) usando ffprobe.
   */
  async getMediaDuration(inputPath: string): Promise<number> {
    return new Promise<number>((resolve) => {
      ffmpeg.ffprobe(inputPath, (err, metadata) => {
        if (err || !metadata || !metadata.format || typeof metadata.format.duration !== 'number') {
          resolve(0);
        } else {
          resolve(metadata.format.duration);
        }
      });
    });
  }

  /**
   * Pre-procesa un clip individual de B-Roll (video o imagen) para adaptarlo a la
   * resolución vertical de salida, frecuencia de cuadros (FPS) y duración de la escena.
   * Si es imagen, aplica el efecto Ken Burns (zoompan) con una variante determinística.
   * Si es video y dura menos que la escena, aplica ralentización inteligente (setpts)
   * y/o bucle para alcanzar la duración solicitada de forma fluida.
   */
  async preprocessClip(
    inputPath: string,
    isImage: boolean,
    durationSeconds: number,
    outputPath: string,
    jobId: string,
    sceneId = 0,
  ): Promise<void> {
    const safeDuration =
      typeof durationSeconds === 'number' && !isNaN(durationSeconds) && durationSeconds > 0
        ? durationSeconds
        : 5.0;

    logger.info(
      i18nBackend.t('ffmpeg.preprocessingClip', {
        jobId: jobId.substring(0, 8),
        type: isImage ? '(Imagen)' : '(Video)',
        filename: path.basename(inputPath),
      }),
    );
    logger.debug(
      i18nBackend.t('ffmpeg.params', {
        jobId: jobId.substring(0, 8),
        duration: safeDuration,
        width: this.width,
        height: this.height,
        fps: this.fps,
      }),
    );

    // Medir duración del video de origen para ralentización inteligente
    let sourceDuration = 0;

    if (!isImage) {
      sourceDuration = await this.getMediaDuration(inputPath);
    }

    return new Promise<void>((resolve, reject) => {
      const command = ffmpeg(inputPath);

      if (isImage) {
        // Para imágenes: forzar loop infinito como entrada para poder recortar a la duración deseada
        command.inputOptions(['-loop', '1']);
        // Efecto Ken Burns (zoompan) con variante determinística por escena
        const totalFrames = Math.ceil(safeDuration * this.fps);
        const kenBurnsFilter = this.buildKenBurnsFilter(sceneId, totalFrames);
        logger.debug(
          i18nBackend.t('ffmpeg.kenBurnsVariant', {
            jobId: jobId.substring(0, 8),
            variant: sceneId % 4,
            frames: totalFrames,
          }),
        );
        command.videoFilters([kenBurnsFilter]);
      } else {
        // Para videos: si la duración del video es menor a la escena solicitada,
        // ralentizarlo sutilmente con setpts para abarcar la escena sin cortes bruscos.
        let ptsFactor = 1.0;
        if (sourceDuration > 0 && sourceDuration < safeDuration) {
          const rawRatio = safeDuration / sourceDuration;

          if (rawRatio <= 2.2) {
            // Ralentizar exactamente al tiempo de la escena (ej: 5s para escena de 10s => factor 2.0x / 50% de velocidad)
            ptsFactor = rawRatio;

            logger.info(
              i18nBackend.t('ffmpeg.videoSlowdownSetpts', {
                jobId: jobId.substring(0, 8),
                sourceDuration: sourceDuration.toFixed(2),
                targetDuration: safeDuration.toFixed(2),
                ptsFactor: ptsFactor.toFixed(2),
              }),
            );
          } else {
            // Si la diferencia es mayor (ej: video 3s para escena 10s), ralentizar 2.0x y repetir en bucle
            ptsFactor = 2.0;

            logger.info(
              i18nBackend.t('ffmpeg.videoSlowdownLoop', {
                jobId: jobId.substring(0, 8),
                sourceDuration: sourceDuration.toFixed(2),
                targetDuration: safeDuration.toFixed(2),
              }),
            );
          }
        }

        // Forzar bucle infinito de entrada para cubrir el remanente si es necesario
        command.inputOptions(['-stream_loop', '-1']);

        // Efecto visual determinístico (zoom / jump-cut) para retención
        const variant = sceneId % 4;
        let videoFilters: string[] = [];

        // Si hay ralentización, aplicar setpts al inicio de la cadena de filtros de video
        if (ptsFactor > 1.001) {
          videoFilters.push(`setpts=${ptsFactor.toFixed(4)}*PTS`);
        }

        // Pre-escalamos la entrada al 150% para tener margen de zoom sin pixelar
        const scaledW = Math.round(this.width * 1.5);
        const scaledH = Math.round(this.height * 1.5);

        videoFilters.push(`scale=${scaledW}:${scaledH}:force_original_aspect_ratio=increase`);
        videoFilters.push(`crop=${scaledW}:${scaledH}`);

        const cx = `iw/2-(iw/zoom/2)`;
        const cy = `ih/2-(ih/zoom/2)`;
        let zpFilter = '';

        if (variant === 1) {
          // Zoom Cut simple (12% acercamiento a la mitad del video / a los 1.5s)
          logger.info(
            i18nBackend.t('ffmpeg.zoomCut', {
              jobId: jobId.substring(0, 8),
              sceneId,
            }),
          );
          zpFilter = `zoompan=z='if(gte(time,1.5),1.12,1.0)':x='${cx}':y='${cy}':d=1:s=${this.width}x${this.height}:fps=${this.fps}`;
        } else if (variant === 2) {
          // Zoom Cut doble (10% acercamiento al 1.0s y 20% al 2.5s)
          logger.info(
            i18nBackend.t('ffmpeg.doubleZoomCut', {
              jobId: jobId.substring(0, 8),
              sceneId,
            }),
          );
          zpFilter = `zoompan=z='if(gte(time,2.5),1.2,if(gte(time,1.0),1.1,1.0))':x='${cx}':y='${cy}':d=1:s=${this.width}x${this.height}:fps=${this.fps}`;
        } else if (variant === 3) {
          // Slow Zoom-In suave (de 0% a 12% de zoom continuo)
          logger.info(
            i18nBackend.t('ffmpeg.slowZoomIn', {
              jobId: jobId.substring(0, 8),
              sceneId,
            }),
          );
          zpFilter = `zoompan=z='1.0+0.12*time/${Math.max(safeDuration, 0.1)}':x='${cx}':y='${cy}':d=1:s=${this.width}x${this.height}:fps=${this.fps}`;
        } else {
          logger.info(
            i18nBackend.t('ffmpeg.fixedZoom', {
              jobId: jobId.substring(0, 8),
              sceneId,
            }),
          );
          zpFilter = `zoompan=z='1.05':x='${cx}':y='${cy}':d=1:s=${this.width}x${this.height}:fps=${this.fps}`;
        }

        videoFilters.push(zpFilter);
        command.videoFilters(videoFilters);
      }

      // Opciones de codificación final
      const outputOpts = [
        '-t',
        safeDuration.toFixed(3), // Recorte de tiempo exacto al milisegundo
        '-pix_fmt',
        'yuv420p', // Formato de pixel estándar universal
        '-c:v',
        'libx264', // Forzar codificación H.264
      ];

      if (!isImage) {
        // Quitar pistas de audio para evitar conflictos con la locución en el render
        outputOpts.push('-an');
      }

      command.outputOptions(outputOpts);

      command
        .on('start', (cmdline) => {
          logger.debug(
            i18nBackend.t('ffmpeg.cmdStart', {
              jobId: jobId.substring(0, 8),
              action: '',
              cmdline,
            }),
          );
        })
        .on('end', () => {
          logger.info(
            i18nBackend.t('ffmpeg.preprocessFinished', {
              jobId: jobId.substring(0, 8),
              filename: path.basename(outputPath),
            }),
          );
          resolve();
        })
        .on('error', (err) => {
          logger.error(
            i18nBackend.t('ffmpeg.preprocessError', {
              jobId: jobId.substring(0, 8),
            }),
            err,
          );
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
    jobId: string,
  ): Promise<void> {
    logger.debug(
      i18nBackend.t('ffmpeg.assemblingScene', {
        jobId: jobId.substring(0, 8),
        filename: path.basename(outputPath),
      }),
    );

    return new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .input(audioPath)
        .outputOptions([
          '-c:v',
          'copy', // Copiado directo de video (sin re-codificación, velocidad máxima)
          '-c:a',
          'aac', // Codificar pista de audio a AAC
          '-map',
          '0:v', // Tomar video de la entrada 0
          '-map',
          '1:a', // Tomar audio de la entrada 1
        ])
        .on('start', (cmdline) => {
          logger.debug(
            i18nBackend.t('ffmpeg.cmdStart', {
              jobId: jobId.substring(0, 8),
              action: ' (assemble)',
              cmdline,
            }),
          );
        })
        .on('end', () => {
          resolve();
        })
        .on('error', (err) => {
          logger.error(
            i18nBackend.t('ffmpeg.assembleError', {
              jobId: jobId.substring(0, 8),
            }),
            err,
          );
          reject(err);
        })
        .save(outputPath);
    });
  }

  /**
   * Concatena múltiples clips de video que comparten idénticos formatos, códecs,
   * dimensiones y tasas de cuadros (demuxer concat) de forma instantánea.
   */
  async concatClips(clipPaths: string[], outputPath: string, jobId: string): Promise<void> {
    logger.info(
      i18nBackend.t('ffmpeg.concatClips', {
        jobId: jobId.substring(0, 8),
        count: clipPaths.length,
      }),
    );

    const tempDir = getTempDir();
    const listFilePath = path.join(
      tempDir,
      `concat_${jobId}_${Date.now()}_${Math.floor(Math.random() * 10000)}.txt`,
    );

    // Crear el archivo de lista de clips para el demuxer concat
    const fileContent = clipPaths.map((p) => `file '${path.resolve(p)}'`).join('\n');
    fs.writeFileSync(listFilePath, fileContent, 'utf-8');
    logger.debug(
      i18nBackend.t('ffmpeg.concatListCreated', {
        jobId: jobId.substring(0, 8),
        path: listFilePath,
      }),
    );

    return new Promise<void>((resolve, reject) => {
      ffmpeg(listFilePath)
        .inputOptions(['-f', 'concat', '-safe', '0'])
        .outputOptions(['-c', 'copy']) // Copiado de streams directo sin re-codificación
        .on('start', (cmdline) => {
          logger.debug(
            i18nBackend.t('ffmpeg.cmdStart', {
              jobId: jobId.substring(0, 8),
              action: ' (concat)',
              cmdline,
            }),
          );
        })
        .on('end', () => {
          logger.info(
            i18nBackend.t('ffmpeg.concatFinished', {
              jobId: jobId.substring(0, 8),
              path: outputPath,
            }),
          );
          // Limpiar archivo de lista
          fs.unlinkSync(listFilePath);
          resolve();
        })
        .on('error', (err) => {
          logger.error(
            i18nBackend.t('ffmpeg.concatError', {
              jobId: jobId.substring(0, 8),
            }),
            err,
          );
          // Intentar limpiar el archivo si hay error
          if (fs.existsSync(listFilePath)) fs.unlinkSync(listFilePath);
          reject(err);
        })
        .save(outputPath);
    });
  }

  /**
   * Quema los subtítulos consolidados en el video final aplicando un estilo visual.
   * Opcionalmente mezcla una música de fondo (BGM) con compresión sidechain (autoducking).
   */
  async burnSubtitles(
    videoPath: string,
    srtPath: string,
    outputPath: string,
    jobId: string,
    bgmPath: string | null = null,
    bgmVolume = 0.45,
  ): Promise<void> {
    logger.info(
      i18nBackend.t('ffmpeg.burningSubtitles', {
        jobId: jobId.substring(0, 8),
      }),
    );
    if (bgmPath && fs.existsSync(bgmPath)) {
      logger.info(
        i18nBackend.t('ffmpeg.mixingBgm', {
          jobId: jobId.substring(0, 8),
          filename: path.basename(bgmPath),
        }),
      );
    }

    // En Windows y Unix, la forma segura de pasar rutas absolutas a libavfilter (subtitles=...):
    // 1. Convertir todas las barras invertidas '\' a forward slashes '/' para evitar escapes erróneos
    // 2. Escapar los dos puntos ':' de letras de unidad en Windows (ej: C: -> C\:)
    // 3. Rodear la ruta entre comillas simples para soportar espacios en carpetas de usuario
    const normalizedSrtPath = path.resolve(srtPath).replace(/\\/g, '/');
    const escapedSrtPath = normalizedSrtPath.replace(/:/g, '\\:').replace(/'/g, "\\'");

    logger.debug(
      i18nBackend.t('ffmpeg.relativeSrtPath', {
        jobId: jobId.substring(0, 8),
        path: escapedSrtPath,
      }),
    );

    return new Promise<void>((resolve, reject) => {
      const command = ffmpeg(videoPath);

      // Si hay BGM y existe, se añade como segunda entrada en loop infinito
      const hasBgm = bgmPath && fs.existsSync(bgmPath);
      if (hasBgm) {
        command.input(bgmPath!).inputOptions(['-stream_loop', '-1']);
      }

      // Filtro de video para quemar subtítulos. Si es ASS, se respetan los estilos internos del archivo.
      const isAss = srtPath.endsWith('.ass');
      const subtitleFilter = isAss
        ? `subtitles='${escapedSrtPath}'`
        : `subtitles='${escapedSrtPath}':force_style='Fontname=Arial,Fontsize=18,PrimaryColour=&H00FFFF,OutlineColour=&H000000,Outline=3,Alignment=2'`;

      command.videoFilters([subtitleFilter]);

      const outputOpts = [
        '-c:v',
        'libx264', // Codificar de nuevo el video con los subtítulos quemados
        '-pix_fmt',
        'yuv420p', // Asegurar formato de color compatible
      ];

      if (hasBgm) {
        // Filtro complejo para autoducking profesional
        // 1. Duplicar la pista de voz (0:a) usando asplit para evitar consumirla en un solo filtro
        // 2. Escalar el volumen de la música (1:a) con una curva perceptual equilibrada
        // 3. Aplicar sidechaincompress a la música usando la voz (voice1) como disparador:
        //    - threshold=0.08: comprime la música en cuanto la voz supera ~ -22 dB
        //    - ratio=6: compresión efectiva 6:1 (atenúa notablemente la música mientras se habla)
        //    - attack=15ms: reacción rápida para que las primeras palabras sean nítidas
        //    - release=350ms: recuperación suave y musical en los silencios
        // 4. Mezclar la música comprimida con la voz (voice2) y limitar a la duración del video (first)
        const effectiveBgmVolume = Math.max(0.01, Math.min(1.0, bgmVolume * 0.45));

        command.complexFilter([
          {
            filter: 'asplit',
            options: 2,
            inputs: '0:a',
            outputs: ['voice1', 'voice2'],
          },
          {
            filter: 'volume',
            options: { volume: effectiveBgmVolume },
            inputs: '1:a',
            outputs: 'bg_scaled',
          },
          {
            filter: 'sidechaincompress',
            options: { threshold: 0.08, ratio: 6, attack: 15, release: 350 },
            inputs: ['bg_scaled', 'voice1'],
            outputs: 'bg_compressed',
          },
          {
            filter: 'amix',
            options: { inputs: 2, duration: 'first', dropout_transition: 2, normalize: 0 },
            inputs: ['bg_compressed', 'voice2'],
            outputs: 'aout',
          },
        ]);

        outputOpts.push('-map', '0:v'); // Tomar el video de la entrada principal
        outputOpts.push('-map', '[aout]'); // Tomar el audio mezclado de la salida del filtro
        outputOpts.push('-c:a', 'aac'); // Codificar a AAC
        outputOpts.push('-ac', '2'); // Forzar audio estéreo (2 canales) para compatibilidad
      } else {
        // Si no hay música de fondo, recodificamos el audio original mono a AAC estéreo para máxima compatibilidad
        outputOpts.push('-c:a', 'aac');
        outputOpts.push('-ac', '2');
      }

      command.outputOptions(outputOpts);

      command
        .on('start', (cmdline) => {
          logger.debug(
            i18nBackend.t('ffmpeg.cmdStart', {
              jobId: jobId.substring(0, 8),
              action: ' (burn subtitles)',
              cmdline,
            }),
          );
        })
        .on('end', () => {
          logger.info(
            i18nBackend.t('ffmpeg.burnFinished', {
              jobId: jobId.substring(0, 8),
              path: outputPath,
            }),
          );
          resolve();
        })
        .on('error', (err) => {
          logger.error(
            i18nBackend.t('ffmpeg.burnError', {
              jobId: jobId.substring(0, 8),
            }),
            err,
          );
          reject(err);
        })
        .save(outputPath);
    });
  }
}
export const ffmpegService = new FFMpegService();
