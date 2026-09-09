/**
 * Google Labs Flow Bridge Implementation
 */

import { bridgeFetch, downloadMediaViaBridge } from '../../shared/bridge-fetch';
import { setExtensionLanguage, tExt } from '../../shared/i18n';
import { logger } from '../../shared/logger';
import { PortDiscovery } from '../../shared/port-discovery';
import { BridgePlatform, BridgeTask } from '../../types/bridge.types';
import { sleep } from '../dom/dom-utils';
import { createBridgeOverlay, isListeningActive, updateBridgeOverlay } from '../dom/overlay';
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
  private isPolling = false;

  matches(url: string): boolean {
    return url.includes('flow.google.com') || url.includes('labs.google/fx');
  }

  async init(): Promise<void> {
    logger.log('Inicializando Flow Bridge en:', window.location.href);
    createBridgeOverlay('Short-IA Flow Bridge');
    await PortDiscovery.discoverActivePort();

    setInterval(() => this.pollForTasks(), 2000);
    setTimeout(() => this.pollForTasks(), 1500);

    logger.log(
      `Polling activo en puerto ${PortDiscovery.currentPort}. Esperando tareas de Short-IA...`,
    );
  }

  private async pollForTasks(): Promise<void> {
    if (this.isProcessing || this.isPolling || !isListeningActive()) {
      return;
    }

    this.isPolling = true;

    try {
      const port = await PortDiscovery.discoverActivePort();
      const resp = await bridgeFetch(
        `http://localhost:${port}/api/flow-bridge/pending?platform=flow`,
      );

      if (!resp.ok) {
        PortDiscovery.invalidate();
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
        updateBridgeOverlay(tExt('overlay.connectedWaiting'), '#22c55e');
      }
    } catch {
      PortDiscovery.invalidate();
      updateBridgeOverlay(
        tExt('overlay.searchingServer', { port: PortDiscovery.currentPort }),
        '#ef4444',
      );
    } finally {
      this.isPolling = false;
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
    updateBridgeOverlay(tExt('flow.generating'), '#f59e0b');
    logger.log('Iniciando tarea:', task.id, '— Escena:', task.sceneId);

    try {
      // 0. Si por alguna razón la vista de detalle estaba abierta previamente, cerrarla para volver al grid
      if (this.isDetailViewOpen()) {
        logger.log(
          '[FlowBridge] Vista de detalle detectada abierta previamente. Cerrándola para volver al grid...',
        );
        this.closeDetailView();

        await sleep(800);
      }

      // Asegurarse de estar en modo Image con el aspect ratio correcto
      updateBridgeOverlay(tExt('flow.generating'), '#3b82f6');

      await this.ensureImageMode((task.options?.aspectRatio as string) || '9:16');

      // 1. Encontrar el editor Slate.js
      const editor = findSlateEditor();

      if (!editor) {
        throw new Error(
          'No se encontró el editor de Google Flow. Asegúrate de estar en flow.google.com',
        );
      }

      // 2. Snapshot de medios, URLs y tiles antes de generar
      const initialTiles = Array.from(
        document.querySelectorAll<HTMLElement>(
          'flow-grid-tile-container, flow-tile-container, [data-tile-id]',
        ),
      );
      const initialTilesSet = new Set<HTMLElement>(initialTiles);
      const initialTileIds = new Set<string>(
        initialTiles.map((t) => t.getAttribute('data-tile-id') || t.id || '').filter(Boolean),
      );

      const firstTileBefore = initialTiles[0] || null;
      const firstTileSrcBefore = firstTileBefore
        ? this.extractMediaSrc(firstTileBefore.querySelector('video, img') || firstTileBefore)
        : '';
      const firstTileLabelBefore = firstTileBefore?.getAttribute('aria-label') || '';

      const elementsBefore = new Set<Element>([
        ...document.querySelectorAll('img'),
        ...document.querySelectorAll('video'),
      ]);

      const urlsBefore = new Set<string>();
      for (const el of elementsBefore) {
        const s = this.extractMediaSrc(el);

        if (s) {
          urlsBefore.add(s);
        }
      }

      if (typeof window !== 'undefined' && window.performance) {
        const perfEntries = window.performance.getEntriesByType('resource');

        for (const entry of perfEntries) {
          urlsBefore.add(entry.name);
        }
      }

      // 3. Escribir el prompt
      updateBridgeOverlay(tExt('flow.insertingPrompt'), '#3b82f6');
      await writeToSlateEditor(editor, task.prompt);
      await sleep(400);

      // 4. Buscar botón de envío y accionar
      const submitBtn =
        this.findSubmitButton() || document.querySelector<HTMLElement>('button.sc-26b30722-5');
      updateBridgeOverlay(tExt('flow.generating'), '#f59e0b');

      if (submitBtn) {
        submitBtn.focus();
        await sleep(150);

        // Click único nativo
        submitBtn.click();
        logger.log('✓ Botón de generación presionado.');
      } else {
        logger.warn('No se localizó el botón de generación de Flow.');
      }

      // Esperar 2 segundos para permitir a Flow procesar el inicio del render
      await sleep(2000);

      // 5. Esperar nuevo medio generado
      updateBridgeOverlay(tExt('flow.waitingMedia'), '#f59e0b');
      const newMedia = await this.waitForNewMedia(
        urlsBefore,
        firstTileSrcBefore,
        firstTileLabelBefore,
        initialTilesSet,
        initialTileIds,
      );
      await sleep(1500);

      // 6. Descargar y convertir a base64
      updateBridgeOverlay(tExt('flow.downloading'), '#3b82f6');
      const { base64, mimeType, mediaType } = await this.mediaToBase64(newMedia);

      if (!base64 || base64.length < 500) {
        throw new Error('El archivo descargado está vacío o es inválido');
      }

      // 7. Enviar al backend
      updateBridgeOverlay(tExt('flow.downloading'), '#3b82f6');
      await this.sendResult(task.id, base64, mimeType, mediaType, true);

      // Si la UI quedó en vista de detalle, volver al grid principal
      if (this.isDetailViewOpen()) {
        this.closeDetailView();

        await sleep(500);
      }

      updateBridgeOverlay(tExt('flow.completed'), '#22c55e');
      logger.log('Tarea completada con éxito:', task.id);
    } catch (error: any) {
      logger.error('Error en tarea:', task.id, error.message);
      updateBridgeOverlay(tExt('flow.error', { error: error.message.substring(0, 40) }), '#ef4444');

      await this.sendResult(task.id, '', 'image/png', 'image', false, error.message);
    } finally {
      this.isProcessing = false;

      setTimeout(() => {
        if (!this.isProcessing) updateBridgeOverlay(tExt('overlay.connectedWaiting'), '#22c55e');
      }, 4000);
    }
  }

  private findSubmitButton(): HTMLElement | null {
    // 1. Botón específico del nuevo Google Flow (Angular / Material)
    const newFlowBtn = document.querySelector<HTMLElement>(
      'flow-generate-icon-button button, button.generate-icon-button, button[aria-label="Start generation"]',
    );

    if (newFlowBtn && newFlowBtn.offsetParent !== null) {
      return newFlowBtn;
    }

    // 2. Botón con mat-icon o i con texto 'arrow_forward'
    const allButtons = document.querySelectorAll('button');

    for (const btn of allButtons) {
      const icons = btn.querySelectorAll('i, mat-icon, [data-mat-icon-type]');

      for (const icon of icons) {
        if ((icon.textContent || '').trim() === 'arrow_forward') {
          return btn;
        }
      }
    }

    // 3. Botón de versión clásica Labs
    const classicBtn = document.querySelector<HTMLElement>('button.sc-26b30722-5');
    if (classicBtn) return classicBtn;

    return null;
  }

  private async ensureImageMode(aspectRatio: string): Promise<void> {
    try {
      // 1. Selector de settings en el nuevo Google Flow (Angular)
      const settingsTrigger = document.querySelector<HTMLElement>(
        'button.settings-trigger-button, button[aria-label="Settings trigger"]',
      );

      if (settingsTrigger && settingsTrigger.offsetParent !== null) {
        logger.log('Detectado settings-trigger-button en Flow');
        // El botón ya contiene configuración activa (ej. crop_9_16)

        return;
      }

      // 2. Selector clásico en Labs Flow
      const menuBtns = document.querySelectorAll<HTMLElement>('button[aria-haspopup="menu"]');
      let modelBtn: HTMLElement | null = null;

      for (const btn of menuBtns) {
        const icons = btn.querySelectorAll('i, mat-icon');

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
      let wasOpened = false;

      if (modelBtn.getAttribute('data-state') !== 'open') {
        modelBtn.click();
        wasOpened = true;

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

      // Si quedó abierto el menú, cerrarlo de forma segura
      if (wasOpened && modelBtn.getAttribute('data-state') === 'open') {
        modelBtn.click();
      } else {
        const backdrop = document.querySelector<HTMLElement>(
          '.cdk-overlay-backdrop, [data-state="open"]',
        );

        if (backdrop && backdrop !== modelBtn && !backdrop.closest('#shortia-bridge-host')) {
          backdrop.click();
        }
      }
      await sleep(200);
    } catch {
      // Continuar sin bloquear si la selección de aspect ratio falla
    }
  }

  private extractMediaSrc(el: Element): string {
    if (!el) {
      return '';
    }

    if (el.tagName.toLowerCase() === 'video') {
      const v = el as HTMLVideoElement;
      const src = v.currentSrc || v.src || v.getAttribute('src') || '';

      if (src) {
        return src;
      }

      const source = v.querySelector('source');
      if (source) {
        return source.src || source.getAttribute('src') || '';
      }
    }

    if (el.tagName.toLowerCase() === 'img') {
      const img = el as HTMLImageElement;

      return img.currentSrc || img.src || img.getAttribute('src') || '';
    }

    return '';
  }

  private findDetailDoneButton(): HTMLElement | null {
    const buttons = document.querySelectorAll('button');

    for (const btn of buttons) {
      const txt = (btn.textContent || '').trim().toLowerCase();

      if (txt === 'hecho' || txt === 'done') {
        return btn;
      }
    }

    return null;
  }

  private isDetailViewOpen(): boolean {
    const doneBtn = this.findDetailDoneButton();
    const hasTimeline = Boolean(
      document.querySelector('[class*="timeline"], [class*="track"], flow-timeline'),
    );

    return Boolean(doneBtn || hasTimeline);
  }

  private closeDetailView(): void {
    const doneBtn = this.findDetailDoneButton();
    if (doneBtn && doneBtn.offsetParent !== null) {
      logger.log('[FlowBridge] Cerrando vista de detalle haciendo clic en Hecho/Done');
      doneBtn.click();

      return;
    }

    const backBtn = document.querySelector<HTMLElement>(
      'button[aria-label="Back"], button[aria-label="Volver"], button[aria-label="Atrás"], button mat-icon[data-mat-icon-name="arrow_back"]',
    );
    if (backBtn && backBtn.offsetParent !== null) {
      logger.log('[FlowBridge] Cerrando vista de detalle haciendo clic en botón de retroceso');
      backBtn.click();
    }
  }

  private isAnyTileGenerating(): { isGenerating: boolean; percent?: string } {
    // 1. Revisar los primeros tiles del grid de Flow
    const gridTiles = Array.from(
      document.querySelectorAll<HTMLElement>('flow-grid-tile-container'),
    );

    for (let i = 0; i < Math.min(6, gridTiles.length); i++) {
      const tile = gridTiles[i];
      const text = tile.textContent || '';

      // Si el tile reporta fallo, ignorar para este cálculo
      if (text.includes('Failed') || text.includes('failed to generate')) {
        continue;
      }

      // Detectar porcentaje visible de generación (ej. "3%", "10%", "99%")
      // Nota: NO usar \b porque si el icono es "play_circle10%", \b no hace match
      const match = text.match(/(\d{1,2}|100)\s*%/);

      if (match) {
        return { isGenerating: true, percent: `${match[1]}%` };
      }

      // Detectar progress-bar activa con porcentaje en el estilo
      const progressBar = tile.querySelector('.progress-bar');

      if (progressBar) {
        const style = progressBar.getAttribute('style') || '';
        const styleMatch = style.match(/--progress-percent:\s*([1-9]\d*(\.\d+)?)/);

        if (styleMatch) {
          return { isGenerating: true, percent: `${Math.round(parseFloat(styleMatch[1]))}%` };
        }
      }

      // Detectar spinners de Material
      if (tile.querySelector('mat-progress-spinner, [role="progressbar"], .spinner, .loading')) {
        return { isGenerating: true };
      }
    }

    // 2. Comprobar en el contenedor de virtual scroll si hay porcentaje activo
    const viewport = document.querySelector(
      'cdk-virtual-scroll-viewport, .virtual-scroll-container, .tiles-container',
    );

    if (viewport) {
      const vText = viewport.textContent || '';
      const vMatch = vText.match(/(\d{1,2}|100)\s*%/);

      if (vMatch) {
        return { isGenerating: true, percent: `${vMatch[1]}%` };
      }
    }

    // 3. Comprobar si estamos en la vista de detalle / editor de video y hay porcentaje visible
    const detailPlayerOrOverlays = document.querySelectorAll(
      'flow-video-player, flow-media-player, [class*="player"], [class*="timeline"], [class*="overlay"], [class*="modal"]',
    );

    for (const el of Array.from(detailPlayerOrOverlays)) {
      const text = el.textContent || '';
      const match = text.match(/(\d{1,2}|100)\s*%/);

      if (match) {
        return { isGenerating: true, percent: `${match[1]}%` };
      }
    }

    return { isGenerating: false };
  }

  private isThumbnailUrl(url: string): boolean {
    if (!url) return false;

    return (
      url.includes('/asb/') ||
      url.includes('=mm,') ||
      url.includes('googleusercontent.com') ||
      url.startsWith('data:image/') ||
      url.endsWith('.jpg') ||
      url.endsWith('.jpeg') ||
      url.endsWith('.png') ||
      url.endsWith('.webp')
    );
  }

  private isRealVideoUrl(url: string): boolean {
    if (!url) return false;
    if (this.isThumbnailUrl(url)) return false;

    return (
      url.includes('flow-content.google/video') ||
      url.includes('/video/') ||
      url.includes('.mp4') ||
      url.includes('.webm') ||
      url.includes('googlevideo.com') ||
      url.includes('media.getMediaUrlRedirect')
    );
  }

  private triggerTileActivation(tile: HTMLElement): void {
    const target = (tile.querySelector('flow-video-tile') || tile) as HTMLElement;
    const rect = target.getBoundingClientRect();
    const eventInit: MouseEventInit = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    };

    target.dispatchEvent(new PointerEvent('pointerover', eventInit));
    target.dispatchEvent(new PointerEvent('pointerenter', eventInit));
    target.dispatchEvent(new MouseEvent('mouseover', eventInit));
    target.dispatchEvent(new MouseEvent('mouseenter', eventInit));
  }

  private async resolveRealVideoUrl(
    tile: HTMLElement,
    urlsBefore: Set<string>,
  ): Promise<string | null> {
    const video = tile.querySelector<HTMLVideoElement>('video');

    // 1. Revisar si el elemento video ya tiene la URL real directamente
    if (video) {
      const currentSrc = this.extractMediaSrc(video);
      if (this.isRealVideoUrl(currentSrc) && !urlsBefore.has(currentSrc)) {
        return currentSrc;
      }
    }

    // 2. Activar hover simulado en el tile para forzar a Flow / Angular a cargar el stream MP4
    // NUNCA hacer click aquí; el click abre la vista de detalle/editor en Google Flow
    for (let attempt = 1; attempt <= 12; attempt++) {
      this.triggerTileActivation(tile);

      await sleep(350);

      // A. Verificar si video.src o currentSrc se actualizó con la URL real de video
      if (video) {
        const candidateSrc = this.extractMediaSrc(video);
        if (this.isRealVideoUrl(candidateSrc) && !urlsBefore.has(candidateSrc)) {
          logger.log(
            '[FlowBridge] URL real de video obtenida tras activar tile:',
            candidateSrc.substring(0, 80),
          );

          return candidateSrc;
        }
      }

      // B. Verificar en Performance Timing (recursos cargados por la pestaña recientemente)
      if (typeof window !== 'undefined' && window.performance) {
        const entries = window.performance.getEntriesByType('resource');
        for (let i = entries.length - 1; i >= 0 && i >= entries.length - 40; i--) {
          const resName = entries[i].name;
          if (this.isRealVideoUrl(resName) && !urlsBefore.has(resName)) {
            logger.log(
              '[FlowBridge] URL real de video detectada en Resource Timing:',
              resName.substring(0, 80),
            );

            return resName;
          }
        }
      }
    }

    return null;
  }

  private async waitForNewMedia(
    urlsBefore: Set<string>,
    firstTileSrcBefore: string,
    firstTileLabelBefore: string,
    initialTilesSet: Set<HTMLElement>,
    initialTileIds: Set<string>,
  ): Promise<MediaResult> {
    const startTime = Date.now();
    let lastReportedStatus = '';
    let isChecking = false;

    logger.log(
      '[FlowBridge] Esperando generación de medio en grid de Flow. URLs previas:',
      urlsBefore.size,
      firstTileLabelBefore ? `— Primer tile previo: "${firstTileLabelBefore}"` : '',
    );

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(async () => {
        clearInterval(interval);

        const candidate = await this.findNewGeneratedMedia(
          urlsBefore,
          firstTileSrcBefore,
          initialTilesSet,
          initialTileIds,
        );

        if (candidate) {
          resolve(candidate);
        } else {
          reject(
            new Error(
              `Timeout: Google Flow no completó la generación en ${MAX_GENERATION_WAIT_MS / 1000}s`,
            ),
          );
        }
      }, MAX_GENERATION_WAIT_MS);

      const checkCompletion = async () => {
        if (isChecking) return;
        isChecking = true;

        try {
          // 1. Revisar si alguna tarjeta sigue en progreso
          const activeStatus = this.isAnyTileGenerating();

          if (activeStatus.isGenerating) {
            const progressMsg = activeStatus.percent
              ? `${tExt('flow.generating')} (${activeStatus.percent})`
              : tExt('flow.generating');

            if (progressMsg !== lastReportedStatus) {
              lastReportedStatus = progressMsg;
              updateBridgeOverlay(progressMsg, '#f59e0b');
            }

            return; // Aún está generando, continuar escuchando
          }

          // 2. Buscar el medio nuevo completado
          const candidate = await this.findNewGeneratedMedia(
            urlsBefore,
            firstTileSrcBefore,
            initialTilesSet,
            initialTileIds,
          );

          if (candidate) {
            const elapsed = Date.now() - startTime;
            // Esperar al menos 2.5s desde el inicio para estabilidad
            if (elapsed > 2500) {
              clearInterval(interval);
              clearTimeout(timeoutId);
              logger.log(
                `[FlowBridge] Medio (${candidate.type}) detectado y completado con éxito:`,
                candidate.src.substring(0, 80),
              );
              resolve(candidate);
            }
          }
        } catch (err: any) {
          logger.warn('[FlowBridge] Error comprobando nuevo medio:', err.message);
        } finally {
          isChecking = false;
        }
      };

      const interval = setInterval(checkCompletion, 1200);
      setTimeout(checkCompletion, 1500);
    });
  }

  private async findNewGeneratedMedia(
    urlsBefore: Set<string>,
    firstTileSrcBefore: string,
    initialTilesSet: Set<HTMLElement>,
    initialTileIds: Set<string>,
  ): Promise<MediaResult | null> {
    // 1. Si por alguna razón la vista de detalle está activa y el video terminó de generar
    if (this.isDetailViewOpen()) {
      const detailVideo = document.querySelector<HTMLVideoElement>('video');

      if (detailVideo) {
        const src = this.extractMediaSrc(detailVideo);

        if (this.isRealVideoUrl(src) && !urlsBefore.has(src)) {
          logger.log(
            '[FlowBridge] Video nuevo detectado en vista de detalle:',
            src.substring(0, 80),
          );

          return {
            el: detailVideo,
            type: 'video',
            src,
          };
        }
      }
    }

    // 2. Examinar los primeros flow-grid-tile-container del grid
    const gridTiles = Array.from(
      document.querySelectorAll<HTMLElement>('flow-grid-tile-container'),
    );

    for (let i = 0; i < Math.min(6, gridTiles.length); i++) {
      const tile = gridTiles[i];

      // OMITIR si este tile ya existía antes de enviar la generación
      if (initialTilesSet.has(tile)) {
        continue;
      }

      const tileId = tile.getAttribute('data-tile-id') || tile.id || '';
      if (tileId && initialTileIds.has(tileId)) {
        continue;
      }

      const text = tile.textContent || '';

      // Ignorar tiles con estado de error "Failed"
      if (text.includes('Failed') || text.includes('failed to generate')) {
        continue;
      }

      // Ignorar tiles que todavía muestren porcentaje
      if (text.match(/(\d{1,2}|100)\s*%/)) {
        continue;
      }

      // Ignorar tiles con barra de progreso activa
      const progressBar = tile.querySelector('.progress-bar');

      if (progressBar) {
        const style = progressBar.getAttribute('style') || '';

        if (style.match(/--progress-percent:\s*([1-9]\d*(\.\d+)?)/)) {
          continue;
        }
      }

      const videoEl = tile.querySelector<HTMLVideoElement>('video');
      const isVideoTile = Boolean(
        videoEl ||
        tile.querySelector('flow-video-tile') ||
        tile.querySelector('mat-icon.fill')?.textContent?.includes('play_circle') ||
        tile.querySelector('[data-mat-icon-type]')?.textContent?.includes('play_circle') ||
        tile.getAttribute('aria-label')?.toLowerCase().includes('video'),
      );

      // A. Si el tile es de video, resolver su URL de video real MP4
      if (isVideoTile) {
        const realVideoUrl = await this.resolveRealVideoUrl(tile, urlsBefore);

        if (realVideoUrl) {
          return {
            el: videoEl || tile,
            type: 'video',
            src: realVideoUrl,
          };
        }

        // Si todavía no se resuelve la URL del stream de video real, no retornar miniatura estática
        continue;
      }

      // B. Si el tile es exclusivamente de imagen
      const img = tile.querySelector<HTMLImageElement>('img');
      if (img) {
        const src = this.extractMediaSrc(img);
        if (
          src &&
          !urlsBefore.has(src) &&
          src !== firstTileSrcBefore &&
          !src.includes('avatar') &&
          !src.includes('favicon') &&
          !src.startsWith('data:image/svg')
        ) {
          return { el: img, type: 'image', src };
        }
      }
    }

    return null;
  }

  private async mediaToBase64(
    mediaResult: MediaResult,
  ): Promise<{ base64: string; mimeType: string; mediaType: string }> {
    const { el, type } = mediaResult;

    let src = mediaResult.src || (el ? this.extractMediaSrc(el) : '');

    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    const isVideoTag = el && el.tagName.toLowerCase() === 'video';
    const isVideo = type === 'video' || isVideoTag || this.isRealVideoUrl(src);

    if (isVideo) {
      logger.log('[FlowBridge] Descargando video generado desde:', src.substring(0, 80));

      // 1. Intentar descarga vía Bridge Service Worker (sin CORS, sigue redirects 302 a googlevideo)
      try {
        const bgRes = await downloadMediaViaBridge(src);

        if (bgRes && bgRes.success && bgRes.base64 && bgRes.base64.length > 500) {
          logger.log('[FlowBridge] Video descargado exitosamente vía background worker.');

          return {
            base64: bgRes.base64,
            mimeType: bgRes.mimeType || 'video/mp4',
            mediaType: 'video',
          };
        }
      } catch (bgErr: any) {
        logger.warn(
          '[FlowBridge] Descarga vía background falló, intentando fetch local:',
          bgErr.message,
        );
      }

      // 2. Fallback a fetch directo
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
