import { i18nBackend } from '@i18n';
import { OpenAITtsModel, OpenAITtsVoice } from '@short-ia/shared';
import * as fs from 'fs';
import OpenAI from 'openai';
import * as path from 'path';
import { AudioResult, ITTSService } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class OpenAITTSService implements ITTSService {
  private openai?: OpenAI;
  private model: string;
  private voice: string;

  constructor(overrideModel?: string) {
    const config = configService.getConfig();
    const apiKey = config.OPENAI_API_KEY;

    if (apiKey && apiKey !== 'sk-...' && apiKey.trim() !== '') {
      this.openai = new OpenAI({ apiKey });
    }

    this.model = overrideModel ?? config.OPENAI_TTS_MODEL ?? OpenAITtsModel.TTS_1;
    this.voice = config.OPENAI_TTS_VOICE ?? OpenAITtsVoice.ALLOY;
  }

  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string,
    voiceName?: string,
  ): Promise<AudioResult> {
    if (!this.openai) {
      throw new Error(i18nBackend.t('openaiTts.noApiKey'));
    }

    const selectedVoice = voiceName ?? this.voice;
    const tempDir = getTempDir();
    const audioDir = path.resolve(tempDir, jobId, 'audio');
    await fs.promises.mkdir(audioDir, { recursive: true });
    const outputPath = path.join(audioDir, `scene_${sceneId}.mp3`);

    logger.info(
      i18nBackend.t('openaiTts.generating', {
        model: this.model,
        voice: selectedVoice,
        sceneId,
      }),
    );

    const mp3 = await this.openai.audio.speech.create({
      model: this.model as any,
      voice: selectedVoice as any,
      input: text,
    });

    const buffer = Buffer.from(await mp3.arrayBuffer());
    await fs.promises.writeFile(outputPath, buffer);

    logger.info(i18nBackend.t('openaiTts.success', { path: outputPath }));

    return {
      scene_id: sceneId,
      file_path: outputPath,
      duration_ms: Math.max(1000, Math.round((text.length / 15) * 1000)),
    };
  }
}
