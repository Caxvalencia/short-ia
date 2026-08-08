import { BrollResult, IImageService, VideoAspectRatio } from '../types/script.types';
import { logger } from '../utils/logger';
import { configService } from './config.service';
import { CoverrService } from './coverr.service';
import { FlowImageService } from './flow-image.service';
import { GeminiImageService } from './gemini-image.service';
import { NasaService } from './nasa.service';
import { PexelsService } from './pexels.service';
import { PixabayService } from './pixabay.service';
import { UnsplashService } from './unsplash.service';

type SceneCategory = 'AI' | 'NASA' | 'STOCK';

export class HybridImageService implements IImageService {
  private pexelsService: PexelsService;
  private pixabayService: PixabayService;
  private coverrService: CoverrService;
  private nasaService: NasaService;
  private unsplashService: UnsplashService;
  private geminiImageService: GeminiImageService;
  private flowImageService: FlowImageService;
  private jobHistory = new Map<string, ('video' | 'image')[]>();

  constructor() {
    this.pexelsService = new PexelsService();
    this.pixabayService = new PixabayService();
    this.coverrService = new CoverrService();
    this.nasaService = new NasaService();
    this.unsplashService = new UnsplashService();
    this.geminiImageService = new GeminiImageService();
    this.flowImageService = new FlowImageService();
  }

  /**
   * Clasifica la escena en una categoría estratégica (AI, NASA o STOCK) usando el LLM de Gemini.
   */
  private async classifyScene(description: string, jobId: string): Promise<SceneCategory> {
    const apiKey = configService.getConfig().GEMINI_API_KEY;

    if (!apiKey) {
      // Heurística de respaldo si no hay API key de Gemini configurada
      const lower = description.toLowerCase();

      if (
        /espacio|galaxia|planeta|cohete|nasa|astronauta|satelite|marte|luna|nebulosa|telescopio|universo|estrellas/i.test(
          lower,
        )
      ) {
        return 'NASA';
      }

      return 'STOCK';
    }

    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(apiKey);

      const model = genAI.getGenerativeModel({
        model: configService.getConfig().GEMINI_TEXT_MODEL,
        systemInstruction:
          'Eres un clasificador inteligente de recursos visuales para producción de video. Tu objetivo es analizar la descripción de una escena y clasificarla en una de las siguientes 3 categorías:\n' +
          '1. "AI": Conceptos abstractos, fantasía, partículas subatómicas/cuánticas, ciencia ficción, diagramas teóricos, criaturas ficticias, representaciones simbólicas o cosas no grabables físicamente.\n' +
          '2. "NASA": Escenas sobre el espacio exterior, astronomía, planetas, galaxias, cohetes, misiones espaciales, satélites, agujeros negros, la Luna, Marte o astrofísica.\n' +
          '3. "STOCK": Escenas del mundo real físico (personas, ciudades, naturaleza, tecnología cotidiana, trabajo, eventos grabables u objetos reales).\n' +
          'Responde ÚNICAMENTE con una palabra: "AI", "NASA" o "STOCK". Sin explicaciones ni puntuación.',
      });

      const result = await model.generateContent(
        `Descripción de la escena: "${description}"\nCategoría:`,
      );
      const responseText = result.response.text()?.trim().toUpperCase();

      if (responseText === 'AI' || responseText === 'NASA' || responseText === 'STOCK') {
        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Clasificación inteligente: "${responseText}" para la escena: "${description}"`,
        );

        return responseText;
      }

      return 'STOCK';
    } catch (err) {
      logger.warn(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Error en clasificación inteligente: ${err}. Usando STOCK por defecto.`,
      );

      return 'STOCK';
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
    // Inicializar o recuperar el historial de recursos generados para este Job
    if (sceneId === 1) {
      this.jobHistory.set(jobId, []);
    }

    const history = this.jobHistory.get(jobId) || [];

    // Contar imágenes estáticas consecutivas al final del historial
    let consecutiveImages = 0;
    for (let k = history.length - 1; k >= 0; k--) {
      if (history[k] === 'image') {
        consecutiveImages++;
      } else {
        break;
      }
    }

    // Clasificación de la escena
    let category: SceneCategory = await this.classifyScene(description, jobId);

    // Si ya van 2 imágenes estáticas consecutivas, forzamos intento de video real de stock para dar dinamismo
    if (consecutiveImages >= 2 && category === 'AI') {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Detectadas ${consecutiveImages} imágenes consecutivas. Redirigiendo escena ${sceneId} a búsqueda de video de stock para mayor dinamismo.`,
      );

      category = 'STOCK';
    }

    let finalResult: BrollResult | null = null;

    // ── ESTRATEGIA 1: CONCEPTOS ESPACIALES / ASTRONOMÍA (NASA) ──
    if (category === 'NASA') {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena espacial detectada — buscando en NASA Library para escena ${sceneId}...`,
      );

      try {
        finalResult = await this.nasaService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
          keywords,
        );

        if (finalResult && finalResult.source === 'nasa') {
          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] ✓ Recurso espacial obtenido de NASA Library para escena ${sceneId}`,
          );
        }
      } catch (nasaErr) {
        logger.warn(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] NASA Library falló: ${nasaErr}. Continuando a stock general.`,
        );

