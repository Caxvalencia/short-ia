/**
 * Google Labs Flow Bridge Implementation
 */

import { bridgeFetch } from '../../shared/bridge-fetch';
import { logger } from '../../shared/logger';
import { PortDiscovery } from '../../shared/port-discovery';
import { BridgePlatform, BridgeTask } from '../../types/bridge.types';
import { sleep } from '../dom/dom-utils';
import { createBridgeOverlay, updateBridgeOverlay } from '../dom/overlay';
import { findSlateEditor, writeToSlateEditor } from '../dom/slate-helper';
import { BaseBridge } from './base.bridge';

const MAX_GENERATION_WAIT_MS = 300_000; // 5 minutos max por generación

interface MediaResult {
  el: HTMLElement | null;
  type: 'image' | 'video';
  src: string;
}

export class FlowBridge extends BaseBridge {
  name = 'Google Flow Bridge';
  private isProcessing = false;

  matches(url: string): boolean {
    return url.includes('labs.google/fx');
  }

  async init(): Promise<void> {
    logger.log('Inicializando Flow Bridge en:', window.location.href);
    createBridgeOverlay('Short-IA Flow Bridge');
    await PortDiscovery.discoverActivePort();

    setInterval(() => this.pollForTasks(), 3000);
    setTimeout(() => this.pollForTasks(), 1500);

    logger.log(
      `Polling activo en puerto ${PortDiscovery.currentPort}. Esperando tareas de Short-IA...`,
    );
  }

