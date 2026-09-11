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
import { createBridgeOverlay, isListeningActive, updateBridgeOverlay } from '../dom/overlay';
import { BaseBridge } from './base.bridge';

const MAX_GENERATION_WAIT_MS = 180_000; // 3 minutos max

export class GeminiBridge extends BaseBridge {
  name = 'Gemini Web Bridge';
  private isProcessing = false;

  matches(url: string): boolean {
    return url.includes('gemini.google.com');
  }

  async init(): Promise<void> {
    logger.log('Inicializando Gemini Chat Bridge en:', window.location.href);
    createBridgeOverlay('Short-IA Gemini Bridge');
    await PortDiscovery.discoverActivePort();

    setInterval(() => this.pollForTasks(), 3000);
    setTimeout(() => this.pollForTasks(), 1500);

    logger.log(
      `Polling activo en puerto ${PortDiscovery.currentPort}. Esperando tareas de texto...`,
    );
  }

  private async pollForTasks(): Promise<void> {
    if (this.isProcessing || !isListeningActive()) return;

    try {
      const port = await PortDiscovery.discoverActivePort();
      const resp = await bridgeFetch(
        `http://localhost:${port}/api/flow-bridge/pending?platform=gemini`,
      );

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
      document.querySelector<HTMLElement>('div.ql-editor[contenteditable="true"]') ||
      document.querySelector<HTMLElement>('rich-textarea div[contenteditable="true"]') ||
      document.querySelector<HTMLElement>('div[role="textbox"][contenteditable="true"]') ||
      document.querySelector<HTMLElement>(
        '.text-input-field_textarea div[contenteditable="true"]',
      ) ||
      document.querySelector<HTMLElement>('textarea')
    );
  }

