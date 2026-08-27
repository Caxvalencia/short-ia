import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { GoogleGenerativeAI } from '@google/generative-ai';

import { i18nBackend } from '@i18n';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class PexelsService implements IImageService {
  private genAI?: GoogleGenerativeAI;
  private geminiModel: string;
  private pexelsApiKey?: string;

  constructor() {
    const config = configService.getConfig();
    const geminiKey = config.GEMINI_API_KEY;

    if (geminiKey) {
      this.genAI = new GoogleGenerativeAI(geminiKey);
    }

    this.geminiModel = config.GEMINI_TEXT_MODEL!;
    const pexelsKey = config.PEXELS_API_KEY;

    if (pexelsKey && pexelsKey !== '...' && pexelsKey.trim() !== '') {
      this.pexelsApiKey = pexelsKey;
    }
  }

  /**
   * Extrae palabras clave en inglés a partir de la descripción visual en español usando Gemini.
   */
  private async getEnglishKeywords(description: string, jobId: string): Promise<string> {
    if (!this.genAI) {
      logger.warn(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] GEMINI_API_KEY no configurada. Usando palabras por defecto para keywords.`,
      );

      return 'abstract background';
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: this.geminiModel,
        systemInstruction:
          'Eres un asistente experto en SEO y stock de video. Tu única tarea es extraer 2 o 3 palabras clave (keywords) en inglés sumamente descriptivas y relevantes que representen la escena visual provista. Debes responder ÚNICAMENTE con las palabras clave separadas por espacio en minúsculas. No agregues puntuación, ni explicaciones, ni introducciones.',
      });

      const prompt = `Descripción visual: ${description}\nKeywords:`;
      const result = await model.generateContent(prompt);
      const text = result.response.text()?.trim().toLowerCase();

      if (!text) {
        throw new Error('Respuesta vacía del modelo de extracción de keywords');
      }

      // Reemplazar saltos de línea y limpiar caracteres especiales
      const keywords = text.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, ' ');

      logger.info(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Keywords extraídas para búsqueda: "${keywords}"`,
      );

      return keywords;
    } catch (error) {
      logger.warn(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Error al extraer keywords con Gemini: ${error}. Usando fallback simple.`,
        error,
      );
      // Fallback simple: extraer algunas palabras representativas si falla
      return 'abstract technology background';
    }
  }

  /**
   * Descarga un archivo desde una URL de manera limpia por streaming.
   */
  async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    logger.debug(
      `[PexelsService] [Job:${jobId.substring(0, 8)}] Descargando recurso desde: ${url} hacia ${outputPath}`,
    );
    const writer = fs.createWriteStream(outputPath);

    try {
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        timeout: 60000, // 60 segundos de timeout
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        },
      });

      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        response.data.on('error', (err: any) => {
          logger.error(
            `[PexelsService] [Job:${jobId.substring(0, 8)}] Error en el stream de respuesta:`,
            err,
          );
          writer.close();
          reject(err);
        });

        writer.on('finish', () => resolve());

        writer.on('error', (err) => {
          logger.error(
            `[PexelsService] [Job:${jobId.substring(0, 8)}] Error al escribir archivo:`,
            err,
          );
          reject(err);
        });
      });
    } catch (err: any) {
      const msg = err?.message ?? String(err);

      logger.error(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Error en petición de descarga axios: ${msg}`,
      );
      writer.close();

      throw new Error(`Error al descargar recurso desde ${url}: ${msg}`);
    }
  }

  /**
   * Descarga de Picsum Photos como Fallback.
   */
  private async downloadPicsumFallback(
    sceneId: number,
    jobId: string,
    brollDir: string,
  ): Promise<BrollResult> {
    const outputPath = path.join(brollDir, `escena_${sceneId}.jpg`);
    // Picsum con id aleatorio para forzar variación
    const randomId = Math.floor(Math.random() * 1000) + sceneId;
    const url = `https://picsum.photos/1080/1920?random=${randomId}`;

    logger.warn(
      `[PexelsService] [Job:${jobId.substring(0, 8)}] Usando fallback Picsum Photos para escena ${sceneId}`,
    );

    try {
      await this.downloadFile(url, outputPath, jobId);

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'image',
        source: 'picsum',
      };
    } catch (err) {
      logger.error(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Error crítico en Picsum fallback:`,
        err,
      );

      throw new Error(`[B-Roll Fallback] No se pudo obtener recurso visual de Picsum: ${err}`);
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
    logger.info(
      `[PexelsService] [Job:${jobId.substring(0, 8)}] Iniciando búsqueda de B-Roll para escena ${sceneId}`,
    );

    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');

    if (!fs.existsSync(brollDir)) {
      fs.mkdirSync(brollDir, { recursive: true });
    }

    // 1. Si no hay API Key de Pexels configurada, ir directo a Picsum fallback
    if (!this.pexelsApiKey) {
      logger.info(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] PEXELS_API_KEY no configurada. Redirigiendo a Fallback Picsum.`,
      );

      return this.tryPixabayFallback(
        description,
        sceneId,
        jobId,
        durationSeconds,
        brollDir,
        keywords,
      );
    }

    try {
      // 2. Usar keywords proporcionados o traducir descripción a keywords en inglés
      const query =
        keywords && keywords.trim().length > 0
          ? keywords
          : await this.getEnglishKeywords(description, jobId);

      // 3. Buscar videos en Pexels
      logger.debug(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Buscando videos en Pexels para: "${query}"`,
      );
      const videoSearchUrl = `https://api.pexels.com/videos/search`;
      const videoRes = await axios.get(videoSearchUrl, {
        headers: { Authorization: this.pexelsApiKey },
        params: {
          query: query,
          orientation: 'portrait',
          per_page: 5,
        },
      });

      const videos = videoRes.data.videos ?? [];

      // Buscar un video que tenga un archivo MP4 con orientación vertical
      if (videos.length > 0) {
        for (const video of videos) {
          // Filtrar los archivos de video
          const files = video.video_files ?? [];
          // Buscar archivo mp4 de buena calidad (preferiblemente hd o de dimensiones verticales 1080x1920 o aproximadas)
          // Pexels suele devolver en video_files enlaces directos a mp4
          const verticalFile = files.find(
            (f: any) => f.file_type === 'video/mp4' && f.width < f.height,
          );
          // Si no hay un filtro tan estricto de vertical, usar el primer mp4 disponible
          const chosenFile = verticalFile ?? files.find((f: any) => f.file_type === 'video/mp4');

          if (chosenFile && chosenFile.link) {
            const outputPath = path.join(brollDir, `escena_${sceneId}.mp4`);
            logger.info(
              `[PexelsService] [Job:${jobId.substring(0, 8)}] Video encontrado en Pexels para escena ${sceneId}. ID: ${video.id}`,
            );

            await this.downloadFile(chosenFile.link, outputPath, jobId);

            return {
              scene_id: sceneId,
              file_path: outputPath,
              type: 'video',
              source: 'pexels',
              keywords: query,
            };
          }
        }
      }

      // 4. Si no encontramos videos, buscar fotos verticales en Pexels
      logger.warn(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] No se encontraron videos verticales. Buscando fotos en Pexels para: "${query}"`,
      );
      const photoSearchUrl = `https://api.pexels.com/v1/search`;
      const photoRes = await axios.get(photoSearchUrl, {
        headers: { Authorization: this.pexelsApiKey },
        params: {
          query: query,
          orientation: 'portrait',
          per_page: 5,
        },
      });

      const photos = photoRes.data.photos ?? [];
      if (photos.length > 0) {
        const photo = photos[0];
        // Pexels provee varias resoluciones: large2x, large, medium, original, portrait
        const downloadUrl = photo.src?.portrait ?? photo.src?.large2x ?? photo.src?.original;

        if (downloadUrl) {
          const outputPath = path.join(brollDir, `escena_${sceneId}.jpg`);
          logger.info(
            `[PexelsService] [Job:${jobId.substring(0, 8)}] Foto encontrada en Pexels para escena ${sceneId}. ID: ${photo.id}`,
          );

          await this.downloadFile(downloadUrl, outputPath, jobId);

          return {
            scene_id: sceneId,
            file_path: outputPath,
            type: 'image',
            source: 'pexels',
            keywords: query,
          };
        }
      }

      // 5. Fallback final si la búsqueda no arrojó ningún resultado
      logger.warn(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] No se encontraron recursos en Pexels para "${query}". Probando Pixabay/Picsum.`,
      );

      return this.tryPixabayFallback(
        description,
        sceneId,
        jobId,
        durationSeconds,
        brollDir,
        keywords,
        aspectRatio,
      );
    } catch (err: any) {
      logger.warn(
        i18nBackend.t('pexels.error', { jobId: jobId.substring(0, 8), error: err.message ?? err }),
      );

      return this.tryPixabayFallback(
        description,
        sceneId,
        jobId,
        durationSeconds,
        brollDir,
        keywords,
        aspectRatio,
      );
    }
  }

  private async tryPixabayFallback(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    brollDir: string,
    keywords?: string,
    aspectRatio?: VideoAspectRatio,
  ): Promise<BrollResult> {
    // 1. Intentar Pixabay
    try {
      const { PixabayService } = require('./pixabay.service') as {
        PixabayService: typeof import('./pixabay.service').PixabayService;
      };

      const pixabay = new PixabayService();

      return await pixabay.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
        aspectRatio,
        keywords,
      );
    } catch (pixabayErr) {
      logger.warn(
        i18nBackend.t('pexels.pixabayFallbackFailed', {
          jobId: jobId.substring(0, 8),
          error: String(pixabayErr),
        }),
      );
    }

    // 2. Intentar Coverr
    try {
      const { CoverrService } = require('./coverr.service') as {
        CoverrService: typeof import('./coverr.service').CoverrService;
      };

      const coverr = new CoverrService();

      return await coverr.getBroll(description, sceneId, jobId, durationSeconds);
    } catch (coverrErr) {
      logger.warn(
        i18nBackend.t('pexels.coverrFallbackFailed', {
          jobId: jobId.substring(0, 8),
          error: String(coverrErr),
        }),
      );
    }

    // 3. Intentar NASA
    try {
      const { NasaService } = require('./nasa.service') as {
        NasaService: typeof import('./nasa.service').NasaService;
      };

      const nasa = new NasaService();

      return await nasa.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
        aspectRatio,
        keywords,
      );
    } catch (nasaErr) {
      logger.warn(
        i18nBackend.t('pexels.nasaFallbackFailed', {
          jobId: jobId.substring(0, 8),
          error: String(nasaErr),
        }),
      );
    }

    // 4. Intentar Unsplash (si está configurado)
    try {
      const { UnsplashService } = require('./unsplash.service') as {
        UnsplashService: typeof import('./unsplash.service').UnsplashService;
      };

      const unsplash = new UnsplashService();

      return await unsplash.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
        aspectRatio,
        keywords,
      );
    } catch (unsplashErr) {
      logger.warn(
        `[PexelsService] [Job:${jobId.substring(0, 8)}] Unsplash fallback falló: ${unsplashErr}. Usando Picsum.`,
      );
    }

    // 5. Fallback final Picsum
    return this.downloadPicsumFallback(sceneId, jobId, brollDir);
  }

  /**
   * Realiza una búsqueda directa de videos portrait/verticales en Pexels y los devuelve.
   */
  async searchVideosList(query: string): Promise<any[]> {
    if (!this.pexelsApiKey) {
      logger.warn(
        '[PexelsService] PEXELS_API_KEY no configurada. No se puede realizar búsqueda manual.',
      );

      return [];
    }

    try {
      // Si el query está en español, intentamos traducirlo
      const finalQuery = this.genAI ? await this.getEnglishKeywords(query, 'search') : query;

      logger.info(`[PexelsService] Buscando videos manual para: "${finalQuery}"`);
      const videoSearchUrl = `https://api.pexels.com/videos/search`;
      const videoRes = await axios.get(videoSearchUrl, {
        headers: { Authorization: this.pexelsApiKey },
        params: {
          query: finalQuery,
          orientation: 'portrait',
          per_page: 15,
        },
      });

      const videos = videoRes.data.videos ?? [];
      const results: any[] = [];

      for (const video of videos) {
        const files = video.video_files ?? [];
        // Encontrar archivo mp4 vertical de buena calidad
        const verticalFile = files.find(
          (f: any) => f.file_type === 'video/mp4' && f.width < f.height,
        );
        const chosenFile = verticalFile ?? files.find((f: any) => f.file_type === 'video/mp4');

        if (chosenFile && chosenFile.link) {
          results.push({
            id: video.id,
            url: video.url,
            image: video.image, // Miniatura del video
            duration: video.duration,
            width: video.width,
            height: video.height,
            download_url: chosenFile.link,
            user: video.user?.name ?? '',
            source: 'pexels',
          });
        }
      }

      return results;
    } catch (err: any) {
      logger.error('[PexelsService] Error al buscar videos en Pexels:', err);

      return [];
    }
  }
}
