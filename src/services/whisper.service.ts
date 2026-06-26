import * as fs from 'fs';
import OpenAI from 'openai';
import * as path from 'path';
import { SubtitleResult, WordTimestamp } from '../types/script.types';
import { logger } from '../utils/logger';

export class WhisperService {
  private openai?: OpenAI;

  constructor() {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (apiKey && apiKey !== 'sk-...' && apiKey.trim() !== '') {
      this.openai = new OpenAI({ apiKey });
    }
  }

  /**
   * Genera los timestamps palabra por palabra para una escena.
   * Utiliza la API de OpenAI Whisper si está configurada,
   * de lo contrario recurre al algoritmo de Alineación Heurística Proporcional.
   */
  async generateSubtitles(
    text: string,
    audioPath: string,
    durationMs: number,
    sceneId: number,
    jobId: string,
  ): Promise<SubtitleResult> {
    logger.info(
      `[WhisperService] [Job:${jobId.substring(0, 8)}] Generando timestamps para escena ${sceneId}`,
    );

    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const subtitleDir = path.resolve(tempDir, jobId, 'subtitles');

    if (!fs.existsSync(subtitleDir)) {
      fs.mkdirSync(subtitleDir, { recursive: true });
    }

    const srtPath = path.join(subtitleDir, `escena_${sceneId}.srt`);
    let wordTimestamps: WordTimestamp[] = [];

    // 1. Intentar usar la API oficial de Whisper si la clave es válida
    if (this.openai && fs.existsSync(audioPath)) {
      try {
        logger.info(
          `[WhisperService] [Job:${jobId.substring(0, 8)}] Usando OpenAI Whisper API para escena ${sceneId}`,
        );
        const transcription = (await this.openai.audio.transcriptions.create({
          file: fs.createReadStream(audioPath),
          model: 'whisper-1',
          response_format: 'verbose_json',
          timestamp_granularities: ['word'],
        })) as any;

        const words = transcription.words ?? [];
        wordTimestamps = words.map((w: any) => ({
          word: w.word,
          start: parseFloat(w.start.toFixed(3)),
          end: parseFloat(w.end.toFixed(3)),
        }));

        logger.debug(
          `[WhisperService] [Job:${jobId.substring(0, 8)}] Recibidas ${wordTimestamps.length} palabras de Whisper API.`,
        );
      } catch (err: any) {
        logger.warn(
          `[WhisperService] [Job:${jobId.substring(0, 8)}] Error al llamar a Whisper API: ${err.message ?? err}. Usando fallback Heurístico.`,
        );
        wordTimestamps = this.alignHeuristically(text, durationMs);
      }
    } else {
      // 2. Fallback Heurístico local si no hay clave de OpenAI
      logger.debug(
        `[WhisperService] [Job:${jobId.substring(0, 8)}] Clave de OpenAI no configurada o inválida. Usando Alineación Heurística Proporcional.`,
      );
      wordTimestamps = this.alignHeuristically(text, durationMs);
    }

    // 3. Generar el contenido SRT de la escena
    const srtContent = this.generateSRTContent(wordTimestamps);
    await fs.promises.writeFile(srtPath, srtContent, 'utf-8');

    logger.info(
      `[WhisperService] [Job:${jobId.substring(0, 8)}] Subtítulos de escena ${sceneId} escritos en: ${srtPath}`,
    );

    return {
      scene_id: sceneId,
      srt_path: srtPath,
      word_timestamps: wordTimestamps,
    };
  }

  /**
   * Distribuye proporcionalmente la posición de las palabras basándose en la
   * duración real del audio de la escena y la longitud de cada palabra en caracteres.
   */
  private alignHeuristically(text: string, durationMs: number): WordTimestamp[] {
    // Limpiamos saltos de línea y dividimos
    const wordsRaw = text.replace(/\n+/g, ' ').split(/\s+/).filter(Boolean);
    const durationSec = durationMs / 1000;

    if (wordsRaw.length === 0) return [];

    // Asignar un peso a cada palabra según su longitud en caracteres.
    // Sumamos C=2 para amortizar el tiempo del espacio y la transición de pausas.
    const C = 2.0;
    const weights = wordsRaw.map((w) => w.length + C);
    const sumWeights = weights.reduce((a, b) => a + b, 0);

    const wordTimestamps: WordTimestamp[] = [];
    let currentStart = 0;

    for (let i = 0; i < wordsRaw.length; i++) {
      const word = wordsRaw[i];
      const weight = weights[i];
      const wordDuration = (weight / sumWeights) * durationSec;
      const end = currentStart + wordDuration;

      // Limpiar signos de puntuación solo para los metadatos JSON
      const cleanWord = word.replace(
        /^[¿¡"']+|[.,\/#!$%\^&\*;:{}=\-_`~()?"']+|[.,\/#!$%\^&\*;:{}=\-_`~()?"']+$/g,
        '',
      );

      wordTimestamps.push({
        word: cleanWord || word,
        start: parseFloat(currentStart.toFixed(3)),
        end: parseFloat(end.toFixed(3)),
      });

      currentStart = end;
    }

    // Asegurar que la última palabra termine exactamente en la duración del audio
    if (wordTimestamps.length > 0) {
      wordTimestamps[wordTimestamps.length - 1].end = parseFloat(durationSec.toFixed(3));
    }

    return wordTimestamps;
  }

