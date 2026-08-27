import { i18nBackend } from '@i18n';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

/**
 * Servicio para búsqueda y descarga de recursos multimedias (Videos y Fotos) desde Pixabay.
 * Documentación oficial de la API: https://pixabay.com/api/docs/
 */
export class PixabayService implements IImageService {
  private apiKey?: string;

  constructor() {
    const key = configService.getConfig().PIXABAY_API_KEY;

    if (key && key !== '...' && key.trim() !== '') {
      this.apiKey = key;
    }
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: VideoAspectRatio,
    keywords?: string,
  ): Promise<BrollResult> {
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');

    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    if (!this.apiKey) {
      logger.warn(
        `[PixabayService] [Job:${jobId.substring(0, 8)}] PIXABAY_API_KEY no configurada. Usando fallback.`,
      );

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    }

    const query =
      keywords && keywords.trim().length > 0 ? keywords : this.sanitizeQuery(description);

    try {
      // 1. Intentar buscar videos en Pixabay (priorizando la orientación solicitada)
      const videoResult = await this.searchVideo(query, aspectRatio, jobId);

      if (videoResult) {
        const outputPath = path.join(brollDir, `escena_${sceneId}_pixabay.mp4`);
        await this.downloadFile(videoResult.download_url, outputPath, jobId);

        logger.info(
          `[PixabayService] [Job:${jobId.substring(0, 8)}] Video descargado exitosamente para la escena ${sceneId} ("${query}")`,
        );

        return {
          scene_id: sceneId,
          file_path: outputPath,
          type: 'video',
          source: 'pixabay',
          keywords: query,
        };
      }

      // 2. Fallback a imágenes HD en Pixabay si no hay videos
      logger.info(
        `[PixabayService] [Job:${jobId.substring(0, 8)}] No se encontraron videos para "${query}". Intentando imágenes en Pixabay...`,
      );

      const imageResult = await this.searchImage(query, aspectRatio, jobId);

      if (imageResult) {
        const outputPath = path.join(brollDir, `escena_${sceneId}_pixabay.jpg`);
        await this.downloadFile(imageResult.download_url, outputPath, jobId);

        logger.info(i18nBackend.t('pixabay.downloaded', { jobId: jobId.substring(0, 8), sceneId }));

        return {
          scene_id: sceneId,
          file_path: outputPath,
          type: 'image',
          source: 'pixabay',
          keywords: query,
        };
      }

      logger.warn(i18nBackend.t('pixabay.error', { jobId: jobId.substring(0, 8), error: query }));

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    } catch (error: any) {
      logger.warn(
        i18nBackend.t('pixabay.error', {
          jobId: jobId.substring(0, 8),
          error: error.message ?? String(error),
        }),
      );

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    }
  }

  /**
   * Busca videos en Pixabay API siguiendo las reglas oficiales.
   */
  async searchVideosList(
    query: string,
    orientationParam: string = 'vertical',
    lang: string = 'es',
  ): Promise<any[]> {
    if (!this.apiKey) return [];

    try {
      const res = await axios.get('https://pixabay.com/api/videos/', {
        timeout: 30000,
        params: {
          key: this.apiKey,
          q: this.sanitizeQuery(query),
          lang: lang,
          video_type: 'all',
          orientation: orientationParam,
          per_page: 15,
          safesearch: 'true',
        },
      });

      const hits = res.data?.hits ?? [];

      return hits
        .map((hit: any) => {
          const videos = hit.videos ?? {};
          // Preferir calidad 'large' o 'medium'
          const chosen = videos.large ?? videos.medium ?? videos.small ?? videos.tiny;

          const pictureId = hit.picture_id;
          const thumbnail = pictureId
            ? `https://i.vimeocdn.com/video/${pictureId}_640x360.jpg`
            : videos.medium?.thumbnail ||
              videos.small?.thumbnail ||
              videos.tiny?.thumbnail ||
              hit.userImageURL ||
              '';

          return {
            id: hit.id,
            url: hit.pageURL,
            image: thumbnail,
            duration: hit.duration,
            width: chosen.width,
            height: chosen.height,
            download_url: chosen.url,
            user: hit.user ?? '',
            source: 'pixabay',
          };
        })
        .filter(Boolean);
    } catch (err) {
      return [];
    }
  }

