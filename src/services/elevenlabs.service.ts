import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { AudioResult, ITTSService } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class ElevenLabsService implements ITTSService {
  private apiKey?: string;
  private modelId: string;
  private voiceId: string;

  constructor() {
    const config = configService.getConfig();
    const key = config.ELEVENLABS_API_KEY;

    if (key && key.trim() !== '' && key !== '...') {
      this.apiKey = key;
    }

    this.modelId = config.ELEVENLABS_MODEL_ID;
    this.voiceId = config.ELEVENLABS_VOICE_ID;
  }

  async generateAudio(text: string, sceneId: number, jobId: string): Promise<AudioResult> {
    if (!this.apiKey) {
      throw new Error('ELEVENLABS_API_KEY no está configurada para generar audio con ElevenLabs.');
    }

    const tempDir = getTempDir();
    const audioDir = path.resolve(tempDir, jobId, 'audio');
    await fs.promises.mkdir(audioDir, { recursive: true });
    const outputPath = path.join(audioDir, `scene_${sceneId}.mp3`);

    logger.info(
      `[ElevenLabs] Generando voz con voice_id "${this.voiceId}" y modelo "${this.modelId}" para escena ${sceneId}...`,
    );

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}`;
    const response = await axios.post(
      url,
      {
        text,
        model_id: this.modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      },
      {
        headers: {
          'xi-api-key': this.apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        responseType: 'arraybuffer',
        timeout: 30000,
      },
    );

    await fs.promises.writeFile(outputPath, Buffer.from(response.data));

    logger.info(`[ElevenLabs] Audio guardado exitosamente: ${outputPath}`);

    return {
      scene_id: sceneId,
      file_path: outputPath,
      duration_ms: Math.max(1000, Math.round((text.length / 15) * 1000)),
    };
  }
}