  /**
   * Genera el formato de archivo SRT a partir de una lista de timestamps de palabras.
   * Agrupa los subtítulos en bloques cortos y dinámicos (hasta 3 palabras).
   */
  public generateSRTContent(wordTimestamps: WordTimestamp[], timeOffsetSec = 0): string {
    let srt = '';
    let blockIndex = 1;
    const wordsPerBlock = 3;

    for (let i = 0; i < wordTimestamps.length; i += wordsPerBlock) {
      const chunk = wordTimestamps.slice(i, i + wordsPerBlock);
      if (chunk.length === 0) continue;

      const start = chunk[0].start + timeOffsetSec;
      const end = chunk[chunk.length - 1].end + timeOffsetSec;

      const text = chunk.map((w) => w.word).join(' ');

      srt += `${blockIndex}\n`;
      srt += `${this.formatSRTTime(start)} --> ${this.formatSRTTime(end)}\n`;
      srt += `${text}\n\n`;

      blockIndex++;
    }

    return srt;
  }

  /**
   * Convierte segundos a formato SRT (hh:mm:ss,mmm)
   */
  private formatSRTTime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds - hrs * 3600) / 60);
    const secs = Math.floor(seconds - hrs * 3600 - mins * 60);
    const ms = Math.round((seconds - Math.floor(seconds)) * 1000);

    const pad = (num: number, size: number) => num.toString().padStart(size, '0');

    return `${pad(hrs, 2)}:${pad(mins, 2)}:${pad(secs, 2)},${pad(ms, 3)}`;
  }

  /**
   * Convierte segundos a formato de tiempo ASS (h:mm:ss.cs)
   */
  private formatASSTime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds - hrs * 3600) / 60);
    const secs = Math.floor(seconds - hrs * 3600 - mins * 60);
    const cs = Math.round((seconds - Math.floor(seconds)) * 100);

    const pad = (num: number, size: number) => num.toString().padStart(size, '0');

    return `${hrs}:${pad(mins, 2)}:${pad(secs, 2)}.${pad(cs, 2)}`;
  }

  /**
   * Genera el encabezado y estilos para el archivo ASS.
   */
  public getASSHeader(
    fontName: string = 'Arial Black',
    fontSize: number = 150,
    position: 'top' | 'center' | 'bottom' = 'bottom',
  ): string {
    let marginV = 600;
    if (position === 'center') {
      marginV = 960;
    } else if (position === 'top') {
      marginV = 1500;
    }

    return `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,14,0,2,80,80,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  }

  /**
   * Genera las líneas de diálogo de ASS con efecto de resaltado amarillo palabra por palabra.
   * Agrupa en bloques de hasta 3 palabras.
   * Forza a que las palabras se muestren en MAYÚSCULAS al estilo TikTok/Shorts.
   */
  public generateASSEvents(wordTimestamps: WordTimestamp[], timeOffsetSec = 0): string {
    let events = '';
    const wordsPerBlock = 3;

    for (let i = 0; i < wordTimestamps.length; i += wordsPerBlock) {
      const chunk = wordTimestamps.slice(i, i + wordsPerBlock);
      if (chunk.length === 0) continue;

      // Generar una línea de diálogo por cada palabra del bloque para simular el resaltado
      for (let j = 0; j < chunk.length; j++) {
        const activeWord = chunk[j];

        // El tiempo de inicio y fin corresponde a la palabra activa
        const start = activeWord.start + timeOffsetSec;
        const end = activeWord.end + timeOffsetSec;

        // Construir la frase del bloque coloreando la palabra activa y pasando todo a MAYÚSCULAS
        const text = chunk
          .map((w, idx) => {
            const upperWord = w.word.toUpperCase();
            if (idx === j) {
              return `{\\c&H00FFFF&}${upperWord}{\\c&HFFFFFF&}`;
            }
            return upperWord;
          })
          .join(' ');

        events += `Dialogue: 0,${this.formatASSTime(start)},${this.formatASSTime(end)},Default,,0,0,0,,${text}\n`;
      }
    }

    return events;
  }
}