  private findSendButton(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>('div[data-test-id="send-button-container"] button') ||
      document.querySelector<HTMLElement>('gem-icon-button.send-button button') ||
      document.querySelector<HTMLElement>('button.send-button') ||
      document.querySelector<HTMLElement>('button[aria-label*="Send message"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Enviar mensaje"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Send"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Enviar"]')
    );
  }

  private async writeToEditor(editor: HTMLElement, text: string): Promise<void> {
    editor.focus();
    await sleep(100);

    // Limpiar contenido previo si existe e insertar texto respetando saltos de línea y Trusted Types
    if (editor.isContentEditable) {
      editor.replaceChildren();

      // En Quill / Gemini, cada párrafo se representa con un elemento <p>.
      // Usar createElement y textContent es 100% compatible con Trusted Types
      // y evita que document.execCommand("insertText") trunque el texto en el primer salto de línea (\n).
      const lines = text.split('\n');
      for (const line of lines) {
        const p = document.createElement('p');
        if (line.length === 0) {
          p.appendChild(document.createElement('br'));
        } else {
          p.textContent = line;
        }
        editor.appendChild(p);
      }

      // Posicionar el cursor al final
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(editor);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {}

      // Disparar eventos para que Angular/Wiz/Quill detecte el cambio de texto
      editor.dispatchEvent(
        new InputEvent('beforeinput', {
          bubbles: true,
          composed: true,
          inputType: 'insertText',
          data: text,
        }),
      );
      editor.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          composed: true,
          inputType: 'insertText',
        }),
      );
      editor.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    } else if (editor instanceof HTMLTextAreaElement) {
      editor.value = text;
      editor.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
  }

  private async clickSendButton(editor: HTMLElement): Promise<boolean> {
    // Esperar hasta 3s a que el botón de envío se active tras registrar el input
    for (let i = 0; i < 20; i++) {
      const sendButton = this.findSendButton();

      if (
        sendButton &&
        !sendButton.hasAttribute('disabled') &&
        sendButton.getAttribute('aria-disabled') !== 'true'
      ) {
        sendButton.focus();
        await sleep(100);
        sendButton.click();
        logger.log('[GeminiBridge] ✓ Botón de envío clickeado.');

        return true;
      }

      await sleep(150);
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

  private getAssistantResponses(): HTMLElement[] {
    const responses = Array.from(
      document.querySelectorAll<HTMLElement>(
        'model-response, message-content, .model-response-text, .response-container-content, response-container, [data-test-id="model-response"]',
      ),
    );

    return responses;
  }

  private extractContentFromElement(el: HTMLElement): string {
    if (!el) {
      return '';
    }

    // 1. Si contiene bloque de código <pre><code> o <code-block>
    const codeBlock = el.querySelector('code-block pre code, pre code, code-block code, code');

    if (codeBlock) {
      const clone = codeBlock.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll('button, svg, .copy-button, [aria-label*="Copy"], [aria-label*="Copiar"]')
        .forEach((b) => b.remove());

      const codeText = (clone.textContent || '').trim();

      if (codeText.length > 10) {
        return codeText;
      }
    }

    // 2. Si contiene contenedor de contenido de mensaje
    const messageContent = el.querySelector<HTMLElement>(
      'message-content, .model-response-text, .markdown',
    );

    if (messageContent) {
      const clone = messageContent.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll('button, svg, .copy-button, [aria-label*="Copy"], [aria-label*="Copiar"]')
        .forEach((b) => b.remove());

      const text = (clone.textContent || '').trim();

      if (text.length > 0) {
        return text;
      }
    }

    // 3. Fallback en el contenedor
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('button, svg, .response-action-buttons').forEach((b) => b.remove());

    return (clone.textContent || '').trim();
  }

  private isStreamingActive(): boolean {
    // 1. Botón de detener generación en el área de input
    const stopButton =
      document.querySelector<HTMLElement>(
        'div[data-test-id="send-button-container"] button[aria-label*="Stop"]',
      ) ||
      document.querySelector<HTMLElement>(
        'div[data-test-id="send-button-container"] button[aria-label*="Detener"]',
      ) ||
      document.querySelector<HTMLElement>('button[aria-label*="Stop response"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Detener respuesta"]') ||
      document.querySelector<HTMLElement>('mat-icon[data-mat-icon-name="stop"]') ||
      document.querySelector<HTMLElement>('mat-icon[fonticon="stop"]');

    if (stopButton) {
      return true;
    }

    // 2. Indicadores de progreso/animación de Gemini
    const loadingEl = document.querySelector(
      'mat-progress-spinner, .sparkle-loading, .gds-loading-bar, .loading-indicator, [data-test-id="loading-indicator"]',
    );

    if (loadingEl) {
      return true;
    }

    return false;
  }

  private hasTurnActionButtons(turnEl: HTMLElement): boolean {
    if (!turnEl) {
      return false;
    }

    return !!turnEl.querySelector(
      '.response-action-buttons, [data-test-id="response-action-buttons"], [aria-label*="Copy"], [aria-label*="Copiar"], [aria-label*="Share"], [aria-label*="Compartir"]',
    );
  }

  private async waitForGenerationComplete(initialCount: number): Promise<string | null> {
    const startTime = Date.now();
    logger.log('[GeminiBridge] Iniciando espera de respuesta. Conteo previo:', initialCount);

    return new Promise((resolve) => {
      let lastContent = '';
      let stableCount = 0;
      let isResolved = false;

      const finish = (content: string, reason: string) => {
        if (isResolved) return;

        isResolved = true;
        clearInterval(intervalId);
        logger.log(
          `[GeminiBridge] ✅ Finalizado con éxito (${reason}):`,
          content.substring(0, 100),
        );
        resolve(content || null);
      };

      const checkState = () => {
        if (isResolved) return;

        if (Date.now() - startTime > MAX_GENERATION_WAIT_MS) {
          finish(lastContent, 'Timeout máximo alcanzado');

          return;
        }

        const responses = this.getAssistantResponses();

        if (responses.length === 0) {
          return;
        }

        // Tomar el turno más reciente
        const lastResponseEl = responses[responses.length - 1];
        const currentContent = this.extractContentFromElement(lastResponseEl);

        if (!currentContent || currentContent.length < 10) {
          return;
        }

        const streaming = this.isStreamingActive();

        // Feedback en tiempo real en el overlay
        updateBridgeOverlay(
          `${tExt('gemini.generating')} (${currentContent.length} chars)`,
          streaming ? '#3b82f6' : '#10b981',
        );

        // 1. Detección por JSON válido y completo
        const trimmed = currentContent.trim();
        const isClosedJson =
          (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
          (trimmed.startsWith('{') && trimmed.endsWith('}'));

        if (isClosedJson && trimmed.length > 30 && !streaming) {
          try {
            const parsed = JSON.parse(trimmed);

            if (parsed && (Array.isArray(parsed) || typeof parsed === 'object')) {
              finish(trimmed, 'JSON completo y parseable');

              return;
            }
          } catch {
            // Sigue esperando mientras se completa la estructura
          }
        }

        // 2. Detección por presencia de botones de acción en el turno y streaming inactivo
        const hasActionButtons = this.hasTurnActionButtons(lastResponseEl);

        if (hasActionButtons && !streaming && currentContent.length > 30) {
          finish(currentContent, 'Botones de acción montados y streaming inactivo');

          return;
        }

        // 3. Detección por estabilidad del contenido cuando el streaming cesa
        if (currentContent === lastContent) {
          stableCount++;

          if (!streaming && stableCount >= 3 && currentContent.length > 30) {
            finish(currentContent, 'Contenido estabilizado sin streaming activo');

            return;
          }

          if (stableCount >= 6 && currentContent.length > 30) {
            finish(currentContent, 'Contenido estabilizado por timeout');

            return;
          }
        } else {
          stableCount = 0;
        }

        lastContent = currentContent;
      };

      // Polling ligero y no bloqueante cada 600ms
      const intervalId = setInterval(checkState, 600);
      setTimeout(checkState, 400);
    });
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
