import * as fs from 'fs';
import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { GeminiImageService } from './gemini-image.service';
import { FlowImageService } from './flow-image.service';
import { flowBridgeService } from './flow-bridge.service';
import { PexelsService } from './pexels.service';

export class HybridImageService implements IImageService {
  private pexelsService: PexelsService;
  private geminiImageService: GeminiImageService;
  private flowImageService: FlowImageService;
  private jobHistory = new Map<string, ('video' | 'image')[]>();

  constructor() {
    this.pexelsService = new PexelsService();
    this.geminiImageService = new GeminiImageService();
    this.flowImageService = new FlowImageService();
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
          'Eres un clasificador inteligente de recursos visuales para videos. Tu tarea es analizar la descripción visual de una escena y decidir si es más adecuado representarla usando un Video de Stock Real del mundo físico (responde "STOCK") o usando una Imagen Generada por IA por tratarse de un concept abstracto, fantasía, partículas subatómicas/cuánticas, ciencia ficción, diagramas teóricos, recreaciones históricas no grabables, o algo extremadamente específico y ficticio que no existe en stock real (responde "AI"). Responde ÚNICAMENTE con la palabra "STOCK" o "AI". No añadas explicaciones ni puntuación.',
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
    keywords?: string,
  ): Promise<BrollResult> {
    // Inicializar o recuperar historial de tipos de B-Roll elegidos para este Job
    if (sceneId === 1) {
      this.jobHistory.set(jobId, []);
    }
    const history = this.jobHistory.get(jobId) || [];

    // Contar imágenes consecutivas al final del historial actual
    let consecutiveImages = 0;
    for (let k = history.length - 1; k >= 0; k--) {
      if (history[k] === 'image') {
        consecutiveImages++;
      } else {
        break;
      }
    }

    // 1. Determinar si se prefiere generar con IA
    let preferAI = false;
    if (consecutiveImages >= 2) {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Detectadas ${consecutiveImages} imágenes consecutivas. Forzando intento de video de stock para escena ${sceneId} para mantener el dinamismo.`,
      );
      preferAI = false;
    } else {
      preferAI = await this.shouldGenerateAI(description, jobId);
    }

    let finalResult: BrollResult;

    if (preferAI) {
      if (flowBridgeService.isExtensionOnline()) {
        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena clasificada como conceptual/fantasía. Generando imagen IA vía Google Flow Bridge para escena ${sceneId}...`,
        );
        try {
          finalResult = await this.flowImageService.getBroll(
            description,
            sceneId,
            jobId,
            durationSeconds,
            aspectRatio,
          );
        } catch (flowErr) {
          logger.warn(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Flow Bridge falló: ${flowErr}. Usando Gemini API como respaldo.`,
          );
          finalResult = await this.geminiImageService.getBroll(
            description,
            sceneId,
            jobId,
            durationSeconds,
            aspectRatio,
          );
        }
      } else {
        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Extensión offline. Generando imagen IA con Gemini API para escena ${sceneId}...`,
        );

        finalResult = await this.geminiImageService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
        );
      }
    } else {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena física o forzada a video. Intentando obtener clip de video real de stock para escena ${sceneId}...`,
      );

      try {
        // Intentar obtener un clip de stock (video) usando Pexels (que a su vez cae a Pixabay si falla)
        const pexelsResult = await this.pexelsService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
          keywords,
        );

        // Si el recurso es de tipo video, lo usamos de inmediato
        if (pexelsResult && pexelsResult.type === 'video') {
          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Video de stock encontrado para escena ${sceneId}. Fuente: ${pexelsResult.source}`,
          );
          finalResult = pexelsResult;
        } else {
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
          throw new Error('No se encontró un video de stock (solo imágenes de fallback).');
        }
      } catch (err: any) {
        logger.warn(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Error al intentar buscar video de stock: ${err.message ?? err}. Rebotando a generación de imagen IA.`,
        );

        if (flowBridgeService.isExtensionOnline()) {
          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Generando imagen IA vía Google Flow Bridge para escena ${sceneId}...`,
          );
          try {
            finalResult = await this.flowImageService.getBroll(
              description,
              sceneId,
              jobId,
              durationSeconds,
              aspectRatio,
            );
          } catch (flowErr) {
            logger.warn(
              `[HybridImageService] [Job:${jobId.substring(0, 8)}] Flow Bridge falló en fallback: ${flowErr}. Usando Gemini API.`,
            );
            finalResult = await this.geminiImageService.getBroll(
              description,
              sceneId,
              jobId,
              durationSeconds,
              aspectRatio,
            );
          }
        } else {
          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Extensión offline. Generando imagen IA con Gemini API para escena ${sceneId}...`,
          );

          finalResult = await this.geminiImageService.getBroll(
            description,
            sceneId,
            jobId,
            durationSeconds,
            aspectRatio,
          );
        }
      }
    }

    // Registrar tipo en el historial y retornar
    history.push(finalResult.type);
    this.jobHistory.set(jobId, history);

    return finalResult;
  }
}
