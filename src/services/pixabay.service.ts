import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { BrollResult, IImageService } from '../types/script.types';
import { logger } from '../utils/logger';

export class PixabayService implements IImageService {
  private apiKey?: string;

  constructor() {
    const key = process.env['PIXABAY_API_KEY'];
    if (key && key !== '...' && key.trim() !== '') {
      this.apiKey = key;
    }
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: '9:16' | '16:9' | '1:1',
    keywords?: string,
  ): Promise<BrollResult> {
    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const brollDir = path.resolve(tempDir, jobId, 'broll');

    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    if (!this.apiKey) {
      logger.warn(
        `[PixabayService] [Job:${jobId.substring(0, 8)}] PIXABAY_API_KEY no configurada.`,
      );

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    }

    try {
      const query =
        keywords && keywords.trim().length > 0 ? keywords : this.sanitizeQuery(description);
      const results = await this.searchVideosList(query);
      const first = results[0];

      if (first?.download_url) {
        const outputPath = path.join(brollDir, `escena_${sceneId}_pixabay.mp4`);

        await this.downloadFile(first.download_url, outputPath, jobId);

        return {
          scene_id: sceneId,
          file_path: outputPath,
          type: 'video',
          source: 'pixabay',
          keywords: query,
        };
      }

      logger.warn(
        `[PixabayService] [Job:${jobId.substring(0, 8)}] Sin resultados para "${query}".`,
      );

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    } catch (error) {
      logger.warn(
        `[PixabayService] [Job:${jobId.substring(0, 8)}] Error: ${error}. Usando Picsum.`,
      );

      return this.downloadPicsumFallback(sceneId, jobId, brollDir);
    }
  }

  async searchVideosList(query: string): Promise<any[]> {
    if (!this.apiKey) return [];

    const res = await axios.get('https://pixabay.com/api/videos/', {
      timeout: 60000,
      params: {
        key: this.apiKey,
        q: this.sanitizeQuery(query),
        video_type: 'all',
        orientation: 'vertical',
        per_page: 15,
        safesearch: true,
      },
    });

    const hits = res.data?.hits ?? [];

    return hits
      .map((hit: any) => {
        const videos = hit.videos ?? {};
        const chosen = videos.large ?? videos.medium ?? videos.small ?? videos.tiny;

        if (!chosen?.url) return null;

        return {
          id: hit.id,
          url: hit.pageURL,
          image: hit.picture_id ? `https://i.vimeocdn.com/video/${hit.picture_id}_640x360.jpg` : '',
          duration: hit.duration,
          width: chosen.width,
          height: chosen.height,
          download_url: chosen.url,
          user: hit.user ?? '',
          source: 'pixabay',
        };
      })
      .filter(Boolean);
  }

  private async downloadPicsumFallback(
    sceneId: number,
    jobId: string,
    brollDir: string,
  ): Promise<BrollResult> {
    const outputPath = path.join(brollDir, `escena_${sceneId}.jpg`);
    const randomId = Math.floor(Math.random() * 1000) + sceneId;
    const url = `https://picsum.photos/1080/1920?random=${randomId}`;

    await this.downloadFile(url, outputPath, jobId);

    return {
      scene_id: sceneId,
      file_path: outputPath,
      type: 'image',
      source: 'picsum',
    };
  }

  private sanitizeQuery(description: string): string {
    return description
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 8)
      .join(' ');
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
        'User-Agent': 'Mozilla/5.0 Short-IA',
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
