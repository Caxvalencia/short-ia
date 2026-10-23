import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { i18nBackend } from '@i18n';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { downloadFileWithLimit } from '../utils/download.util';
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
   * Selecciona la URL de video más adecuada para un short desde la colección de NASA.
   * Da prioridad a las resoluciones comprimidas para web (~medium, ~small, ~mobile, ~large)
   * y descarta explícitamente el archivo original (~orig.mp4) que suele contener masters sin comprimir
   * de decenas de Gigabytes innecesarios para un video short.
   */
  private selectOptimalVideoUrl(files: string[]): string | undefined {
    if (!Array.isArray(files) || files.length === 0) return undefined;

    const mp4Files = files.filter(
      (f): f is string =>
        typeof f === 'string' &&
        f.endsWith('.mp4') &&
        !f.includes('preview') &&
        !f.includes('thumb'),
    );

    if (mp4Files.length === 0) return undefined;

    // 1. Prioridad: medium (generalmente 720p / 480p ligero, ideal para shorts: 5 - 30 MB)
    const medium = mp4Files.find((f) => f.includes('~medium.mp4'));
    if (medium) return medium;

    // 2. Prioridad: small o mobile
    const small = mp4Files.find((f) => f.includes('~small.mp4') || f.includes('~mobile.mp4'));
    if (small) return small;

    // 3. Prioridad: large (1080p comprimido por la NASA)
    const large = mp4Files.find((f) => f.includes('~large.mp4'));
    if (large) return large;

    // 4. Cualquier versión comprimida que no sea ~orig.mp4
    const anyCompressed = mp4Files.find((f) => !f.includes('~orig.mp4'));
    if (anyCompressed) return anyCompressed;

    // 5. NUNCA usar ~orig.mp4 por defecto porque puede ser de 30+ GB
    return undefined;
  }

  /**
   * Selecciona la imagen óptima descartando archivos originales astronómicos gigantescos.
   */
  private selectOptimalImageUrl(files: string[]): string | undefined {
    if (!Array.isArray(files) || files.length === 0) return undefined;

    const imageFiles = files.filter(
      (f): f is string =>
        typeof f === 'string' &&
        (f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png')) &&
        !f.includes('thumb'),
    );

    if (imageFiles.length === 0) return undefined;

    const medium = imageFiles.find((f) => f.includes('~medium.jpg') || f.includes('~medium.png'));
    if (medium) return medium;

    const large = imageFiles.find((f) => f.includes('~large.jpg') || f.includes('~large.png'));
    if (large) return large;

    const anyCompressed = imageFiles.find((f) => !f.includes('~orig.'));
    if (anyCompressed) return anyCompressed;

    return undefined;
  }

  /**
   * Descarga un archivo multimedia por streaming con límite estricto de tamaño.
   */
  private async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    // Para videos cortos, un clip de B-Roll no debe superar los 80 MB
    await downloadFileWithLimit(url, outputPath, {
      maxSizeBytes: 80 * 1024 * 1024,
      timeoutMs: 60000,
      jobId,
    });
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
    logger.info(i18nBackend.t('nasa.searching', { jobId: jobId.substring(0, 8), query }));

    try {
      const searchUrl = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=video,image`;
      const res = await axios.get(searchUrl, { timeout: 30000 });
      const items = res.data?.collection?.items ?? [];

      if (items.length === 0) {
        throw new Error(`No se encontraron resultados en la API de la NASA para "${query}"`);
      }

      // 1. Intentar encontrar un video comprimido primero
      for (const item of items.slice(0, 10)) {
        const mediaType = item.data?.[0]?.media_type;
        const collectionHref = item.href;

        if (mediaType === 'video' && collectionHref) {
          try {
            const collectionRes = await axios.get(collectionHref, { timeout: 15000 });
            const files: string[] = collectionRes.data ?? [];
            const mp4Url = this.selectOptimalVideoUrl(files);

            if (mp4Url) {
              const outputPath = path.join(brollDir, `scene_${sceneId}_nasa.mp4`);

              logger.info(
                i18nBackend.t('nasa.downloaded', { jobId: jobId.substring(0, 8), sceneId }),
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
          } catch (err: any) {
            logger.warn(
              `[NasaService] No se pudo procesar video de colección ${collectionHref}: ${err.message ?? err}`,
            );
          }
        }
      }

      // 2. Si no hay videos aptos, buscar una imagen comprimida en los resultados
      for (const item of items.slice(0, 10)) {
        const mediaType = item.data?.[0]?.media_type;
        const collectionHref = item.href;

        if (mediaType === 'image' && collectionHref) {
          try {
            const collectionRes = await axios.get(collectionHref, { timeout: 15000 });
            const files: string[] = collectionRes.data ?? [];
            const imgUrl = this.selectOptimalImageUrl(files);

            if (imgUrl) {
              const outputPath = path.join(brollDir, `scene_${sceneId}_nasa.jpg`);

              logger.info(
                i18nBackend.t('nasa.imageFound', { jobId: jobId.substring(0, 8), sceneId }),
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
          } catch (err: any) {
            logger.warn(
              `[NasaService] No se pudo procesar imagen de colección ${collectionHref}: ${err.message ?? err}`,
            );
          }
        }
      }

      throw new Error(i18nBackend.t('nasa.noMediaFound', { query }));
    } catch (err: any) {
      logger.warn(
        i18nBackend.t('nasa.error', {
          jobId: jobId.substring(0, 8),
          error: err.message ?? String(err),
        }),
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
