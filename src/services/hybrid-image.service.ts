import * as fs from 'fs';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { PexelsService } from './pexels.service';
import { GeminiImageService } from './gemini-image.service';

export class HybridImageService implements IImageService {
  private pexelsService: PexelsService;
  private geminiImageService: GeminiImageService;

  constructor() {
    this.pexelsService = new PexelsService();
    this.geminiImageService = new GeminiImageService();
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: VideoAspectRatio,
  ): Promise<BrollResult> {
    logger.info(
      `[HybridImageService] [Job:${jobId.substring(0, 8)}] Intentando obtener clip de video real de stock para escena ${sceneId}...`,
    );

    try {
      // 1. Intentar obtener un clip de stock (video) usando Pexels (que a su vez cae a Pixabay si falla)
      const pexelsResult = await this.pexelsService.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
      );

      // Si el recurso es de tipo video, lo usamos de inmediato
      if (pexelsResult && pexelsResult.type === 'video') {
        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Video de stock encontrado para escena ${sceneId}. Fuente: ${pexelsResult.source}`,
        );
        return pexelsResult;
      }

      // Si el resultado no es un video (sino una imagen estática de fallback o Picsum),
      // eliminamos el archivo temporal que PexelsService descargó para no desperdiciar espacio
      if (pexelsResult && pexelsResult.file_path && fs.existsSync(pexelsResult.file_path)) {
        try {
          fs.unlinkSync(pexelsResult.file_path);
          logger.debug(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Eliminado fallback de imagen estática de stock: ${pexelsResult.file_path}`,
          );
        } catch (err) {
          logger.warn(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] No se pudo eliminar el archivo temporal de stock: ${err}`,
          );
        }
      }
    } catch (err: any) {
      logger.warn(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Error al intentar buscar video de stock: ${err.message ?? err}. Rebotando a generación de imagen IA.`,
      );
    }

    // 2. Si no se encontró un video de stock o falló la búsqueda, recurrir a generar una imagen por IA con Gemini
    logger.info(
      `[HybridImageService] [Job:${jobId.substring(0, 8)}] No se halló clip de video. Generando imagen IA con Gemini para escena ${sceneId}...`,
    );

    return this.geminiImageService.getBroll(
      description,
      sceneId,
      jobId,
      durationSeconds,
      aspectRatio,
    );
  }
}
