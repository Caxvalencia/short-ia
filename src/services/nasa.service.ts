import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';

export class NasaService implements IImageService {
  /**
   * Sanitiza y limpia el término de búsqueda para la API de la NASA.
   */
  private sanitizeQuery(query: string): string {
    return query
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join(' ');
  }

  /**
   * Descarga un archivo multimedia por streaming con timeout de 60s.
   */
  private async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    const writer = fs.createWriteStream(outputPath);

    try {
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
        response.data.on('error', (err: any) => {
          writer.close();
          reject(err);
        });
        writer.on('finish', () => resolve());
        writer.on('error', (err) => reject(err));
      });
    } catch (err: any) {
      writer.close();
      throw new Error(`Error descargando recurso NASA desde ${url}: ${err.message ?? err}`);
    }
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    _durationSeconds: number,
    _aspectRatio?: VideoAspectRatio,
    keywords?: string,
  ): Promise<BrollResult> {
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');

    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    const query = this.sanitizeQuery(keywords && keywords.trim() ? keywords : description);
    logger.info(
      `[NasaService] [Job:${jobId.substring(0, 8)}] Buscando recurso libre en la NASA para: "${query}"`,
    );

    try {
      const searchUrl = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video,image`;
      const res = await axios.get(searchUrl, { timeout: 30000 });
      const items = res.data?.collection?.items ?? [];

      if (items.length === 0) {
        throw new Error(`No se encontraron resultados en la API de la NASA para "${query}"`);
      }

      // 1. Intentar encontrar un video primero
      for (const item of items.slice(0, 10)) {
        const mediaType = item.data?.[0]?.media_type;
        const collectionHref = item.href;

        if (mediaType === 'video' && collectionHref) {
          try {
            const collectionRes = await axios.get(collectionHref, { timeout: 15000 });
            const files: string[] = collectionRes.data ?? [];
            const mp4Url = files.find(
              (f) =>
                typeof f === 'string' &&
                f.endsWith('.mp4') &&
                !f.includes('preview') &&
                !f.includes('thumb'),
            );

            if (mp4Url) {
              const outputPath = path.join(brollDir, `escena_${sceneId}_nasa.mp4`);
              logger.info(
                `[NasaService] [Job:${jobId.substring(0, 8)}] Video NASA encontrado para escena ${sceneId}`,
              );
              await this.downloadFile(mp4Url, outputPath, jobId);

              return {
                scene_id: sceneId,
                file_path: outputPath,
                type: 'video',
                source: 'nasa',
                keywords: query,
              };
            }
          } catch {}
        }
      }

      // 2. Si no hay videos, buscar una imagen en los resultados
      for (const item of items.slice(0, 10)) {
        const mediaType = item.data?.[0]?.media_type;
        const collectionHref = item.href;

        if (mediaType === 'image' && collectionHref) {
          try {
            const collectionRes = await axios.get(collectionHref, { timeout: 15000 });
            const files: string[] = collectionRes.data ?? [];
            const imgUrl =
              files.find(
                (f) =>
                  typeof f === 'string' && (f.endsWith('~medium.jpg') || f.endsWith('~large.jpg')),
              ) ||
              files.find(
                (f) => typeof f === 'string' && (f.endsWith('.jpg') || f.endsWith('.png')),
              );

            if (imgUrl) {
              const outputPath = path.join(brollDir, `escena_${sceneId}_nasa.jpg`);
              logger.info(
                `[NasaService] [Job:${jobId.substring(0, 8)}] Imagen NASA encontrada para escena ${sceneId}`,
              );
              await this.downloadFile(imgUrl, outputPath, jobId);

              return {
                scene_id: sceneId,
                file_path: outputPath,
                type: 'image',
                source: 'nasa',
                keywords: query,
              };
            }
          } catch {}
        }
      }

      throw new Error(`Sin archivos multimedia descargables en resultados NASA para "${query}"`);
    } catch (err: any) {
      logger.warn(
        `[NasaService] [Job:${jobId.substring(0, 8)}] Error al consultar la NASA: ${err.message ?? err}`,
      );
      throw err;
    }
  }

  async searchVideosList(query: string): Promise<any[]> {
    try {
      const sanitized = this.sanitizeQuery(query);
      const searchUrl = `https://images-api.nasa.gov/search?q=${encodeURIComponent(sanitized)}&media_type=image,video`;
      const res = await axios.get(searchUrl, { timeout: 15000 });
      const items = res.data?.collection?.items ?? [];

      const results: any[] = [];

      for (const item of items.slice(0, 15)) {
        const data = item.data?.[0];
        const links = item.links ?? [];

        if (!data) continue;

        const nasaId = data.nasa_id;
        const previewImg = links.find((l: any) => l.rel === 'preview')?.href || links[0]?.href;

        if (previewImg) {
          results.push({
            id: nasaId,
            url: `https://images.nasa.gov/details-${nasaId}`,
            image: previewImg,
            download_url: previewImg,
            user: data.center ? `NASA (${data.center})` : 'NASA Library',
            source: 'nasa',
          });
        }
      }

      return results;
    } catch {
      return [];
    }
  }
}