  private async pollForTasks(): Promise<void> {
    if (this.isProcessing) return;

    try {
      const port = await PortDiscovery.discoverActivePort();
      const resp = await bridgeFetch(`http://localhost:${port}/api/flow-bridge/pending`);

      if (!resp.ok) {
        updateBridgeOverlay(`Reconectando... (puerto ${port})`, '#f59e0b');

        return;
      }

      const data = await resp.json();

      if (data && data.task) {
        const taskPlatform = data.task.platform || BridgePlatform.GOOGLE_FLOW;
        const taskType = data.task.type || 'media';

        if (
          taskPlatform === BridgePlatform.GOOGLE_FLOW ||
          (taskType !== 'text' &&
            taskPlatform !== BridgePlatform.GEMINI_WEB &&
            taskPlatform !== BridgePlatform.CHATGPT_WEB)
        ) {
          logger.log('Tarea asignada a Flow:', data.task.id);

          await this.acknowledgeTask(data.task.id);
          await this.processTask(data.task);
        }
      } else {
        updateBridgeOverlay('Conectado — Esperando tareas...', '#22c55e');
      }
    } catch {
      updateBridgeOverlay(`Buscando servidor... (puerto ${PortDiscovery.currentPort})`, '#ef4444');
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
    updateBridgeOverlay(`⚙️ Procesando escena ${task.sceneId || '1'}...`, '#f59e0b');
    logger.log('Iniciando tarea:', task.id, '— Escena:', task.sceneId);

    try {
      // 0. Asegurarse de estar en modo Image con el aspect ratio correcto
      updateBridgeOverlay('Configurando modo imagen...', '#3b82f6');

      await this.ensureImageMode((task.options?.aspectRatio as string) || '9:16');

      // 1. Encontrar el editor Slate.js
      const editor = findSlateEditor();

      if (!editor) {
        throw new Error(
          'No se encontró el editor de Google Flow. Asegúrate de estar en labs.google/fx/tools/flow',
        );
      }

      // 2. Snapshot de medios antes de generar
      const mediaBefore = new Set<Element>([
        ...document.querySelectorAll('img[src]'),
        ...document.querySelectorAll('video[src]'),
      ]);

      // 3. Escribir el prompt
      updateBridgeOverlay('Escribiendo prompt...', '#3b82f6');
      await writeToSlateEditor(editor, task.prompt);
      await sleep(400);

      // 4. Buscar botón de envío y accionar
      const submitBtn =
        this.findSubmitButton() || document.querySelector<HTMLElement>('button.sc-26b30722-5');
      updateBridgeOverlay('Enviando a Google Flow...', '#f59e0b');

      if (submitBtn) {
        submitBtn.focus();
        await sleep(100);

        const fk = Object.keys(submitBtn).find((k) => k.startsWith('__reactFiber$'));

        if (fk && (submitBtn as any)[fk]) {
          const nativeClickEvt = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
          });

          let curr = (submitBtn as any)[fk];
          let invoked = false;

          while (curr) {
            const props = curr.memoizedProps || {};

            if (typeof props.onClick === 'function') {
              try {
                props.onClick({
                  nativeEvent: nativeClickEvt,
                  currentTarget: submitBtn,
                  target: submitBtn,
                  preventDefault: () => {},
                  stopPropagation: () => {},
                  type: 'click',
                });
                invoked = true;
              } catch {}
            }

            if (typeof props.onSubmit === 'function') {
              try {
                props.onSubmit({
                  nativeEvent: new Event('submit', { bubbles: true }),
                  preventDefault: () => {},
                  stopPropagation: () => {},
                });
                invoked = true;
              } catch {}
            }
            curr = curr.return;
          }

          if (!invoked) {
            submitBtn.click();
          }
        } else {
          submitBtn.click();
        }
      }

      // 5. Esperar nuevo medio generado
      updateBridgeOverlay('⏳ Esperando respuesta de Google Flow...', '#f59e0b');
      const newMedia = await this.waitForNewMedia(mediaBefore);
      await sleep(1500);

      // 6. Descargar y convertir a base64
      updateBridgeOverlay(`📦 Descargando ${newMedia.type}...`, '#3b82f6');
      const { base64, mimeType, mediaType } = await this.mediaToBase64(newMedia);

      if (!base64 || base64.length < 500) {
        throw new Error('El archivo descargado está vacío o es inválido');
      }

      // 7. Enviar al backend
      updateBridgeOverlay(`📤 Enviando ${mediaType} al backend...`, '#3b82f6');
      await this.sendResult(task.id, base64, mimeType, mediaType, true);

      updateBridgeOverlay(`✅ Escena ${task.sceneId} completada (${mediaType})`, '#22c55e');
      logger.log('Tarea completada con éxito:', task.id);
    } catch (error: any) {
      logger.error('Error en tarea:', task.id, error.message);
      updateBridgeOverlay(`❌ Error: ${error.message.substring(0, 50)}`, '#ef4444');

      await this.sendResult(task.id, '', 'image/png', 'image', false, error.message);
    } finally {
      this.isProcessing = false;

      setTimeout(() => {
        if (!this.isProcessing) updateBridgeOverlay('Conectado — Esperando tareas...', '#22c55e');
      }, 4000);
    }
  }

  private findSubmitButton(): HTMLElement | null {
    const allButtons = document.querySelectorAll('button');

    for (const btn of allButtons) {
      const icons = btn.querySelectorAll('i');

      for (const icon of icons) {
        if ((icon.textContent || '').trim() === 'arrow_forward') {
          return btn;
        }
      }
    }

    return null;
  }

  private async ensureImageMode(aspectRatio: string): Promise<void> {
    const menuBtns = document.querySelectorAll<HTMLElement>('button[aria-haspopup="menu"]');
    let modelBtn: HTMLElement | null = null;

    for (const btn of menuBtns) {
      const icons = btn.querySelectorAll('i');

      for (const icon of icons) {
        const txt = (icon.textContent || '').trim();

        if (txt.startsWith('crop_') || txt.startsWith('aspect_ratio')) {
          modelBtn = btn;

          break;
        }
      }

      if (modelBtn) break;
    }

    if (!modelBtn) return;

    const targetRatio = aspectRatio || '9:16';
    if (modelBtn.getAttribute('data-state') !== 'open') {
      modelBtn.click();

      await sleep(300);
    }

    const allBtns = document.querySelectorAll('button');
    for (const btn of allBtns) {
      if ((btn.textContent || '').trim() === targetRatio && btn.offsetParent !== null) {
        btn.click();
        await sleep(200);

        break;
      }
    }

    document.body.click();
    await sleep(200);
  }

  private async waitForNewMedia(mediaBefore: Set<Element>): Promise<MediaResult> {
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const observer = new MutationObserver(() => {
        const found = this.findNewGeneratedMedia(mediaBefore);

        if (found) {
          observer.disconnect();

          clearTimeout(timeoutId);
          clearInterval(interval);
          resolve(found);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src'],
      });

      const timeoutId = setTimeout(() => {
        observer.disconnect();
        clearInterval(interval);
        const found = this.findNewGeneratedMedia(mediaBefore);

        if (found) {
          resolve(found);
        } else {
          reject(
            new Error(
              `Timeout: Google Flow no generó contenido en ${MAX_GENERATION_WAIT_MS / 1000}s`,
            ),
          );
        }
      }, MAX_GENERATION_WAIT_MS);

      const interval = setInterval(() => {
        if (Date.now() - startTime > MAX_GENERATION_WAIT_MS) {
          clearInterval(interval);

          return;
        }

        const found = this.findNewGeneratedMedia(mediaBefore);

        if (found) {
          clearInterval(interval);
          clearTimeout(timeoutId);
          observer.disconnect();
          resolve(found);
        }
      }, 2000);
    });
  }

  private findNewGeneratedMedia(mediaBefore: Set<Element>): MediaResult | null {
    const videoTiles = document.querySelectorAll<HTMLVideoElement>(
      '[data-tile-id] video[src], div[data-testid="virtuoso-item-list"] video[src], video[src*="media.getMediaUrlRedirect"]',
    );

    for (const video of videoTiles) {
      if (!mediaBefore.has(video)) {
        const src = video.getAttribute('src') || video.currentSrc || '';

        if (src) return { el: video, type: 'video', src };
      }
    }

    const imgTiles = document.querySelectorAll<HTMLImageElement>(
      '[data-tile-id] img[src], div[data-testid="virtuoso-item-list"] img[src]',
    );

    for (const img of imgTiles) {
      if (mediaBefore.has(img)) continue;

      const src = img.getAttribute('src') || '';

      if (
        !src ||
        src.includes('favicon') ||
        src.includes('avatar') ||
        src.startsWith('data:image/svg')
      ) {
        continue;
      }

      return {
        el: img,
        type: 'image',
        src,
      };
    }

    return null;
  }

  private async mediaToBase64(
    mediaResult: MediaResult,
  ): Promise<{ base64: string; mimeType: string; mediaType: string }> {
    const { el, type } = mediaResult;

    let src = el
      ? el.getAttribute('src') || (el as any).currentSrc || mediaResult.src
      : mediaResult.src;

    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    const isVideoTag = el && el.tagName.toLowerCase() === 'video';
    const isImageTag = el && el.tagName.toLowerCase() === 'img';

    if ((type === 'video' || isVideoTag) && !isImageTag) {
      const resp = await fetch(src, { credentials: 'same-origin' });
      const blob = await resp.blob();
      const base64Res = await this.blobToBase64(blob);

      return {
        base64: base64Res.base64,
        mimeType: blob.type || 'video/mp4',
        mediaType: 'video',
      };
    }

    const imgRes = await this.imageElementToBase64(el as HTMLImageElement);

    return {
      base64: imgRes.base64,
      mimeType: imgRes.mimeType,
      mediaType: 'image',
    };
  }

  private async imageElementToBase64(
    imgEl: HTMLImageElement,
  ): Promise<{ base64: string; mimeType: string }> {
    let src = imgEl.getAttribute('src') || '';

    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    if (src.startsWith('blob:') || src.startsWith('http')) {
      const resp = await fetch(src, { credentials: 'same-origin' });
      const blob = await resp.blob();

      return await this.blobToBase64(blob);
    }

    if (src.startsWith('data:image/')) {
      return {
        base64: src.split(',')[1],
        mimeType: src.split(';')[0].split(':')[1],
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth || 512;
    canvas.height = imgEl.naturalHeight || 512;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(imgEl, 0, 0);

    return {
      base64: canvas.toDataURL('image/png').split(',')[1],
      mimeType: 'image/png',
    };
  }

  private blobToBase64(blob: Blob): Promise<{ base64: string; mimeType: string }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onloadend = () => {
        const dataUrl = reader.result as string;

        resolve({
          base64: dataUrl.split(',')[1],
          mimeType: dataUrl.split(';')[0].split(':')[1] || 'image/png',
        });
      };

      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private async sendResult(
    taskId: string,
    imageBase64: string,
    mimeType: string,
    mediaType: string,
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
            imageBase64,
            mimeType,
            mediaType,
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
