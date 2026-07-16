import * as fs from 'fs';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { PexelsService } from './pexels.service';
import { GeminiImageService } from './gemini-image.service';

export class HybridImageService implements IImageService {
  private pexelsService: PexelsService;
  private geminiImageService: GeminiImageService;

  constructor() {
    this.pexelsService = new PexelsService();
    this.geminiImageService = new GeminiImageService();
  }

  private async shouldGenerateAI(description: string, jobId: string): Promise<boolean> {
    const apiKey = process.env['GEMINI_API_KEY'];

    if (!apiKey) return false;

    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: process.env['GEMINI_TEXT_MODEL'] ?? 'gemini-2.5-flash',
        systemInstruction:
          'Eres un clasificador inteligente de recursos visuales para videos. Tu tarea es analizar la descripción visual de una escena y decidir si es más adecuado representarla usando un Video de Stock Real del mundo físico (responde "STOCK") o usando una Imagen Generada por IA por tratarse de un concepto abstracto, fantasía, partículas subatómicas/cuánticas, ciencia ficción, diagramas teóricos, recreaciones históricas no grabables, o algo extremadamente específico y ficticio que no existe en stock real (responde "AI"). Responde ÚNICAMENTE con la palabra "STOCK" o "AI". No añadas explicaciones ni puntuación.',
      });

      const result = await model.generateContent(
        `Descripción de la escena: "${description}"\nDecisión:`,
      );
      const responseText = result.response.text()?.trim().toUpperCase();

      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Clasificación de escena: "${responseText}" para la descripción: "${description}"`,
      );

      return responseText === 'AI';
    } catch (err) {
      logger.warn(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Error en clasificación inteligente: ${err}. Usando stock por defecto.`,
      );
      return false;
    }
  }

  async getBroll(
    description: string,
    sceneId: number,
    jobId: string,
    durationSeconds: number,
    aspectRatio?: VideoAspectRatio,
  ): Promise<BrollResult> {
    // 1. Determinar si se prefiere generar con IA por tratarse de un concepto conceptual o ficticio
    const preferAI = await this.shouldGenerateAI(description, jobId);

    if (preferAI) {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena clasificada como conceptual/fantasía. Generando imagen IA con Gemini directamente para escena ${sceneId}...`,
      );

      return this.geminiImageService.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
        aspectRatio,
      );
    }

    logger.info(
      `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena física. Intentando obtener clip de video real de stock para escena ${sceneId}...`,
    );

    try {
      // 1. Intentar obtener un clip de stock (video) usando Pexels (que a su vez cae a Pixabay si falla)
      const pexelsResult = await this.pexelsService.getBroll(
        description,
        sceneId,
        jobId,
        durationSeconds,
      );

      // Si el recurso es de tipo video, lo usamos de inmediato
      if (pexelsResult && pexelsResult.type === 'video') {
        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Video de stock encontrado para escena ${sceneId}. Fuente: ${pexelsResult.source}`,
        );
        return pexelsResult;
      }

      // Si el resultado no es un video (sino una imagen estática de fallback o Picsum),
      // eliminamos el archivo temporal que PexelsService descargó para no desperdiciar espacio
      if (pexelsResult && pexelsResult.file_path && fs.existsSync(pexelsResult.file_path)) {
        try {
          fs.unlinkSync(pexelsResult.file_path);
          logger.debug(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Eliminado fallback de imagen estática de stock: ${pexelsResult.file_path}`,
          );
        } catch (err) {
          logger.warn(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] No se pudo eliminar el archivo temporal de stock: ${err}`,
          );
        }
      }
    } catch (err: any) {
      logger.warn(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Error al intentar buscar video de stock: ${err.message ?? err}. Rebotando a generación de imagen IA.`,
      );
    }

    // 2. Si no se encontró un video de stock o falló la búsqueda, recurrir a generar una imagen por IA con Gemini
    logger.info(
      `[HybridImageService] [Job:${jobId.substring(0, 8)}] No se halló clip de video. Generando imagen IA con Gemini para escena ${sceneId}...`,
    );

    return this.geminiImageService.getBroll(
      description,
      sceneId,
      jobId,
      durationSeconds,
      aspectRatio,
    );
  }
}
