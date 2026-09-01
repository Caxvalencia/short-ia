/**
 * Gemini Chat Bridge Implementation
 * Automatiza la interfaz web de Gemini (gemini.google.com) para generar guiones y textos.
 */

import { bridgeFetch } from '../../shared/bridge-fetch';
import { setExtensionLanguage, tExt } from '../../shared/i18n';
import { logger } from '../../shared/logger';
import { PortDiscovery } from '../../shared/port-discovery';
import { BridgePlatform, BridgeTask } from '../../types/bridge.types';
import { sleep } from '../dom/dom-utils';
import { createBridgeOverlay, updateBridgeOverlay } from '../dom/overlay';
import { BaseBridge } from './base.bridge';

const MAX_GENERATION_WAIT_MS = 180_000; // 3 minutos max

export class GeminiBridge extends BaseBridge {
  name = 'Gemini Web Bridge';
  private isProcessing = false;

  matches(url: string): boolean {
    return url.includes('gemini.google.com');
  }

  async init(): Promise<void> {
    logger.log('Inicializando Gemini Bridge en:', window.location.href);
    createBridgeOverlay('Short-IA Gemini Bridge');
    await PortDiscovery.discoverActivePort();

    setInterval(() => this.pollForTasks(), 3000);
    setTimeout(() => this.pollForTasks(), 1500);

    logger.log(
      `Polling activo en puerto ${PortDiscovery.currentPort}. Esperando tareas de texto...`,
    );
  }

  private async pollForTasks(): Promise<void> {
    if (this.isProcessing) return;

    try {
      const port = await PortDiscovery.discoverActivePort();
      const resp = await bridgeFetch(`http://localhost:${port}/api/flow-bridge/pending`);

      if (!resp.ok) {
        updateBridgeOverlay(tExt('overlay.reconnecting', { port }), '#f59e0b');

        return;
      }

      const data = await resp.json();

      if (data?.language) {
        setExtensionLanguage(data.language);
      }

      if (data && data.task) {
        const taskPlatform = data.task.platform || BridgePlatform.GOOGLE_FLOW;
        const taskType = data.task.type || 'media';
        const isGeminiPlatform = taskPlatform === BridgePlatform.GEMINI_WEB;
        const isExcludedPlatform = taskPlatform === BridgePlatform.CHATGPT_WEB;

        if (isGeminiPlatform || (taskType === 'text' && !isExcludedPlatform)) {
          logger.log('Tarea asignada a Gemini Web:', data.task.id);

          await this.acknowledgeTask(data.task.id);
          await this.processTask(data.task);
        }
      } else {
        updateBridgeOverlay(tExt('overlay.connectedWaiting'), '#22c55e');
      }
    } catch {
      updateBridgeOverlay(
        tExt('overlay.searchingServer', { port: PortDiscovery.currentPort }),
        '#ef4444',
      );
    }
  }

