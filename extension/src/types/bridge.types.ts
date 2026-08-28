/**
 * Tipos e interfaces del puente de automatización web de Short-IA
 */

export type BridgePlatform = 'flow' | 'gemini' | 'chatgpt' | 'generic';

export interface BridgeTask {
  id: string;
  type?: string;
  platform?: BridgePlatform;
  sceneId?: string | number;
  prompt: string;
  options?: Record<string, any>;
  createdAt?: number;
}

export interface BridgePendingResponse {
  task?: BridgeTask;
  status?: string;
}

export interface BridgeCompletePayload {
  taskId: string;
  imageBase64?: string;
  mediaUrl?: string;
  textResponse?: string;
  metadata?: Record<string, any>;
}

export interface BridgeErrorPayload {
  taskId: string;
  error: string;
}

export interface BridgeLogger {
  log: (...args: any[]) => void;
  warn: (...args: any[]) => void;
  error: (...args: any[]) => void;
}
