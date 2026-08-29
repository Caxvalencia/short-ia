import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';
import { configService } from './config.service';

export interface BgmTrackResult {
  id: string;
  name: string;
  artist_name: string;
  duration: number; // segundos
  audio_preview_url: string;
  license_ccurl?: string;
  image?: string;
  tags: string[];
  provider: 'jamendo' | 'freesound' | 'local';
}

const DEFAULT_JAMENDO_CLIENT_ID = '56d30c95';

export class JamendoService {
  private clientId: string;

  constructor() {
    const configKey = configService.getConfig().JAMENDO_CLIENT_ID;

    this.clientId =
      configKey && configKey.trim() !== '' && configKey !== '...'
        ? configKey
        : DEFAULT_JAMENDO_CLIENT_ID;
  }

  /**
   * Busca pistas de música libre de derechos en Jamendo API.
   *
   * @param query Término de búsqueda (título, tag o género)
   * @param limit Cantidad máxima de pistas a devolver (por defecto 20)
   * @param offset Desplazamiento de paginación
   */
  async searchTracks(
    query: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<BgmTrackResult[]> {
    try {
      const cleanQuery = query.trim();

      const params: Record<string, any> = {
        client_id: this.clientId,
        format: 'jsonpretty',
        limit,
        offset,
        audioformat: 'mp32', // MP3 128kbps para preview óptimo
        include: 'musicinfo',
        order: 'popularity_total_desc',
      };

      if (cleanQuery) {
        params.search = cleanQuery;
      } else {
        params.tags = 'instrumental';
      }

      const response = await axios.get('https://api.jamendo.com/v3.0/tracks/', {
        params,
        timeout: 15000,
      });

      const results = response.data?.results ?? [];

      return results.map((t: any): BgmTrackResult => {
        const rawTags = t.musicinfo?.tags?.genres || [];
        const vartags = t.musicinfo?.tags?.vartags || [];
        const combinedTags = [...new Set([...rawTags, ...vartags])];

        return {
          id: String(t.id),
          name: t.name || 'Untitled Track',
          artist_name: t.artist_name || 'Jamendo Artist',
          duration: Math.round(t.duration || 0),
          audio_preview_url: t.audio || t.audiodownload || '',
          license_ccurl: t.license_ccurl || 'https://creativecommons.org/licenses/by-sa/3.0/',
          image: t.album_image || t.image || '',
          tags: combinedTags,
          provider: 'jamendo',
        };
      });
    } catch (error: any) {
      logger.warn(`[JamendoService] Error al buscar pistas en Jamendo: ${error?.message || error}`);

      return [];
    }
  }

  /**
   * Descarga la pista de audio MP3 en la ruta local especificada.
   */
  async downloadTrack(audioUrl: string, outputPath: string, jobId?: string): Promise<string> {
    const dir = path.dirname(outputPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const response = await axios({
      method: 'GET',
      url: audioUrl,
      responseType: 'stream',
      timeout: 30000,
    });

    return new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(outputPath);

      response.data.pipe(writer);

      writer.on('finish', () => {
        if (jobId) {
          logger.info(
            `[JamendoService] [Job:${jobId.substring(0, 8)}] Pista de Jamendo descargada: ${outputPath}`,
          );
        }

        resolve(outputPath);
      });

      writer.on('error', (err) => {
        try {
          if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
          }
        } catch {}

        reject(err);
      });
    });
  }
}
