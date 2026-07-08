import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';

export class GeminiImageService implements IImageService {
  private apiKey?: string;
  private imageModel: string;

  constructor() {
    const key = process.env['GEMINI_API_KEY'];
    if (key && key.trim() !== '' && key !== 'AIza...') {
      this.apiKey = key;
    }
    this.imageModel = process.env['GEMINI_IMAGE_MODEL'] ?? 'gemini-3.1-flash-image';
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio: VideoAspectRatio = '9:16',
  ): Promise<BrollResult> {
    const tempDir = process.env['TEMP_DIR'] ?? './temp';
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
      const response = await axios.post(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          model: this.imageModel,
          input: [{ type: 'text', text: prompt }],
        },
        {
          timeout: 120000,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
        },
      );

      const imageData = this.extractImageData(response.data);
      if (!imageData) {
        throw new Error('La respuesta de Gemini no incluyó imagen base64');
      }

      await fs.promises.writeFile(outputPath, Buffer.from(imageData, 'base64'));
      logger.info(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] Imagen generada para escena ${sceneId}: ${outputPath}`,
      );

      return {
        scene_id: sceneId,
        file_path: outputPath,
        type: 'image',
        source: 'gemini',
      };
    } catch (error) {
      logger.warn(
        `[GeminiImageService] [Job:${jobId.substring(0, 8)}] Error generando imagen con Gemini: ${error}. Usando fallback stock.`,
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

  private extractImageData(data: any): string | null {
    const direct = data?.output_image?.data ?? data?.interaction?.output_image?.data;
    if (typeof direct === 'string') return direct;

    const candidates = data?.candidates ?? data?.response?.candidates ?? [];
    for (const candidate of candidates) {
      const parts = candidate?.content?.parts ?? [];
      for (const part of parts) {
        const inlineData = part?.inlineData ?? part?.inline_data;
        if (typeof inlineData?.data === 'string' && inlineData?.mimeType?.startsWith('image/')) {
          return inlineData.data;
        }
        if (typeof inlineData?.data === 'string' && inlineData?.mime_type?.startsWith('image/')) {
          return inlineData.data;
        }
      }
    }

    const steps = data?.steps ?? [];
    for (const step of steps) {
      const outputImage = step?.output_image ?? step?.outputImage;
      if (typeof outputImage?.data === 'string') return outputImage.data;
    }

    return null;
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
