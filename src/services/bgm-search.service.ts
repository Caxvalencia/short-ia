import * as path from 'path';
import { getAppBaseDir } from '../utils/paths';
import { listBgmFiles } from '../utils/render-options';
import { FreesoundService } from './freesound.service';
import { BgmTrackResult, JamendoService } from './jamendo.service';

export interface BgmSearchParams {
  query?: string;
  provider?: 'all' | 'jamendo' | 'freesound' | 'local';
  limit?: number;
  page?: number;
}

export interface BgmSearchResponse {
  total: number;
  results: BgmTrackResult[];
  providers: string[];
}

export class BgmSearchService {
  private jamendoService = new JamendoService();
  private freesoundService = new FreesoundService();

  /**
   * Busca pistas de audio y música en múltiples proveedores (Jamendo, Freesound, Local).
   */
  async search(params: BgmSearchParams): Promise<BgmSearchResponse> {
    const query = params.query?.trim() || '';
    const provider = params.provider || 'all';
    const limit = Math.min(Math.max(params.limit || 20, 1), 50);
    const page = Math.max(params.page || 1, 1);
    const offset = (page - 1) * limit;

    let results: BgmTrackResult[] = [];

    if (provider === 'jamendo') {
      results = await this.jamendoService.searchTracks(query, limit, offset);
    } else if (provider === 'freesound') {
      results = await this.freesoundService.searchTracks(query, limit, page);
    } else if (provider === 'local') {
      results = this.searchLocalTracks(query, limit, offset);
    } else {
      // 'all': Ejecutar en paralelo y combinar
      const [jamendoTracks, freesoundTracks, localTracks] = await Promise.all([
        this.jamendoService.searchTracks(query, Math.ceil(limit / 2), offset),
        this.freesoundService.searchTracks(query, Math.ceil(limit / 2), page),
        Promise.resolve(this.searchLocalTracks(query, 5, 0)),
      ]);

      results = [...jamendoTracks, ...freesoundTracks, ...localTracks];
    }

    return {
      total: results.length,
      results,
      providers: ['all', 'jamendo', 'freesound', 'local'],
    };
  }

  /**
   * Busca y normaliza pistas preinstaladas en la biblioteca local de la app.
   */
  private searchLocalTracks(query: string, limit: number, offset: number): BgmTrackResult[] {
    const resourcesDir = path.join(getAppBaseDir(), 'resources', 'bgm');
    const localFiles = listBgmFiles(resourcesDir);

    const filtered = localFiles
      .filter((filePath) => {
        if (!query) {
          return true;
        }

        const filename = path.basename(filePath).toLowerCase();

        return filename.includes(query.toLowerCase());
      })
      .slice(offset, offset + limit);

    return filtered.map((filePath) => {
      const filename = path.basename(filePath);
      const cleanName = filename
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      return {
        id: `local_${filename}`,
        name: cleanName,
        artist_name: 'Short IA Library',
        duration: 30, // Estimación estándar de loop
        audio_preview_url: `/api/bgm/stream?track=${encodeURIComponent(filename)}`,
        license_ccurl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        tags: ['local', 'built-in', 'royalty-free'],
        provider: 'local',
      };
    });
  }
}
