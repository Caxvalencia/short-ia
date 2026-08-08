import { GoogleGenerativeAI } from '@google/generative-ai';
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
    aspectRatio: VideoAspectRatio = '9:16',
  ): Promise<BrollResult> {
    const tempDir = getTempDir();
    const brollDir = path.resolve(tempDir, jobId, 'broll');
    await fs.promises.mkdir(brollDir, { recursive: true });

    if (!this.apiKey) {
      logger.warn(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] GEMINI_API_KEY no configurada. Usando fallback stock.`,
      );

      return this.stockFallback(description, sceneId, jobId, durationSeconds);
    }

    try {
      const outputPath = path.join(brollDir, `escena_${sceneId}_gemini.png`);
      const prompt = this.buildPrompt(description, aspectRatio);

      logger.info(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] Generando imagen con el SDK de Gemini para escena ${sceneId}...`,
      );

      const genAI = new GoogleGenerativeAI(this.apiKey);
      const model = genAI.getGenerativeModel({ model: this.imageModel });
      const result = await model.generateContent(prompt);
      const response = await result.response;

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const inlineData = part?.inlineData ?? (part as any)?.inline_data;
      const imageData = inlineData?.data;

      if (!imageData) {
        throw new Error(
          'La respuesta del SDK de Gemini no incluyó una imagen válida en formato base64',
        );
      }

      await fs.promises.writeFile(outputPath, Buffer.from(imageData, 'base64'));
      logger.info(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] Imagen generada con éxito: ${outputPath}`,
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'image',
        source: 'gemini',
      };
    } catch (error) {
      logger.warn(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] Error generando imagen con Gemini SDK: ${error}. Usando fallback stock.`,
      );

      return this.stockFallback(description, sceneId, jobId, durationSeconds);
    }
  }

  private buildPrompt(description: string, aspectRatio: VideoAspectRatio): string {
    const format =
      aspectRatio === '16:9'
        ? 'horizontal 16:9 widescreen'
        : aspectRatio === '1:1'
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
