import { i18nBackend } from '@i18n';
import { ElevenLabsVoice, ElevenLabsModel } from '@short-ia/shared';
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

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const key = config.ELEVENLABS_API_KEY;

    if (key && key.trim() !== '' && key !== '...') {
      this.apiKey = key;
    }

    this.modelId = overrideModel ?? config.ELEVENLABS_MODEL_ID ?? ElevenLabsModel.FLASH_V2_5;
    this.voiceId = config.ELEVENLABS_VOICE_ID ?? ElevenLabsVoice.RACHEL;
  }

  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
  ): Promise<AudioResult> {
    if (!this.apiKey) {
      throw new Error(i18nBackend.t('elevenlabs.noApiKey'));
    }

    const selectedVoiceId = voiceName ?? this.voiceId;
    const tempDir = getTempDir();
    const audioDir = path.resolve(tempDir, jobId, 'audio');
    await fs.promises.mkdir(audioDir, { recursive: true });
    const outputPath = path.join(audioDir, `scene_${sceneId}.mp3`);

    logger.info(
      i18nBackend.t('elevenlabs.generating', {
        voiceId: selectedVoiceId,
        modelId: this.modelId,
        sceneId,
      }),
    );

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`;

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

    logger.info(i18nBackend.t('elevenlabs.success', { path: outputPath }));

    return {
      scene_id: sceneId,
      file_path: outputPath,
      duration_ms: Math.max(1000, Math.round((text.length / 15) * 1000)),
    };
  }
}
