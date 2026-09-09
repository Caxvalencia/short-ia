import { Provider } from '@short-ia/shared';
import * as fs from 'fs';
import * as path from 'path';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { flowBridgeService } from './flow-bridge.service';

/**
 * Servicio de generación de imágenes que delega al Google Labs Flow
 * a través de la extensión de Chrome (FlowBridgeService).
 *
 * Implementa IImageService para integrarse con el pipeline estándar de short-ia.
 */
export class FlowImageService implements IImageService {
  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio: VideoAspectRatio = VideoAspectRatio.PORTRAIT,
    keywords?: string,
  ): Promise<BrollResult> {
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');
    await fs.promises.mkdir(brollDir, { recursive: true });

    // Verificar que la extensión esté conectada antes de encolar
    if (!flowBridgeService.isExtensionOnline()) {
      logger.warn(
        `[FlowImageService] [Job:${jobId.substring(0, 8)}] La extensión de Chrome no está conectada (offline). Lanzando error para que el caller maneje el fallback.`,
      );
      throw new Error('FlowBridge offline: la extensión de Chrome no está conectada');
    }

    try {
      const prompt = this.buildPrompt(description, aspectRatio);

      logger.info(
        `[FlowImageService] [Job:${jobId.substring(0, 8)}] Encolando generación de medio para escena ${sceneId} vía Google Flow Bridge...`,
      );

      const result = await flowBridgeService.enqueue({
        prompt,
        aspectRatio,
        jobId,
        sceneId,
        platform: Provider.GOOGLE_FLOW,
        type: 'image',
      });

      if (!result.success || !result.imageBase64) {
        throw new Error(result.error ?? 'La extensión no retornó un archivo de medio válido');
      }

      // Decodificar base64
      const buffer = Buffer.from(result.imageBase64, 'base64');

      // Detección robusta por Magic Bytes en el buffer
      let isVideo = result.mediaType === 'video' || (result.mimeType?.includes('video') ?? false);
      let fileExt = isVideo ? 'mp4' : 'png';

      if (buffer.length >= 8) {
        // PNG magic bytes (\x89PNG)
        if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
          isVideo = false;
          fileExt = 'png';
        }
        // JPEG magic bytes (\xFF\xD8\xFF)
        else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
          isVideo = false;
          fileExt = 'jpg';
        }
        // WebP magic bytes (RIFF....WEBP)
        else if (
          buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
          buffer.subarray(8, 12).toString('ascii') === 'WEBP'
        ) {
          isVideo = false;
          fileExt = 'webp';
        }
        // MP4 / QuickTime: check for 'ftyp'
        else if (buffer.subarray(0, 32).toString('ascii').includes('ftyp')) {
          isVideo = true;
          fileExt = 'mp4';
        }
      }

      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const outputPath = path.join(brollDir, `scene_${sceneId}_${uniqueSuffix}_flow.${fileExt}`);

      await fs.promises.writeFile(outputPath, buffer);

      logger.info(
        `[FlowImageService] [Job:${jobId.substring(0, 8)}] ${isVideo ? 'Video' : 'Imagen'} detectado y guardado vía Google Flow (${fileExt}): ${outputPath}`,
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: isVideo ? 'video' : 'image',
        source: 'gemini',
      };
    } catch (error) {
      logger.warn(
        `[FlowImageService] [Job:${jobId.substring(0, 8)}] Error generando imagen con Flow Bridge: ${error}. Usando fallback stock.`,
      );

      return this.stockFallback(description, sceneId, jobId, durationSeconds, keywords);
    }
  }

  private buildPrompt(description: string, aspectRatio: VideoAspectRatio): string {
    const format =
      aspectRatio === VideoAspectRatio.LANDSCAPE
        ? 'horizontal 16:9 widescreen'
        : aspectRatio === VideoAspectRatio.SQUARE
          ? 'square 1:1'
          : 'vertical 9:16 smartphone';

    return [
      `Create a high-quality ${format} visual background for a short-form video scene.`,
      `Scene description: ${description}`,
      'No captions, no logos, no UI, no watermarks, no readable text.',
      'Cinematic composition, strong subject, clean background, high detail, suitable as B-roll.',
    ].join('\n');
  }

  private async stockFallback(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    keywords?: string,
  ): Promise<BrollResult> {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PexelsService } = require('./pexels.service') as {
      PexelsService: new () => IImageService;
    };
    return new PexelsService().getBroll(
      description,
      sceneId,
      jobId,
      durationSeconds,
      undefined,
      keywords,
    );
  }
}
