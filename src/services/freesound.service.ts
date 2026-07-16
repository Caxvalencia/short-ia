import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';

export class FreesoundService {
  private apiKey?: string;

  constructor() {
    const key = process.env['FREESOUND_API_KEY'];

    if (key && key.trim() !== '' && key !== '...') {
      this.apiKey = key;
    }
  }

  /**
   * Busca música de fondo en Freesound y descarga el preview MP3 de alta calidad.
   *
   * @param tone Tono o estilo de música a buscar
   * @param outputPath Ruta de destino del archivo descargado
   * @param jobId Identificador del Job para logs
   * @param customQuery Término de búsqueda personalizado directo (opcional)
   * @returns Ruta final del archivo descargado, o null si no se pudo obtener
   */
  async downloadBgmByTone(
    tone: string,
    outputPath: string,
    jobId: string,
    customQuery?: string,
  ): Promise<string | null> {
    if (!this.apiKey) {
      logger.warn(
        `[FreesoundService] [Job:${jobId.substring(0, 8)}] FREESOUND_API_KEY no está configurada.`,
      );

      return null;
    }

    // Traducir o mapear tono a términos de búsqueda efectivos en inglés
    const query = customQuery && customQuery.trim() !== '' ? customQuery : this.getQueryForTone(tone);
    logger.info(
      `[FreesoundService] [Job:${jobId.substring(0, 8)}] Buscando música en Freesound para tono "${tone}" con query "${query}"...`,
    );

    try {
      const response = await axios.get('https://freesound.org/apiv2/search/text/', {
        params: {
          query: query,
          filter: 'license:"Creative Commons 0" OR license:"Attribution"',
          fields: 'id,name,previews,duration',
          sort: 'downloads_desc',
          page_size: 10,
          token: this.apiKey,
        },
        timeout: 20000,
      });

      const results = response.data?.results ?? [];
      // Filtrar resultados que duren al menos 30 segundos si es posible, para tener suficiente música de fondo
      let chosenSound = results.find((s: any) => s.duration && s.duration >= 30);

      if (!chosenSound && results.length > 0) {
        chosenSound = results[0]; // Caída al primer resultado
      }

      if (!chosenSound || !chosenSound.previews || !chosenSound.previews['preview-hq-mp3']) {
        logger.warn(
          `[FreesoundService] [Job:${jobId.substring(0, 8)}] No se encontraron pistas de música adecuadas.`,
        );

        return null;
      }

      const downloadUrl = chosenSound.previews['preview-hq-mp3'];
      logger.info(
        `[FreesoundService] [Job:${jobId.substring(0, 8)}] Descargando preview de Freesound: "${chosenSound.name}" (${chosenSound.duration}s)`,
      );

      // Asegurar que el directorio de salida existe
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const tempRawPath = outputPath.replace('.mp3', '_raw.mp3');
      await this.downloadFile(downloadUrl, tempRawPath, jobId);

      logger.info(
        `[FreesoundService] [Job:${jobId.substring(0, 8)}] Re-codificando audio de Freesound para corregir timestamps y permitir loop...`,
      );

      await new Promise<void>((resolve, reject) => {
        const ffmpeg = require('fluent-ffmpeg');
        ffmpeg(tempRawPath)
          .audioCodec('libmp3lame')
          .audioBitrate('192k')
          .on('end', () => {
            resolve();
          })
          .on('error', (err: any) => {
            logger.error(`[FreesoundService] [Job:${jobId.substring(0, 8)}] Error al re-codificar MP3:`, err);
            reject(err);
          })
          .save(outputPath);
      });

      // Eliminar el archivo raw temporal
      try {
        if (fs.existsSync(tempRawPath)) {
          fs.unlinkSync(tempRawPath);
        }
      } catch {}

      return outputPath;
    } catch (error) {
      logger.error(
        `[FreesoundService] [Job:${jobId.substring(0, 8)}] Error al buscar/descargar música de Freesound: ${error}`,
      );

      return null;
    }
  }

  private getQueryForTone(tone: string): string {
    const t = tone.toLowerCase();

    if (
      t.includes('dram') ||
      t.includes('serio') ||
      t.includes('tension') ||
      t.includes('misterio')
    ) {
      return 'ambient dark cinematic music loop';
    }

    if (
      t.includes('happy') ||
      t.includes('energ') ||
      t.includes('divert') ||
      t.includes('alegre') ||
      t.includes('humor')
    ) {
      return 'happy upbeat background music instrumental';
    }

    if (t.includes('lofi') || t.includes('chill') || t.includes('relaj')) {
      return 'lofi beat ambient chill instrumental';
    }

    if (t.includes('tecn') || t.includes('futur') || t.includes('cyber')) {
      return 'electronic synthwave background loop';
    }

    // Por defecto, una pista inspiradora/educativa neutral
    return 'inspiring background music loop instrumental';
  }

  private async downloadFile(url: string, outputPath: string, jobId: string): Promise<void> {
    const writer = fs.createWriteStream(outputPath);
    const response = await axios({
      method: 'GET',
      url,
      responseType: 'stream',
      timeout: 60000,
    });

    response.data.pipe(writer);
    return new Promise((resolve, reject) => {
      response.data.on('error', reject);
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
  }
}