  /**
   * Intenta encontrar un video óptimo aplicando estrategias de fallback de orientación e idioma.
   */
  private async searchVideo(
    query: string,
    aspectRatio?: VideoAspectRatio | string,
    jobId?: string,
  ): Promise<any | null> {
    const targetOrientation =
      aspectRatio === VideoAspectRatio.PORTRAIT
        ? 'vertical'
        : aspectRatio === VideoAspectRatio.LANDSCAPE
          ? 'horizontal'
          : 'all';

    // Intento 1: Idioma español con orientación target
    let results = await this.searchVideosList(query, targetOrientation, 'es');
    if (results.length > 0) return results[0];

    // Intento 2: Idioma inglés con orientación target
    results = await this.searchVideosList(query, targetOrientation, 'en');
    if (results.length > 0) return results[0];

    // Intento 3: Si pedíamos vertical y no hubo resultados, intentar orientación 'all'
    if (targetOrientation !== 'all') {
      results = await this.searchVideosList(query, 'all', 'es');
      if (results.length > 0) return results[0];

      results = await this.searchVideosList(query, 'all', 'en');
      if (results.length > 0) return results[0];
    }

    return null;
  }

  /**
   * Busca imágenes en Pixabay API (https://pixabay.com/api/) como fallback de calidad.
   */
  private async searchImage(
    query: string,
    aspectRatio?: VideoAspectRatio | string,
    jobId?: string,
  ): Promise<any | null> {
    if (!this.apiKey) return null;

    const targetOrientation =
      aspectRatio === VideoAspectRatio.PORTRAIT
        ? 'vertical'
        : aspectRatio === VideoAspectRatio.LANDSCAPE
          ? 'horizontal'
          : 'all';

    try {
      for (const lang of ['es', 'en']) {
        const res = await axios.get('https://pixabay.com/api/', {
          timeout: 30000,
          params: {
            key: this.apiKey,
            q: this.sanitizeQuery(query),
            lang: lang,
            image_type: 'photo',
            orientation: targetOrientation,
            per_page: 15,
            safesearch: 'true',
          },
        });

        const hits = res.data?.hits ?? [];
        if (hits.length > 0) {
          const first = hits[0];
          const imgUrl = first.largeImageURL || first.fullHDURL || first.webformatURL;
          if (imgUrl) {
            return { download_url: imgUrl };
          }
        }
      }
    } catch (err) {
      // Ignorar error de API imágenes
    }

    return null;
  }

  private downloadPicsumFallback(
    sceneId: number,
    jobId: string,
    brollDir: string,
  ): Promise<BrollResult> {
    const outputPath = path.join(brollDir, `escena_${sceneId}.jpg`);
    const randomId = Math.floor(Math.random() * 1000) + sceneId;
    const url = `https://picsum.photos/1080/1920?random=${randomId}`;

    return this.downloadFile(url, outputPath, jobId).then(() => ({
      scene_id: sceneId,
      file_path: outputPath,
      type: 'image',
      source: 'picsum',
    }));
  }

  /**
   * Sanitiza la consulta para cumplir con el límite de 100 caracteres de la API de Pixabay.
   */
  private sanitizeQuery(description: string): string {
    const sanitized = description
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6)
      .join(' ');

    return sanitized.substring(0, 100).trim();
  }

  private async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    logger.debug(`[PixabayService] [Job:${jobId.substring(0, 8)}] Descargando ${url}`);
    const writer = fs.createWriteStream(outputPath);
    const response = await axios({
      method: 'GET',
      url,
      responseType: 'stream',
      timeout: 60000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });

    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      response.data.on('error', reject);
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  }
}
