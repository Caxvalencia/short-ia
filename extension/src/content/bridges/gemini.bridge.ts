/**
 * Gemini Chat Bridge Implementation (Placeholder / Template)
 */

import { logger } from '../../shared/logger';
import { BridgeTask } from '../../types/bridge.types';
import { createBridgeOverlay } from '../dom/overlay';
import { BaseBridge } from './base.bridge';

export class GeminiBridge extends BaseBridge {
  name = 'Gemini Web Bridge';

  matches(url: string): boolean {
    return url.includes('gemini.google.com');
  }

  async init(): Promise<void> {
    logger.log('Gemini Bridge detectado en:', window.location.href);
    createBridgeOverlay('Short-IA Gemini Bridge');
  }

  async processTask(task: BridgeTask): Promise<void> {
    logger.log('Procesando tarea en Gemini Chat:', task.id);
  }
}