        finalResult = null;
      }
    }

    // ── ESTRATEGIA 2: CONCEPTOS ABSTRACTOS / FANTASÍA (GENERACIÓN POR IA) ──
    if (category === 'AI' || (!finalResult && category === 'NASA')) {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Escena conceptual/fantasía — buscando generación por IA para escena ${sceneId}...`,
      );

      // Prioridad 1: Google Flow Bridge (Chrome Extension)
      try {
        finalResult = await this.flowImageService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
        );

        logger.info(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] ✓ Imagen generada vía Google Flow Bridge para escena ${sceneId}`,
        );
      } catch (flowErr) {
        logger.warn(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Flow Bridge no disponible para escena ${sceneId}: ${flowErr}. Usando Gemini API.`,
        );

        // Prioridad 2: Gemini API
        try {
          finalResult = await this.geminiImageService.getBroll(
            description,
            sceneId,
            jobId,
            durationSeconds,
            aspectRatio,
          );

          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] ✓ Imagen generada vía Gemini API para escena ${sceneId}`,
          );
        } catch (geminiErr) {
          logger.warn(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] Gemini API falló: ${geminiErr}. Rebotando a stock general.`,
          );

          finalResult = null;
        }
      }
    }

    // ── ESTRATEGIA 3: MUNDO FÍSICO / STOCK REAL DE VIDEO & FOTOS ──
    if (!finalResult || category === 'STOCK') {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Buscando video/foto de stock real (Pexels, Pixabay, Coverr, Unsplash) para escena ${sceneId}...`,
      );

      try {
        // PexelsService ejecuta internamente el flujo: Pexels → Pixabay → Coverr → NASA → Unsplash
        const stockResult = await this.pexelsService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
          keywords,
        );

        if (stockResult) {
          finalResult = stockResult;

          logger.info(
            `[HybridImageService] [Job:${jobId.substring(0, 8)}] ✓ Recurso de stock obtenido para escena ${sceneId}. Fuente: ${stockResult.source} (${stockResult.type})`,
          );
        }
      } catch (stockErr) {
        logger.warn(
          `[HybridImageService] [Job:${jobId.substring(0, 8)}] Fallo en proveedores de stock: ${stockErr}. Intentando generación por IA de último recurso.`,
        );
      }
    }

    // ── RESPALDO FINAL DE EMERGENCIA: GENERACIÓN IA SI TODO LO ANTERIOR FALLA ──
    if (!finalResult) {
      logger.info(
        `[HybridImageService] [Job:${jobId.substring(0, 8)}] Ejecutando respaldo final de emergencia con Gemini IA para escena ${sceneId}...`,
      );

      try {
        finalResult = await this.flowImageService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
        );
      } catch {
        finalResult = await this.geminiImageService.getBroll(
          description,
          sceneId,
          jobId,
          durationSeconds,
          aspectRatio,
        );
      }
    }

    // Registrar en el historial para controlar imágenes consecutivas
    history.push(finalResult.type);
    this.jobHistory.set(jobId, history);

    return finalResult;
  }
}
