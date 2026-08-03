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
    const query =
      customQuery && customQuery.trim() !== ''
        ? this.getQueryForTone(customQuery)
        : this.getQueryForTone(tone);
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
          page_size: 20,
          token: this.apiKey,
        },
        timeout: 20000,
      });

      const results = response.data?.results ?? [];

      // Filtrar candidatos válidos que duren al menos 20 segundos
      const validCandidates = results.filter(
        (s: any) => s.duration && s.duration >= 20 && s.previews && s.previews['preview-hq-mp3'],
      );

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

  private getQueryForTone(tone: string): string {
    const t = tone.toLowerCase().trim();

    // Coincidencias exactas para los presets de la UI
    const presetMap: Record<string, string> = {
      'chill lofi': 'lofi beat ambient chill instrumental',
      'dark ambient': 'dark ambient cinematic tension loop',
      'upbeat pop': 'happy upbeat pop background music instrumental',
      'epic cinematic': 'epic cinematic orchestral adventure music loop',
      'acoustic folk': 'acoustic guitar folk gentle background music',
      'inspiring cinematic': 'inspiring motivational cinematic background music loop',
      'cyberpunk synthwave': 'synthwave cyberpunk electronic retro loop',
      'mystery & suspense': 'mystery suspense tension investigative background loop',
      'corporate & tech': 'corporate tech minimal ambient background loop',
      'jazz lounge & cafe': 'chill jazz lounge background instrumental',
      'documentary & nature': 'documentary acoustic piano atmospheric nature background',
      'focus & ambient': 'focus calm ambient piano background music',
      'funky & energetic': 'funky energetic groove bass background music',
      'sad & emotional': 'sad emotional piano cello cinematic background',
      'horror & dark drone': 'scary horror dark creepy drone ambient loop',
    };

    if (presetMap[t]) {
      return presetMap[t];
    }

    // Mapeo por palabras clave de tono (Español / Inglés)
    if (t.includes('cyber') || t.includes('synth') || t.includes('futur')) {
      return 'synthwave cyberpunk electronic retro loop';
    }

    if (
      t.includes('misteri') ||
      t.includes('suspens') ||
      t.includes('detectiv') ||
      t.includes('investig')
    ) {
      return 'mystery suspense tension investigative background loop';
    }

    if (
      t.includes('corporat') ||
      t.includes('negocio') ||
      t.includes('empres') ||
      t.includes('invers')
    ) {
      return 'corporate tech minimal ambient background loop';
    }

    if (t.includes('jazz') || t.includes('cafe') || t.includes('lounge')) {
      return 'chill jazz lounge background instrumental';
    }

    if (t.includes('naturalez') || t.includes('documental') || t.includes('histor')) {
      return 'documentary acoustic piano atmospheric nature background';
    }

    if (
      t.includes('concentra') ||
      t.includes('estudi') ||
      t.includes('calma') ||
      t.includes('paz')
    ) {
      return 'focus calm ambient piano background music';
    }

    if (
      t.includes('funk') ||
      t.includes('groove') ||
      t.includes('ritmo') ||
      t.includes('bailable')
    ) {
      return 'funky energetic groove bass background music';
    }

    if (t.includes('triste') || t.includes('emocion') || t.includes('melancol')) {
      return 'sad emotional piano cello cinematic background';
    }

    if (
      t.includes('terror') ||
      t.includes('miedo') ||
      t.includes('horror') ||
      t.includes('creepy')
    ) {
      return 'scary horror dark creepy drone ambient loop';
    }

    if (t.includes('epic') || t.includes('batalla') || t.includes('hero')) {
      return 'epic cinematic orchestral adventure music loop';
    }

    if (t.includes('dram') || t.includes('serio') || t.includes('tension')) {
      return 'dark ambient cinematic tension loop';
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

    if (t.includes('tecn') || t.includes('ia')) {
      return 'technology electronic background loop';
    }

    if (
      t.includes('educat') ||
      t.includes('curios') ||
      t.includes('sabias') ||
      t.includes('interes')
    ) {
      const queries = [
        'inspiring motivational cinematic background music loop',
        'educational acoustic background music instrumental',
        'curiosity acoustic background music loop',
      ];

      return queries[Math.floor(Math.random() * queries.length)]!;
    }

    // Por defecto, variaciones aleatorias para evitar repetición constante
    const defaultQueries = [
      'inspiring background music loop instrumental',
      'motivational corporate acoustic background music',
      'ambient minimal background music loop',
      'uplifting acoustic cinematic background music',
    ];

    return defaultQueries[Math.floor(Math.random() * defaultQueries.length)]!;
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

    const query = this.getQueryForTone(toneOrPreset);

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

      const results = response.data?.results ?? [];
      const validCandidates = results.filter(
        (s: any) => s.duration && s.duration >= 15 && s.previews && s.previews['preview-hq-mp3'],
      );

      if (validCandidates.length > 0) {
        const randomIndex = Math.floor(Math.random() * Math.min(validCandidates.length, 5));

        return validCandidates[randomIndex].previews['preview-hq-mp3'];
      }

      return results[0]?.previews?.['preview-hq-mp3'] ?? null;
    } catch {
      return null;
    }
  }
}
