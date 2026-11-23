import { GoogleGenerativeAI } from '@google/generative-ai';
import { i18nBackend } from '@i18n';
import {
  DEFAULT_GEMINI_TTS_MODEL,
  DEPRECATED_GEMINI_TTS_MODELS,
  GeminiTtsModel,
} from '@short-ia/shared';
import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import { AudioResult, ITTSService } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class GeminiTTSService implements ITTSService {
  private genAI: GoogleGenerativeAI;
  private ttsModel: string;
  private voiceName: string;

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const apiKey = config.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY no está configurada en las variables de entorno');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    const requestedModel = overrideModel ?? config.GEMINI_TTS_MODEL ?? DEFAULT_GEMINI_TTS_MODEL;
    if (DEPRECATED_GEMINI_TTS_MODELS.includes(requestedModel)) {
      logger.warn(
        `[GeminiTTS] Modelo TTS deprecado '${requestedModel}' detectado; migrando automáticamente a '${DEFAULT_GEMINI_TTS_MODEL}'.`,
      );
      this.ttsModel = DEFAULT_GEMINI_TTS_MODEL;
    } else {
      this.ttsModel = requestedModel;
    }
    this.voiceName = config.GEMINI_TTS_VOICE!;
  }

  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
    voiceInstructions?: string,
    voiceStyle?: string,
    audioProfile?: string,
    sceneContext?: string,
    directorNotes?: string,
  ): Promise<AudioResult> {
    logger.info(
      i18nBackend.t('geminiTts.generating', {
        model: this.ttsModel,
        voice: voiceName ?? this.voiceName,
        sceneId,
      }),
    );

    // Directorio de salida temporal para el Job
    const tempDir = getTempDir();
    const audioDir = path.resolve(tempDir, jobId, 'audio');

    // Asegurar que el directorio de salida existe
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
    }

    const tempPcmPath = path.join(audioDir, `scene_${sceneId}_raw.pcm`);
    const outputMp3Path = path.join(audioDir, `scene_${sceneId}.mp3`);

    try {
      const model = this.genAI.getGenerativeModel({ model: this.ttsModel });

      let finalVoice = voiceName ?? this.voiceName;
      let finalInstructions = voiceInstructions || '';
      let styleTag = '';

      // Mapeos especiales de voz según estilo
      if (voiceStyle === 'poetic') {
        if (!voiceName) finalVoice = 'Aoede'; // Aoede es suave y natural, perfecta para poesía
        finalInstructions =
          'Perform a beautiful poetry recital. Speak with a melodious, expressive, slow, and solemn tone, making artistic pauses where appropriate. ' +
          finalInstructions;
      } else if (voiceStyle === 'horror') {
        if (!voiceName) finalVoice = 'Orus'; // Orus es grave y firme
        finalInstructions =
          'Speak in a very deep, dark, whispering, and mysterious voice suitable for a horror story or terror narration. Maintain a slow, suspenseful, and scary tone. ' +
          finalInstructions;
        styleTag = '[whispers] '; // Usar tag nativo whispers
      } else if (voiceStyle === 'funny_female') {
        if (!voiceName) finalVoice = 'Leda'; // Leda es juvenil y juguetona
        finalInstructions =
          'Speak in a high-pitched, playful, energetic, and funny female voice. Make it sound cute, humorous, and expressive, perfect for comedy or a joke. ' +
          finalInstructions;
      } else if (voiceStyle) {
        styleTag = `[${voiceStyle}] `;
      }

      const effectiveVoice = finalVoice;

      // ── Construcción del prompt siguiendo la estructura del Voice Director Framework de Google:
      // Audio Profile + Scene + Director's Notes + Audio Tags + Transcript
      // Ref: https://ai.google.dev/gemini-api/docs/speech-generation
      const parts: string[] = [];

      // [1] Audio Profile: describe el carácter base del narrador
      const profileStr = audioProfile
        ? `Audio Profile: ${audioProfile}. Base voice model: ${effectiveVoice}.`
        : `Audio Profile: professional narrator with a voice configuration suited for social media. Base voice: ${effectiveVoice}.`;
      parts.push(profileStr);

      // [2] Scene: establece el contexto del video y entorno
      const sceneStr = sceneContext
        ? `Scene: ${sceneContext}`
        : 'Scene: Recording a viral short-form social media video narration.';
      parts.push(sceneStr);

      // [3] Director's Notes: instrucciones de acento, ritmo, emoción por escena o globales
      const hookNote =
        sceneId === 1
          ? 'VIRAL HOOK: Deliver with high excitement, enthusiasm, and attention-grabbing energy!'
          : '';
      const combinedNotes = [directorNotes, finalInstructions, hookNote].filter(Boolean).join(' ');
      const pacingGuardrail =
        'Maintain a steady, fluent speaking rate (~160 WPM). Modulate emotion and tone expressively, avoiding extreme speed spikes or unnatural slow drags between phrases.';

      if (combinedNotes.trim()) {
        parts.push(`Director's Notes: ${pacingGuardrail} Scene direction: ${combinedNotes}`);
      } else {
        parts.push(
          `Director's Notes: ${pacingGuardrail} Deliver with high natural energy, emotion and engagement throughout.`,
        );
      }

      // [4] Transcript con Audio Tag opcional
      parts.push(`Transcript:\n${styleTag}${text}`);

      const fullPrompt = parts.join('\n\n');

      logger.debug(
        `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Voz: ${effectiveVoice}${
          voiceStyle ? ` | style: [${voiceStyle}]` : ''
        }${voiceInstructions ? ` | director notes: "${voiceInstructions.substring(0, 60)}"` : ''}`,
      );

      // Llamada a la API de Gemini con el prompt estructurado
      let result: any = null;
      let primaryError: any = null;

      // Intentar hasta 3 veces con el modelo primario seleccionado por el usuario, esperando si ocurre Rate Limit (429)
      const maxRetries = 3;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const model = this.genAI.getGenerativeModel({ model: this.ttsModel });
          logger.info(
            `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Generando audio para escena ${sceneId} con modelo '${this.ttsModel}' (intento ${attempt}/${maxRetries})...`,
          );

          result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: effectiveVoice,
                  },
                },
              },
            },
          } as any);

          if (result?.response?.candidates?.[0]?.content?.parts?.[0]?.inlineData) {
            break;
          }
        } catch (err: any) {
          primaryError = err;
          const errMsg = err?.message || String(err);
          const is429 =
            errMsg.includes('429') ||
            errMsg.includes('Quota exceeded') ||
            errMsg.includes('Too Many Requests');

          if (is429 && attempt < maxRetries) {
            const delayMs = 5000 * attempt;
            logger.warn(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Rate limit (429) en '${this.ttsModel}'. Esperando ${delayMs / 1000}s antes de reintentar (Intento ${attempt + 1}/${maxRetries})...`,
            );
            await new Promise((r) => setTimeout(r, delayMs));
          } else {
            logger.warn(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error en modelo primario '${this.ttsModel}': ${errMsg}`,
            );
            if (!is429) break;
          }
        }
      }

      // Si el modelo primario falló tras los reintentos, intentar fallback con otros modelos con retardo
      if (!result) {
        const fallbackCandidates = [
          GeminiTtsModel.FLASH_TTS_3_8,
          GeminiTtsModel.FLASH_LITE_TTS_3_8,
        ].filter((m) => m !== this.ttsModel);

        for (const fallbackModel of fallbackCandidates) {
          try {
            logger.info(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Intentando modelo fallback '${fallbackModel}' para escena ${sceneId}...`,
            );
            await new Promise((r) => setTimeout(r, 4000));
            const model = this.genAI.getGenerativeModel({ model: fallbackModel });
            result = await model.generateContent({
              contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: effectiveVoice,
                    },
                  },
                },
              },
            } as any);

            if (result?.response?.candidates?.[0]?.content?.parts?.[0]?.inlineData) {
              logger.info(
                `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Audio generado exitosamente con modelo fallback '${fallbackModel}'`,
              );
              break;
            }
          } catch (err: any) {
            logger.warn(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Fallback '${fallbackModel}' también falló: ${err?.message || err}`,
            );
          }
        }
      }

      if (!result) {
        if (primaryError) throw primaryError;

        throw new Error(
          `[GeminiTTS] No se pudo generar audio para la escena ${sceneId} con ningún modelo de Gemini TTS`,
        );
      }

      const candidate = result.response.candidates?.[0];
      const part = candidate?.content?.parts?.[0];

      if (!part || !part.inlineData) {
        logger.error(
          `[GeminiTTS] [Job:${jobId.substring(0, 8)}] La API no devolvió inlineData para la escena ${sceneId}`,
          { response: JSON.stringify(result) },
        );
        throw new Error(
          `[GeminiTTS] No se recibió el audio en formato inlineData para la escena ${sceneId}`,
        );
      }

      const base64Data = part.inlineData.data;
      const mimeType = part.inlineData.mimeType;
      logger.debug(
        `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Audio recibido de Gemini con mimeType: ${mimeType}. Longitud Base64: ${base64Data.length}`,
      );

      // Escribir PCM temporal a disco
      const buffer = Buffer.from(base64Data, 'base64');
      await fs.promises.writeFile(tempPcmPath, buffer);

      // Convertir PCM a MP3 con FFmpeg (eliminando silencios finales anómalos o alucinados)
      logger.debug(
        `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Iniciando conversión a MP3 para escena ${sceneId}`,
      );
      await new Promise<void>((resolve, reject) => {
        ffmpeg(tempPcmPath)
          .inputFormat('s16le')
          .inputOptions(['-ar 24000', '-ac 1'])
          .audioFilters('silenceremove=stop_periods=-1:stop_duration=1:stop_threshold=-40dB')
          .outputFormat('mp3')
          .audioCodec('libmp3lame')
          .audioBitrate('192k')
          .on('end', () => {
            logger.debug(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Conversión a MP3 finalizada para escena ${sceneId}`,
            );
            resolve();
          })
          .on('error', (err) => {
            logger.error(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error en FFmpeg al convertir escena ${sceneId}:`,
              err,
            );
            reject(err);
          })
          .save(outputMp3Path);
      });

      // Obtener duración exacta del MP3 generado usando ffprobe
      const durationMs = await new Promise<number>((resolve, reject) => {
        ffmpeg.ffprobe(outputMp3Path, (err, metadata) => {
          if (err) {
            logger.error(
              `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error al analizar duración con ffprobe para escena ${sceneId}:`,
              err,
            );

            return reject(err);
          }

          const durationSeconds = metadata.format.duration;

          if (durationSeconds === undefined) {
            return reject(
              new Error('[GeminiTTS] ffprobe no pudo determinar la duración del archivo de audio'),
            );
          }
          resolve(Math.round(durationSeconds * 1000));
        });
      });

      logger.info(
        `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Escena ${sceneId} completada. Ruta: ${outputMp3Path}, Duración: ${durationMs}ms`,
      );

      return {
        scene_id: sceneId,
        file_path: outputMp3Path,
        duration_ms: durationMs,
      };
    } catch (error) {
      logger.error(
        `[GeminiTTS] [Job:${jobId.substring(0, 8)}] Error en generateAudio para escena ${sceneId}:`,
        error,
      );
      throw error;
    } finally {
      // Limpiar archivo PCM temporal si existe
      if (fs.existsSync(tempPcmPath)) {
        await fs.promises.unlink(tempPcmPath).catch((err) => {
          logger.warn(
            `[GeminiTTS] [Job:${jobId.substring(0, 8)}] No se pudo eliminar el archivo temporal PCM: ${tempPcmPath}`,
            err,
          );
        });
      }
    }
  }
}
