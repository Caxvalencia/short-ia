import { GoogleGenerativeAI } from '@google/generative-ai';
import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { getTempDir } from '../utils/paths';
import { configService } from './config.service';

export class GeminiImageService implements IImageService {
  private apiKey?: string;
  private imageModel: string;

  constructor() {
    const config = configService.getConfig();
    const key = config.GEMINI_API_KEY;

    if (key && key.trim() !== '' && key !== 'AIza...') {
      this.apiKey = key;
    }

    this.imageModel = config.GEMINI_IMAGE_MODEL;
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio: VideoAspectRatio = VideoAspectRatio.PORTRAIT,
  ): Promise<BrollResult> {
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');
    await fs.promises.mkdir(brollDir, { recursive: true });

    if (!this.apiKey) {
      logger.warn(i18nBackend.t('geminiImage.noApiKey'));

      return this.stockFallback(description, sceneId, jobId, durationSeconds);
    }

    try {
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const outputPath = path.join(brollDir, `escena_${sceneId}_${uniqueSuffix}_gemini.png`);
      const prompt = this.buildPrompt(description, aspectRatio);

      logger.info(i18nBackend.t('geminiImage.generating', { model: this.imageModel, sceneId }));

      const genAI = new GoogleGenerativeAI(this.apiKey);
      const model = genAI.getGenerativeModel({ model: this.imageModel });
      const result = await model.generateContent(prompt);
      const response = await result.response;

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const inlineData = part?.inlineData ?? (part as any)?.inline_data;
      const imageData = inlineData?.data;

      if (!imageData) {
        throw new Error(i18nBackend.t('geminiImage.invalidImage'));
      }

      await fs.promises.writeFile(outputPath, Buffer.from(imageData, 'base64'));
      logger.info(
        i18nBackend.t('geminiImage.generatedSuccess', {
          jobId: jobId.substring(0, 8),
          path: outputPath,
        }),
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'image',
        source: 'gemini',
      };
    } catch (error) {
      logger.warn(
        i18nBackend.t('geminiImage.errorFallback', {
          jobId: jobId.substring(0, 8),
          error: String(error),
        }),
      );

      return this.stockFallback(description, sceneId, jobId, durationSeconds);
    }
  }

  private buildPrompt(description: string, aspectRatio: VideoAspectRatio): string {
    const format =
      aspectRatio === VideoAspectRatio.LANDSCAPE
        ? 'horizontal 16:9 widescreen'
        : aspectRatio === VideoAspectRatio.SQUARE
          ? 'square 1:1'
          : 'vertical 9:16 smartphone';

    return [
      `Create a high-quality ${format} visual background for a short-form video scene.`,
      `Scene description: ${description}`,
      'No captions, no logos, no UI, no watermarks, no readable text.',
      'Cinematic composition, strong subject, clean background, high detail, suitable as B-roll.',
    ].join('\n');
  }

  private async stockFallback(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
  ): Promise<BrollResult> {
    const { PexelsService } = require('./pexels.service') as {
      PexelsService: new () => IImageService;
    };

    return new PexelsService().getBroll(description, sceneId, jobId, durationSeconds);
  }
}
