import { Request, Response } from 'express';
import { ideasService } from '../../services/ideas.service';
import { logger } from '../../utils/logger';

export class IdeasController {
  static async generateIdeas(req: Request, res: Response): Promise<void> {
    try {
      const { topic, count, language, llm_provider, llm_model, openrouter_model } = req.body || {};

      const ideas = await ideasService.generateIdeas({
        topic,
        count: count ? Number(count) : 5,
        language,
        llm_provider,
        llm_model,
        openrouter_model,
      });

      res.json({
        success: true,
        ideas,
      });
    } catch (error: any) {
      logger.error('Error generando ideas con IA:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al generar ideas con IA',
      });
    }
  }
}
