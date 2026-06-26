import { GoogleGenerativeAI } from '@google/generative-ai';
import { ITTSService, AudioResult } from '../types/script.types';
import { logger } from '../utils/logger';
import ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs';

export class GeminiTTSService implements ITTSService {
  private genAI: GoogleGenerativeAI;
  private ttsModel: string;
  private voiceName: string;

  constructor() {
    const apiKey = process.env['GEMINI_API_KEY'];
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY no está configurada en las variables de entorno');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.ttsModel = process.env['GEMINI_TTS_MODEL'] ?? 'gemini-2.5-flash-preview-tts';
    // Puck es una voz masculina neutra y de buena calidad. Otras opciones: Charon, Kore, Fenrir, Aoede.
    this.voiceName = process.env['GEMINI_TTS_VOICE'] ?? 'Puck';
  }

  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
    voiceInstructions?: string
  ): Promise<AudioResult> {
    logger.info(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Generando audio para escena ${sceneId}`, { text: text.substring(0, 60) + '...' });

    // Directorio de salida temporal para el Job
    const tempDir = process.env['TEMP_DIR'] ?? './temp';
    const audioDir = path.resolve(tempDir, jobId, 'audio');
    
    // Asegurar que el directorio de salida existe
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
    }

    const tempPcmPath = path.join(audioDir, `escena_${sceneId}_raw.pcm`);
    const outputMp3Path = path.join(audioDir, `escena_${sceneId}.mp3`);

    try {
      const model = this.genAI.getGenerativeModel({ model: this.ttsModel });

      // Si se pasan instrucciones de entonación, se preponenen al texto para que la IA las siga
      const effectiveVoice = voiceName ?? this.voiceName;
      const effectiveText = voiceInstructions
        ? `[Instrucciones de voz: ${voiceInstructions}]\n\n${text}`
        : text;

      logger.debug(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Usando voz: ${effectiveVoice}${
        voiceInstructions ? ` con instrucciones: "${voiceInstructions.substring(0, 50)}"` : ''
      }`);

      // Llamada a la API de Gemini forzando salida de audio multimodal
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: effectiveText }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: effectiveVoice
              }
            }
          }
        }
      } as any);

      const candidate = result.response.candidates?.[0];
      const part = candidate?.content?.parts?.[0];

      if (!part || !part.inlineData) {
        logger.error(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] La API no devolvió inlineData para la escena ${sceneId}`, { response: JSON.stringify(result) });
        throw new Error(`[GeminiTTS] No se recibió el audio en formato inlineData para la escena ${sceneId}`);
      }

      const base64Data = part.inlineData.data;
      const mimeType = part.inlineData.mimeType;
      logger.debug(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Audio recibido de Gemini con mimeType: ${mimeType}. Longitud Base64: ${base64Data.length}`);

      // Escribir PCM temporal a disco
      const buffer = Buffer.from(base64Data, 'base64');
      await fs.promises.writeFile(tempPcmPath, buffer);

      // Convertir PCM a MP3 con FFmpeg
      logger.debug(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Iniciando conversión a MP3 para escena ${sceneId}`);
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempPcmPath)
          .inputFormat('s16le')
          .inputOptions([
            '-ar 24000',
            '-ac 1'
          ])
          .outputFormat('mp3')
          .audioCodec('libmp3lame')
          .audioBitrate('192k')
          .on('end', () => {
            logger.debug(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Conversión a MP3 finalizada para escena ${sceneId}`);
            resolve();
          })
          .on('error', (err) => {
            logger.error(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error en FFmpeg al convertir escena ${sceneId}:`, err);
            reject(err);
          })
          .save(outputMp3Path);
      });

      // Obtener duración exacta del MP3 generado usando ffprobe
      const durationMs = await new Promise<number>((resolve, reject) => {
        ffmpeg.ffprobe(outputMp3Path, (err, metadata) => {
          if (err) {
            logger.error(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error al analizar duración con ffprobe para escena ${sceneId}:`, err);
            return reject(err);
          }
          const durationSeconds = metadata.format.duration;
          if (durationSeconds === undefined) {
            return reject(new Error('[GeminiTTS] ffprobe no pudo determinar la duración del archivo de audio'));
          }
          resolve(Math.round(durationSeconds * 1000));
        });
      });

      logger.info(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Escena ${sceneId} completada. Ruta: ${outputMp3Path}, Duración: ${durationMs}ms`);

      return {
        scene_id: sceneId,
        file_path: outputMp3Path,
        duration_ms: durationMs
      };
    } catch (error) {
      logger.error(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error en generateAudio para escena ${sceneId}:`, error);
      throw error;
    } finally {
      // Limpiar archivo PCM temporal si existe
      if (fs.existsSync(tempPcmPath)) {
        await fs.promises.unlink(tempPcmPath).catch((err) => {
          logger.warn(`[GeminiTTS] [Job:${jobId.substring(0, 8)}] No se pudo eliminar el archivo temporal PCM: ${tempPcmPath}`, err);
        });
      }
    }
  }
}
