import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';

export class CoverrService implements IImageService {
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
      throw new Error(`Error descargando video de Coverr desde ${url}: ${err.message ?? err}`);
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
      `[CoverrService] [Job:${jobId.substring(0, 8)}] Buscando video de stock libre en Coverr para: "${query}"`,
    );

    try {
      const searchUrl = `https://api.coverr.co/videos?urls=true&query=${encodeURIComponent(query)}`;
      const res = await axios.get(searchUrl, { timeout: 30000 });
      const videos = res.data?.hits ?? res.data?.results ?? res.data ?? [];

      if (!Array.isArray(videos) || videos.length === 0) {
        throw new Error(`No se encontraron videos en Coverr para "${query}"`);
      }

      const video = videos[0];
      const mp4Url =
        video.urls?.mp4_download ?? video.urls?.mp4 ?? video.urls?.sd ?? video.downloads?.mp4;

      if (!mp4Url) {
        throw new Error('URL de video inválida en respuesta de Coverr');
      }

      const outputPath = path.join(brollDir, `escena_${sceneId}_coverr.mp4`);
      await this.downloadFile(mp4Url, outputPath, jobId);

      logger.info(
        `[CoverrService] [Job:${jobId.substring(0, 8)}] Video Coverr descargado para escena ${sceneId}`,
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'video',
        source: 'coverr',
        keywords: query,
      };
    } catch (err: any) {
      logger.warn(
        `[CoverrService] [Job:${jobId.substring(0, 8)}] Error al consultar Coverr: ${err.message ?? err}`,
      );
      throw err;
    }
  }

  async searchVideosList(query: string): Promise<any[]> {
    try {
      const sanitized = this.sanitizeQuery(query);
      const searchUrl = `https://api.coverr.co/videos?urls=true&query=${encodeURIComponent(sanitized)}`;
      const res = await axios.get(searchUrl, { timeout: 15000 });
      const hits = res.data?.hits ?? res.data?.results ?? res.data ?? [];

      if (!Array.isArray(hits)) {
        return [];
      }

      return hits
        .map((hit: any) => {
          const mp4Url =
            hit.urls?.mp4_download ?? hit.urls?.mp4 ?? hit.urls?.sd ?? hit.downloads?.mp4;

          if (!mp4Url) return null;

          return {
            id: hit.id || hit.title,
            url: hit.page_url || `https://coverr.co/videos/${hit.id || ''}`,
            image: hit.poster || hit.thumbnail || hit.urls?.poster,
            duration: hit.duration ? Math.round(hit.duration) : undefined,
            download_url: mp4Url,
            user: hit.author?.name || 'Coverr.co',
            source: 'coverr',
          };
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  }
}
