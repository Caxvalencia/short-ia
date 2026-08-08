import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { i18nBackend } from '@i18n';
import { BrollResult, IImageService } from '../types/script.types';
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

  private async downloadFile(url: string, destPath: string, jobId: string): Promise<void> {
    const res = await axios.get(url, { responseType: 'stream', timeout: 30000 });

    await new Promise<void>((resolve, reject) => {
      const writer = fs.createWriteStream(destPath);
      res.data.pipe(writer);
      writer.on('finish', () => resolve());
      writer.on('error', (err) => reject(err));
    });
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds?: number,
  ): Promise<BrollResult> {
    const query = this.sanitizeQuery(description) || 'abstract background';
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');

    await fs.promises.mkdir(brollDir, { recursive: true });

    try {
      const searchUrl = `https://api.coverr.co/videos?urls=true&query=${encodeURIComponent(query)}`;
      const res = await axios.get(searchUrl, { timeout: 15000 });
      const videos = res.data?.hits ?? res.data?.results ?? res.data ?? [];

      if (!Array.isArray(videos) || videos.length === 0) {
        throw new Error(i18nBackend.t('coverr.noVideosFound', { query }));
      }

      const video = videos[0];
      const mp4Url =
        video.urls?.mp4_download ?? video.urls?.mp4 ?? video.urls?.sd ?? video.downloads?.mp4;

      if (!mp4Url) {
        throw new Error(i18nBackend.t('coverr.invalidUrl'));
      }

      const outputPath = path.join(brollDir, `escena_${sceneId}_coverr.mp4`);
      await this.downloadFile(mp4Url, outputPath, jobId);

      logger.info(i18nBackend.t('coverr.downloaded', { jobId: jobId.substring(0, 8), sceneId }));

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'video',
        source: 'coverr',
        keywords: query,
      };
    } catch (err: any) {
      logger.warn(
        i18nBackend.t('coverr.error', { jobId: jobId.substring(0, 8), error: err.message ?? err }),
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
