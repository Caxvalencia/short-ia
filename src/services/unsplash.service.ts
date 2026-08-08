import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class UnsplashService implements IImageService {
  private apiKey?: string;

  constructor() {
    const key = configService.getConfig().UNSPLASH_API_KEY;

    if (key && key !== '...' && key.trim() !== '') {
      this.apiKey = key;
    }
  }

  private sanitizeQuery(query: string): string {
    return query
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .join(' ');
  }

  private async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    const writer = fs.createWriteStream(outputPath);

    try {
      const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream',
        timeout: 60000,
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
      throw new Error(`Error descargando imagen de Unsplash desde ${url}: ${err.message ?? err}`);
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

    if (!this.apiKey) {
      logger.warn(
        `[UnsplashService] [Job:${jobId.substring(0, 8)}] UNSPLASH_API_KEY no configurada.`,
      );
      throw new Error('UNSPLASH_API_KEY no está configurada');
    }

    const query = this.sanitizeQuery(keywords && keywords.trim() ? keywords : description);
    logger.info(
      `[UnsplashService] [Job:${jobId.substring(0, 8)}] Buscando fotografía en Unsplash para: "${query}"`,
    );

    try {
      const searchUrl = 'https://api.unsplash.com/search/photos';
      const res = await axios.get(searchUrl, {
        headers: { Authorization: `Client-ID ${this.apiKey}` },
        params: {
          query,
          orientation: 'portrait',
          per_page: 5,
        },
        timeout: 30000,
      });

      const photos = res.data?.results ?? [];
      if (photos.length === 0) {
        throw new Error(`No se encontraron fotografías en Unsplash para "${query}"`);
      }

      const photo = photos[0];
      const downloadUrl = photo.urls?.regular ?? photo.urls?.full ?? photo.urls?.small;

      if (!downloadUrl) {
        throw new Error('URL de descarga inválida en resultado de Unsplash');
      }

      const outputPath = path.join(brollDir, `escena_${sceneId}_unsplash.jpg`);
      await this.downloadFile(downloadUrl, outputPath, jobId);

      logger.info(
        `[UnsplashService] [Job:${jobId.substring(0, 8)}] Fotografía Unsplash descargada para escena ${sceneId}`,
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'image',
        source: 'unsplash',
        keywords: query,
      };
    } catch (err: any) {
      logger.warn(
        `[UnsplashService] [Job:${jobId.substring(0, 8)}] Error al consultar Unsplash: ${err.message ?? err}`,
      );
      throw err;
    }
  }

  async searchVideosList(query: string): Promise<any[]> {
    if (!this.apiKey) {
      return [];
    }

    try {
      const sanitized = this.sanitizeQuery(query);
      const searchUrl = 'https://api.unsplash.com/search/photos';

      const res = await axios.get(searchUrl, {
        headers: { Authorization: `Client-ID ${this.apiKey}` },
        params: {
          query: sanitized,
          orientation: 'portrait',
          per_page: 15,
        },
        timeout: 15000,
      });

      const photos = res.data?.results ?? [];

      return photos
        .map((photo: any) => {
          const downloadUrl = photo.urls?.regular ?? photo.urls?.full ?? photo.urls?.small;

          if (!downloadUrl) return null;

          return {
            id: photo.id,
            url: photo.links?.html || `https://unsplash.com/photos/${photo.id}`,
            image: photo.urls?.small || photo.urls?.thumb,
            download_url: downloadUrl,
            user: photo.user?.name ? `Unsplash (${photo.user.name})` : 'Unsplash',
            source: 'unsplash',
          };
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  }
}
