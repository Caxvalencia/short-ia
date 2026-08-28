/**
 * Short-IA Web Bridge — Content Script Entry Point
 */

import { logger } from '../shared/logger';
import { BaseBridge } from './bridges/base.bridge';
import { ChatGPTBridge } from './bridges/chatgpt.bridge';
import { FlowBridge } from './bridges/flow.bridge';
import { GeminiBridge } from './bridges/gemini.bridge';

const BRIDGES: BaseBridge[] = [new FlowBridge(), new GeminiBridge(), new ChatGPTBridge()];

async function bootstrap(): Promise<void> {
  const currentUrl = window.location.href;
  const activeBridge = BRIDGES.find((bridge) => bridge.matches(currentUrl));

  if (activeBridge) {
    logger.log(`Activando puente para: ${activeBridge.name}`);
    await activeBridge.init();
  } else {
    logger.warn('No se encontró un puente compatible para esta URL:', currentUrl);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  // En SPAs como Google Flow / Gemini / ChatGPT, dar un breve tiempo de renderizado
  setTimeout(bootstrap, 1500);
}
