import { logger } from '../../shared/logger';
import { BridgeTask } from '../../types/bridge.types';
import { createBridgeOverlay } from '../dom/overlay';
import { BaseBridge } from './base.bridge';

export class ChatGPTBridge extends BaseBridge {
  name = 'ChatGPT Web Bridge';

  matches(url: string): boolean {
    return url.includes('chatgpt.com') || url.includes('chat.openai.com');
  }

  async init(): Promise<void> {
    logger.log('ChatGPT Bridge detectado en:', window.location.href);
    createBridgeOverlay('Short-IA ChatGPT Bridge');
  }

  async processTask(task: BridgeTask): Promise<void> {
    logger.log('Procesando tarea en ChatGPT:', task.id);
  }
}
