import { i18nBackend } from '@i18n';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import {
  FREESOUND_PRESET_NAMES,
  FREESOUND_QUERY_MAP,
  resolvePresetForTone,
} from '../shared/bgm-constants';
import { logger } from '../utils/logger';
import { configService } from './config.service';
import { BgmTrackResult } from './jamendo.service';

export class FreesoundService {
  private apiKey?: string;

  constructor() {
    const key = configService.getConfig().FREESOUND_API_KEY;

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

    // Traducir o mapear tono o preset a términos de búsqueda efectivos en inglés
    const rawInput =
      customQuery && customQuery.trim() !== '' && customQuery.toLowerCase() !== 'auto'
        ? customQuery
        : tone;

    const baseQuery = this.getQueryForTone(rawInput);
    const query = `${baseQuery} -siren -alarm -screaming -scream -police -emergency -fart -explosion -gunshot`;

    logger.info(i18nBackend.t('freesound.searching', { tags: query }));

    try {
      const response = await axios.get('https://freesound.org/apiv2/search/text/', {
        params: {
          query: query,
          filter: 'license:"Creative Commons 0" OR license:"Attribution"',
          fields: 'id,name,previews,duration',
          sort: 'downloads_desc',
          page_size: 20,
          token: this.apiKey,
        },
        timeout: 20000,
      });

      const results = response.data?.results ?? [];
      const blockedKeywords = [
        'siren',
        'alarm',
        'screaming',
        'scream',
        'police',
        'emergency',
        'fart',
        'explosion',
        'gunshot',
      ];

      // Filtrar candidatos válidos que duren al menos 20 segundos y no sean efectos de alarma/sirena
      const validCandidates = results.filter((s: any) => {
        if (!s.duration || s.duration < 20 || !s.previews || !s.previews['preview-hq-mp3']) {
          return false;
        }
        const nameLower = (s.name || '').toLowerCase();
        if (blockedKeywords.some((kw) => nameLower.includes(kw))) {
          return false;
        }
        return true;
      });

      let chosenSound = null;
      if (validCandidates.length > 0) {
        // Seleccionar aleatoriamente entre los primeros 10 mejores candidatos para máxima variedad
        const randomIndex = Math.floor(Math.random() * Math.min(validCandidates.length, 10));
        chosenSound = validCandidates[randomIndex];
      } else if (results.length > 0) {
        chosenSound = results[0]; // Fallback al primer resultado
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
            logger.error(
              `[FreesoundService] [Job:${jobId.substring(0, 8)}] Error al re-codificar MP3:`,
              err,
            );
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

  getPresetNameForTone(tone: string): string {
    return resolvePresetForTone(tone);
  }

  private getQueryForTone(inputTone: string): string {
    const tone = inputTone.toLowerCase().trim();

    if (FREESOUND_QUERY_MAP[tone]) {
      return FREESOUND_QUERY_MAP[tone];
    }

    const resolvedPreset = this.getPresetNameForTone(inputTone);
    const presetKey = resolvedPreset.toLowerCase();

    return (
      FREESOUND_QUERY_MAP[presetKey] ||
      FREESOUND_QUERY_MAP[FREESOUND_PRESET_NAMES.INSPIRING_CINEMATIC.toLowerCase()] ||
      'inspiring motivational cinematic background music loop'
    );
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

  /**
   * Obtiene una URL directa de audio preview MP3 de Freesound para reproducir en la interfaz.
   */
  async getPreviewUrl(toneOrPreset: string): Promise<string | null> {
    if (!this.apiKey) {
      return null;
    }

    const baseQuery = this.getQueryForTone(toneOrPreset);
    const query = `${baseQuery} -siren -alarm -screaming -scream -police -emergency -fart -explosion -gunshot`;

    try {
      const response = await axios.get('https://freesound.org/apiv2/search/text/', {
        params: {
          query,
          filter: 'license:"Creative Commons 0" OR license:"Attribution"',
          fields: 'id,name,previews,duration',
          sort: 'downloads_desc',
          page_size: 15,
          token: this.apiKey,
        },
        timeout: 10000,
      });

      const blockedKeywords = [
        'siren',
        'alarm',
        'screaming',
        'scream',
        'police',
        'emergency',
        'fart',
        'explosion',
        'gunshot',
      ];

      const results = response.data?.results ?? [];

      const validCandidates = results.filter((s: any) => {
        if (!s.duration || s.duration < 15 || !s.previews || !s.previews['preview-hq-mp3']) {
          return false;
        }

        const nameLower = (s.name || '').toLowerCase();

        if (blockedKeywords.some((kw) => nameLower.includes(kw))) {
          return false;
        }

        return true;
      });

      if (validCandidates.length > 0) {
        const randomIndex = Math.floor(Math.random() * Math.min(validCandidates.length, 5));

        return validCandidates[randomIndex].previews['preview-hq-mp3'];
      }

      return results[0]?.previews?.['preview-hq-mp3'] ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Busca pistas y efectos de sonido en Freesound API para el buscador interactivo.
   */
  async searchTracks(
    query: string,
    limit: number = 20,
    page: number = 1,
  ): Promise<BgmTrackResult[]> {
    if (!this.apiKey) {
      return [];
    }

    try {
      const searchTerm = query.trim() || 'ambient background music';

      const response = await axios.get('https://freesound.org/apiv2/search/text/', {
        params: {
          query: searchTerm,
          filter: 'license:"Creative Commons 0" OR license:"Attribution"',
          fields: 'id,name,username,previews,duration,license,tags,images',
          sort: 'downloads_desc',
          page_size: limit,
          page,
          token: this.apiKey,
        },
        timeout: 15000,
      });

      const results = response.data?.results ?? [];

      return results
        .filter(
          (s: any) => s.previews && (s.previews['preview-hq-mp3'] || s.previews['preview-lq-mp3']),
        )
        .map(
          (s: any): BgmTrackResult => ({
            id: String(s.id),
            name: s.name || 'Freesound Track',
            artist_name: s.username || 'Freesound Community',
            duration: Math.round(s.duration || 0),
            audio_preview_url: s.previews['preview-hq-mp3'] || s.previews['preview-lq-mp3'],
            license_ccurl: s.license || 'https://creativecommons.org/licenses/by/3.0/',
            image: s.images?.spectral_bw || s.images?.spectral_m || '',
            tags: Array.isArray(s.tags) ? s.tags.slice(0, 5) : [],
            provider: 'freesound',
          }),
        );
    } catch (error: any) {
      logger.warn(
        `[FreesoundService] Error al buscar pistas en Freesound: ${error?.message || error}`,
      );

      return [];
    }
  }
}
