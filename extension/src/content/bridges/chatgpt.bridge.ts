/**
 * ChatGPT Web Bridge Implementation
 * Automatiza la interfaz web de ChatGPT (chatgpt.com / chat.openai.com) para generar guiones y textos.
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

export class ChatGPTBridge extends BaseBridge {
  name = 'ChatGPT Web Bridge';
  private isProcessing = false;

  matches(url: string): boolean {
    return url.includes('chatgpt.com') || url.includes('chat.openai.com');
  }

  async init(): Promise<void> {
    logger.log('Inicializando ChatGPT Bridge en:', window.location.href);
    createBridgeOverlay('Short-IA ChatGPT Bridge');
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
        `http://localhost:${port}/api/flow-bridge/pending?platform=chatgpt`,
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

        const isChatGptPlatform = taskPlatform === BridgePlatform.CHATGPT_WEB;
        const isGeminiPlatform = taskPlatform === BridgePlatform.GEMINI_WEB;

        if (isChatGptPlatform || (taskType === 'text' && !isGeminiPlatform)) {
          logger.log('Tarea asignada a ChatGPT Web:', data.task.id);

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
    updateBridgeOverlay(tExt('chatgpt.generating'), '#f59e0b');
    logger.log('Iniciando tarea en ChatGPT:', task.id);

    try {
      // 1. Encontrar el editor de entrada
      const editor = this.findEditor();

      if (!editor) {
        throw new Error(
          'No se encontró la caja de texto de ChatGPT. Asegúrate de estar en chatgpt.com',
        );
      }

      // 2. Contar respuestas previas antes de enviar
      const initialResponsesCount = this.getAssistantResponses().length;

      // 3. Escribir el prompt en el editor
      updateBridgeOverlay(tExt('chatgpt.generating'), '#3b82f6');
      await this.writeToEditor(editor, task.prompt);
      await sleep(300);

      // 4. Disparar el botón de envío
      const sent = await this.clickSendButton(editor);

      if (!sent) {
        throw new Error('No se pudo enviar el prompt a ChatGPT.');
      }

      // 5. Esperar a que la generación termine
      updateBridgeOverlay(tExt('chatgpt.generating'), '#3b82f6');
      const responseText = await this.waitForGenerationComplete(initialResponsesCount);

      if (!responseText) {
        throw new Error('No se pudo extraer la respuesta generada de ChatGPT.');
      }

      updateBridgeOverlay(tExt('chatgpt.extracting'), '#10b981');
      await this.sendResult(task.id, responseText, true);

      updateBridgeOverlay(tExt('chatgpt.completed'), '#22c55e');
      await sleep(2500);
      updateBridgeOverlay(tExt('overlay.connectedWaiting'), '#22c55e');
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      logger.error('Error en ChatGPTBridge:', errorMsg);
      updateBridgeOverlay(tExt('chatgpt.error', { error: errorMsg.substring(0, 30) }), '#ef4444');

      await this.sendResult(task.id, '', false, errorMsg);
    } finally {
      this.isProcessing = false;
    }
  }

  private findEditor(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>('#prompt-textarea') ||
      document.querySelector<HTMLElement>('div[contenteditable="true"]') ||
      document.querySelector<HTMLElement>('textarea[data-id="root"]') ||
      document.querySelector<HTMLElement>('textarea')
    );
  }

  private async writeToEditor(editor: HTMLElement, text: string): Promise<void> {
    editor.focus();
    await sleep(100);

    if (editor.isContentEditable) {
      editor.replaceChildren();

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

      try {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(editor);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {}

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

  private findSendButton(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>('button[data-composer-submit]') ||
      document.querySelector<HTMLElement>('button.wm-composer-submitButton') ||
      document.querySelector<HTMLElement>('button[data-testid="send-button"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Enviar"]') ||
      document.querySelector<HTMLElement>('button[aria-label*="Send"]')
    );
  }

  private async clickSendButton(editor: HTMLElement): Promise<boolean> {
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
        logger.log('[ChatGPTBridge] ✓ Botón de envío presionado.');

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
    // 1. Turnos explícitos del asistente dentro de la lista de conversación
    const transcriptTurns = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-conversation-transcript] li[data-message-role="assistant"], [data-conversation-transcript] [data-message-role="assistant"], ol[class*="messageList"] li[data-message-role="assistant"]',
      ),
    );

    if (transcriptTurns.length > 0) {
      return transcriptTurns;
    }

    // 2. Elementos con rol de asistente
    const roleTurns = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-message-role="assistant"], [data-message-author-role="assistant"]',
      ),
    );

    if (roleTurns.length > 0) {
      return roleTurns;
    }

    // 3. Artículos de conversación
    const articles = Array.from(
      document.querySelectorAll<HTMLElement>('article[data-testid^="conversation-turn-"]'),
    ).filter((art) => !art.getAttribute('data-testid')?.includes('user'));

    if (articles.length > 0) {
      return articles;
    }

    // 4. Bloques de código pre code
    return Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-conversation-transcript] pre code, main pre code, [data-assistant-markdown]',
      ),
    );
  }

  private extractContentFromElement(el: HTMLElement): string {
    if (!el) {
      return '';
    }

    // 1. Bloque de código <pre><code> (JSON estructurado)
    const codeBlock = el.querySelector('pre code, code.language-json, code, pre');

    if (codeBlock) {
      const clone = codeBlock.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll(
          'button, svg, [data-code-copy-state], [aria-label*="Copiar"], [aria-label*="Copy"]',
        )
        .forEach((b) => b.remove());

      const codeText = (clone.textContent || '').trim();

      if (codeText.length > 10) {
        return codeText;
      }
    }

    // 2. Contenedor de markdown del asistente
    const markdownEl = el.querySelector<HTMLElement>(
      '[data-assistant-markdown], [class*="messageCopy"], .markdown',
    );

    if (markdownEl) {
      const clone = markdownEl.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll(
          'button, svg, [data-code-copy-state], [aria-label*="Copiar"], [aria-label*="Copy"]',
        )
        .forEach((b) => b.remove());

      const mdText = (clone.textContent || '').trim();

      if (mdText.length > 0) {
        return mdText;
      }
    }

    // 3. Fallback en el elemento raíz
    const clone = el.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll(
        'button, svg, [data-assistant-message-actions], [data-message-actions], [class*="srOnly"], [aria-hidden="true"]',
      )
      .forEach((b) => b.remove());

    return (clone.textContent || '').trim();
  }

  private isStreamingActive(): boolean {
    // 1. Botón submit/stop del compositor
    const composerBtn = document.querySelector<HTMLElement>(
      'button[data-composer-submit], button.wm-composer-submitButton, button[data-testid="stop-button"]',
    );

    if (composerBtn) {
      const ariaLabel = (composerBtn.getAttribute('aria-label') || '').toLowerCase();
      const stopLabel = (composerBtn.getAttribute('data-stop-label') || '').toLowerCase();

      if (
        ariaLabel.includes('detener') ||
        ariaLabel.includes('stop') ||
        (stopLabel && ariaLabel === stopLabel)
      ) {
        return true;
      }
    }

    // 2. Elementos con clase o atributo activo de streaming
    const streamingEl = document.querySelector(
      '.result-streaming, [data-is-streaming="true"], .streaming-animation',
    );

    if (streamingEl) {
      return true;
    }

    return false;
  }

  private hasTurnActionButtons(turnEl: HTMLElement): boolean {
    if (!turnEl) {
      return false;
    }

    return !!turnEl.querySelector(
      '[data-assistant-message-actions], [data-message-actions], [data-copy-message], [data-share-message], button[aria-label*="Copiar respuesta"], button[aria-label*="Copy"]',
    );
  }

  private async waitForGenerationComplete(initialCount: number): Promise<string | null> {
    const startTime = Date.now();
    logger.log('[ChatGPTBridge] Iniciando espera de respuesta. Conteo previo:', initialCount);

    return new Promise((resolve) => {
      let lastContent = '';
      let stableCount = 0;
      let isResolved = false;

      const finish = (content: string, reason: string) => {
        if (isResolved) return;

        isResolved = true;
        clearInterval(intervalId);
        logger.log(
          `[ChatGPTBridge] ✅ Finalizado con éxito (${reason}):`,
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

        // Tomar el turno más reciente (el que se está generando)
        const lastResponseEl = responses[responses.length - 1];
        const currentContent = this.extractContentFromElement(lastResponseEl);

        if (!currentContent || currentContent.length < 10) {
          return;
        }

        const streaming = this.isStreamingActive();

        // Feedback en tiempo real en el overlay
        updateBridgeOverlay(
          `${tExt('chatgpt.generating')} (${currentContent.length} chars)`,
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

        // 2. Detección por presencia de barra de acciones en ESTE turno específico y streaming inactivo
        const hasActionButtons = this.hasTurnActionButtons(lastResponseEl);

        if (hasActionButtons && !streaming && currentContent.length > 30) {
          finish(currentContent, 'Botones de acción montados y streaming inactivo');

          return;
        }

        // 3. Detección por estabilidad del contenido cuando streaming no está activo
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