  private async acknowledgeTask(taskId: string): Promise<boolean> {
    try {
      const port = PortDiscovery.currentPort;

      const resp = await bridgeFetch(`http://localhost:${port}/api/flow-bridge/ack`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });

      return resp.ok;
    } catch {
      return false;
    }
  }

  async processTask(task: BridgeTask): Promise<void> {
    this.isProcessing = true;
    updateBridgeOverlay(tExt('gemini.generating'), '#f59e0b');
    logger.log('Iniciando tarea en Gemini Chat:', task.id);

    try {
      // 1. Encontrar el editor de entrada
      const editor = this.findEditor();

      if (!editor) {
        throw new Error(
          'No se encontró la caja de texto de Gemini. Asegúrate de estar en gemini.google.com/app',
        );
      }

      // 2. Contar respuestas previas antes de enviar
      const initialResponsesCount = this.getAssistantResponses().length;

      // 3. Escribir el prompt en el editor
      updateBridgeOverlay(tExt('gemini.generating'), '#3b82f6');
      await this.writeToEditor(editor, task.prompt);
      await sleep(300);

      // 4. Disparar el botón de envío
      const sent = await this.clickSendButton(editor);

      if (!sent) {
        throw new Error('No se pudo enviar el prompt a Gemini.');
      }

      // 5. Esperar a que la generación termine
      updateBridgeOverlay(tExt('gemini.generating'), '#3b82f6');
      const responseText = await this.waitForGenerationComplete(initialResponsesCount);

      if (!responseText) {
        throw new Error('No se pudo extraer la respuesta generada de Gemini.');
      }

      updateBridgeOverlay(tExt('gemini.extracting'), '#10b981');
      await this.sendResult(task.id, responseText, true);

      updateBridgeOverlay(tExt('gemini.completed'), '#22c55e');
      await sleep(2500);
      updateBridgeOverlay(tExt('overlay.connectedWaiting'), '#22c55e');
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      logger.error('Error en GeminiBridge:', errorMsg);
      updateBridgeOverlay(tExt('gemini.error', { error: errorMsg.substring(0, 30) }), '#ef4444');

      await this.sendResult(task.id, '', false, errorMsg);
    } finally {
      this.isProcessing = false;
    }
  }

  private findEditor(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>('div[role="textbox"]') ||
      document.querySelector<HTMLElement>('rich-textarea div[contenteditable="true"]') ||
      document.querySelector<HTMLElement>('div.ql-editor') ||
      document.querySelector<HTMLElement>('textarea')
    );
  }

  private async writeToEditor(editor: HTMLElement, text: string): Promise<void> {
    editor.focus();
    await sleep(100);

    // Limpiar contenido previo si existe
    if (editor.isContentEditable) {
      editor.innerHTML = '';
      document.execCommand('selectAll', false, undefined);
      document.execCommand('delete', false, undefined);

      // Usar execCommand insertText para que los frameworks React/Angular/Wiz capturen el input
      const success = document.execCommand('insertText', false, text);

      if (!success) {
        editor.innerText = text;
      }

      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (editor instanceof HTMLTextAreaElement) {
      editor.value = text;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  private async clickSendButton(editor: HTMLElement): Promise<boolean> {
    // Intentar buscar el botón de envío
    const sendButton =
      document.querySelector<HTMLElement>('button[aria-label*="Enviar"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Send"]') ||
      document.querySelector<HTMLElement>('button.send-button') ||
      document.querySelector<HTMLElement>('.send-button-container button') ||
      document.querySelector<HTMLElement>('button[mat-icon-button]');

    if (sendButton && !sendButton.hasAttribute('disabled')) {
      sendButton.click();

      return true;
    }

    // Fallback: Disparar Enter en el editor
    editor.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true,
      }),
    );

    return true;
  }

  private getAssistantResponses(): Element[] {
    const responses = Array.from(
      document.querySelectorAll(
        'message-content, .model-response-text, model-response, .response-container-content',
      ),
    );

    return responses;
  }

  private async waitForGenerationComplete(initialCount: number): Promise<string | null> {
    const startTime = Date.now();
    let lastContent = '';
    let stableIterations = 0;

    while (Date.now() - startTime < MAX_GENERATION_WAIT_MS) {
      await sleep(1000);

      const responses = this.getAssistantResponses();

      // Verificar si hay una nueva respuesta o si la última creció
      if (responses.length > 0) {
        const lastResponseEl = responses[responses.length - 1] as HTMLElement;
        const currentContent = (
          lastResponseEl.innerText ||
          lastResponseEl.textContent ||
          ''
        ).trim();

        // Detectar si el botón de "Detener respuesta" sigue presente
        const stopBtn =
          document.querySelector('button[aria-label*="Detener"]') ||
          document.querySelector('button[aria-label*="Stop"]') ||
          document.querySelector('mat-progress-spinner');

        if (currentContent.length > 50) {
          if (!stopBtn) {
            // Si no hay botón de stop y el contenido no cambia por 2 segundos, se completó
            if (currentContent === lastContent) {
              stableIterations++;

              if (stableIterations >= 2) {
                return currentContent;
              }
            } else {
              stableIterations = 0;
            }
          }
        }

        lastContent = currentContent;
      }
    }

    return lastContent || null;
  }

  private async sendResult(
    taskId: string,
    textResponse: string,
    success: boolean,
    errorMsg?: string,
  ): Promise<boolean> {
    const port = PortDiscovery.currentPort;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const resp = await bridgeFetch(`http://localhost:${port}/api/flow-bridge/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            taskId,
            textResponse,
            mediaType: 'text',
            mimeType: 'text/plain',
            success,
            error: errorMsg,
          }),
        });

        if (resp.ok) {
          return true;
        }
      } catch {}

      await sleep(1500);
    }

    return false;
  }
}
