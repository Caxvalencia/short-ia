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

      // 1. Encontrar el editor Slate.js / ProseMirror (esperar hasta 6s si Flow aún está renderizando)
      let editor = findSlateEditor();

      if (!editor) {
        for (let i = 0; i < 15; i++) {
          await sleep(400);

          editor = findSlateEditor();

          if (editor) break;
        }
      }

      if (!editor) {
        throw new Error(
          'No se encontró el editor de Google Flow. Asegúrate de estar en flow.google.com con un proyecto abierto',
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

      // 4. Buscar botón de envío y accionar (esperar a que Angular valide y habilite el botón)
      updateBridgeOverlay(tExt('flow.generating'), '#f59e0b');
      let submitBtn: HTMLElement | null = null;

      for (let i = 0; i < 15; i++) {
        submitBtn =
          this.findSubmitButton() || document.querySelector<HTMLElement>('button.sc-26b30722-5');

        if (
          submitBtn &&
          !(submitBtn as HTMLButtonElement).disabled &&
          submitBtn.getAttribute('aria-disabled') !== 'true'
        ) {
          break;
        }

        await sleep(200);
      }

      if (submitBtn) {
        submitBtn.focus();
        await sleep(150);

        // Click único nativo
        submitBtn.click();
        logger.log('✓ Botón de generación presionado.');
      } else {
        logger.warn('No se localizó el botón de generación de Flow habilitado.');
      }

      // Esperar 2 segundos para permitir a Flow procesar el inicio del render
      await sleep(2000);

      // 5. Esperar nuevo medio generado enfocado exclusivamente en la tarjeta objetivo
      updateBridgeOverlay(tExt('flow.waitingMedia'), '#f59e0b');
      const newMedia = await this.waitForTargetTileMedia(
        urlsBefore,
        firstTileSrcBefore,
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

  private isElementVisible(el: HTMLElement): boolean {
    return !!(
      el.offsetWidth ||
      el.offsetHeight ||
      (el.getClientRects && el.getClientRects().length > 0)
    );
  }

  private findSubmitButton(): HTMLElement | null {
    // 1. Botón específico del nuevo Google Flow (Angular / Material) - Soporte español e inglés
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'flow-generate-icon-button button, button.generate-icon-button, button[aria-label*="generation" i], button[aria-label*="generaci" i], flow-prompt-box button[type="submit"]',
      ),
    );

    for (const btn of candidates) {
      if (this.isElementVisible(btn)) {
        return btn;
      }
    }

    // 2. Botón con mat-icon o i con texto 'arrow_forward'
    const allButtons = document.querySelectorAll('button');

    for (const btn of allButtons) {
      if (!this.isElementVisible(btn)) continue;

      const icons = btn.querySelectorAll('i, mat-icon, [data-mat-icon-type]');

      for (const icon of icons) {
        if ((icon.textContent || '').trim() === 'arrow_forward') {
          return btn;
        }
      }
    }

    // 3. Botón de versión clásica Labs
    const classicBtn = document.querySelector<HTMLElement>('button.sc-26b30722-5');
    if (classicBtn && this.isElementVisible(classicBtn)) return classicBtn;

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

  private isAvatarOrAccountAsset(url: string): boolean {
    if (!url) return false;

    const lower = url.toLowerCase();

    return (
      lower.includes('googleusercontent.com/a/') ||
      lower.includes('googleusercontent.com/ogw/') ||
      lower.includes('lh3.googleusercontent.com') ||
      lower.includes('lh4.googleusercontent.com') ||
      lower.includes('lh5.googleusercontent.com') ||
      lower.includes('lh6.googleusercontent.com') ||
      lower.includes('/avatar') ||
      lower.includes('profile_photo') ||
      lower.includes('profile-photo') ||
      lower.includes('=s96') ||
      lower.includes('=s64') ||
      lower.includes('=s32') ||
      lower.includes('=s128') ||
      lower.includes('=s192') ||
      lower.includes('=s256') ||
      lower.includes('account.google') ||
      lower.includes('accounts.google') ||
      lower.includes('myaccount')
    );
  }

  private findTargetGeneratingTile(
    initialTilesSet: Set<HTMLElement>,
    initialTileIds: Set<string>,
  ): HTMLElement | null {
    const gridTiles = Array.from(
      document.querySelectorAll<HTMLElement>(
        'flow-grid-tile-container, flow-tile-container, [data-tile-id]',
      ),
    );

    // 1. Prioridad: Buscar una tarjeta que muestre explícitamente indicadores de render activo
    for (const tile of gridTiles.slice(0, 4)) {
      if (this.isTileGenerating(tile).isGenerating) {
        return tile;
      }
    }

    // 2. Buscar una tarjeta nueva en las primeras posiciones que no existía antes
    for (const tile of gridTiles.slice(0, 3)) {
      const tileId = tile.getAttribute('data-tile-id') || tile.id || '';
      const isNewInstance = !initialTilesSet.has(tile);
      const isNewId = Boolean(tileId && !initialTileIds.has(tileId));

      if (isNewInstance || isNewId) {
        return tile;
      }
    }

    // 3. Fallback: la primera tarjeta del grid si no estaba antes
    if (gridTiles[0] && !initialTilesSet.has(gridTiles[0])) {
      return gridTiles[0];
    }

    return gridTiles[0] || null;
  }

  private isTileGenerating(tile: HTMLElement): { isGenerating: boolean; percent?: string } {
    if (!tile) return { isGenerating: false };

    // A. Detectar spinners de Material o clases de carga (indicador explícito de render en curso)
    if (tile.querySelector('mat-progress-spinner, [role="progressbar"], .spinner, .loading')) {
      return { isGenerating: true };
    }

    // B. Detectar progress-bar activa con porcentaje de renderizado (< 100%)
    const progressBar = tile.querySelector('.progress-bar, flow-progress-bar');

    if (progressBar) {
      const style = progressBar.getAttribute('style') || '';
      const styleMatch = style.match(/--progress-percent:\s*([1-9]\d*(\.\d+)?)/);

      if (styleMatch) {
        const pct = Math.round(parseFloat(styleMatch[1]));

        if (pct > 0 && pct < 100) {
          return { isGenerating: true, percent: `${pct}%` };
        }
      }
    }

    // C. Detectar porcentaje visible de generación: SOLO valores de 1 a 99% (1 o 2 dígitos)
    const visibleText = (tile.innerText || '').trim();
    const text = tile.textContent || '';
    const statusEl = tile.querySelector(
      'flow-grid-tile-status, .tile-status, .progress, .percent, [class*="status"], [class*="progress"]',
    );
    const searchTarget = `${statusEl ? statusEl.textContent || '' : ''} ${visibleText} ${text}`;
    const match = searchTarget.match(/\b([1-9]\d?)\s*%/);

    if (match) {
      const pct = parseInt(match[1], 10);

      if (pct > 0 && pct < 100) {
        return { isGenerating: true, percent: `${pct}%` };
      }
    }

    // D. Texto explícito de generación
    const lower = visibleText.toLowerCase();
    if (
      lower.includes('generating') ||
      lower.includes('generando') ||
      lower.includes('rendering') ||
      lower.includes('creating') ||
      lower.includes('procesando')
    ) {
      return { isGenerating: true };
    }

    return { isGenerating: false };
  }

  private isThumbnailUrl(url: string): boolean {
    if (!url) return false;
    if (this.isAvatarOrAccountAsset(url)) return true;

    return (
      url.includes('/asb/') ||
      url.includes('=mm,') ||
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
    if (this.isAvatarOrAccountAsset(url)) return false;

    const lower = url.toLowerCase();
    const isGoogleusercontentVideo =
      lower.includes('googleusercontent.com') &&
      (lower.includes('/video') || lower.includes('.mp4') || lower.includes('video-downloads'));

    return (
      lower.includes('flow-content.google/video') ||
      lower.includes('/video/') ||
      lower.includes('.mp4') ||
      lower.includes('.webm') ||
      lower.includes('googlevideo.com') ||
      isGoogleusercontentVideo ||
      lower.includes('media.getmediaurlredirect') ||
      lower.startsWith('blob:')
    );
  }

  private triggerTileActivation(tile: HTMLElement): void {
    const rect = tile.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const targets = [
      tile,
      tile.querySelector('flow-video-tile'),
      tile.querySelector('flow-grid-tile'),
      tile.querySelector('.tile-container'),
      tile.querySelector('video'),
      tile.querySelector('img'),
      tile.firstElementChild,
      document.elementFromPoint(x, y),
    ].filter((el): el is HTMLElement => Boolean(el && el instanceof HTMLElement));

    for (const target of targets) {
      const eventInit: PointerEventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: x,
        clientY: y,
        screenX: x,
        screenY: y,
      };

      try {
        target.dispatchEvent(new PointerEvent('pointerover', eventInit));
        target.dispatchEvent(new PointerEvent('pointerenter', eventInit));
        target.dispatchEvent(new MouseEvent('mouseover', eventInit));
        target.dispatchEvent(new MouseEvent('mouseenter', eventInit));
        target.dispatchEvent(new PointerEvent('pointermove', eventInit));
        target.dispatchEvent(new MouseEvent('mousemove', eventInit));
        target.focus?.();
      } catch {}
    }
  }

  private findVideoUrlInAngularContext(
    element: HTMLElement,
    urlsBefore: Set<string>,
  ): string | null {
    const visited = new Set<any>();

    const search = (obj: any, depth: number): string | null => {
      if (!obj || depth > 7 || visited.has(obj)) {
        return null;
      }
      visited.add(obj);

      if (typeof obj === 'string') {
        if (
          this.isRealVideoUrl(obj) &&
          !this.isAvatarOrAccountAsset(obj) &&
          !urlsBefore.has(obj) &&
          !obj.includes('.jpg') &&
          !obj.includes('.png') &&
          !obj.includes('.webp')
        ) {
          return obj;
        }

        return null;
      }

      if (typeof obj !== 'object' && typeof obj !== 'function') {
        return null;
      }

      if (Array.isArray(obj)) {
        for (const item of obj) {
          const found = search(item, depth + 1);

          if (found) {
            return found;
          }
        }

        return null;
      }

      try {
        const keys = Object.keys(obj);

        for (const key of keys) {
          if (
            key === 'window' ||
            key === 'document' ||
            key === 'parent' ||
            key === 'ownerDocument' ||
            key === '__ngContext__'
          ) {
            continue;
          }

          const found = search(obj[key], depth + 1);

          if (found) {
            return found;
          }
        }
      } catch {}

      return null;
    };

    // Revisar el elemento, sus hijos y subelementos
    const candidates = [element, ...Array.from(element.querySelectorAll<HTMLElement>('*'))];

    for (const el of candidates.slice(0, 20)) {
      const ctx = (el as any).__ngContext__;

      if (ctx) {
        const found = search(ctx, 0);

        if (found) {
          logger.log(
            '[FlowBridge] URL real de video encontrada en Angular Context:',
            found.substring(0, 80),
          );

          return found;
        }
      }
    }

    return null;
  }

  private findNewVideoUrlInPerformance(urlsBefore: Set<string>): string | null {
    if (typeof window === 'undefined' || !window.performance) return null;

    try {
      const entries = window.performance.getEntriesByType('resource');

      for (let i = entries.length - 1; i >= 0; i--) {
        const name = entries[i].name;

        if (
          this.isRealVideoUrl(name) &&
          !urlsBefore.has(name) &&
          !this.isAvatarOrAccountAsset(name)
        ) {
          logger.log(
            '[FlowBridge] URL real de video detectada vía Performance Resource Timing:',
            name.substring(0, 80),
          );

          return name;
        }
      }
    } catch {}

    return null;
  }

  private async resolveRealVideoUrl(
    tile: HTMLElement,
    urlsBefore: Set<string>,
  ): Promise<string | null> {
    // 0. Intentar resolver de inmediato desde el contexto interno de Angular Ivy
    const angularUrl = this.findVideoUrlInAngularContext(tile, urlsBefore);

    if (angularUrl) {
      return angularUrl;
    }

    let video = tile.querySelector<HTMLVideoElement>('video');

    // 1. Revisar si el elemento video ya tiene la URL real directamente
    if (video) {
      const currentSrc = this.extractMediaSrc(video);

      if (this.isRealVideoUrl(currentSrc) && !urlsBefore.has(currentSrc)) {
        return currentSrc;
      }
    }

    // 2. Revisar si la red del navegador ya cargó el recurso de video (inmune a pestaña sin foco)
    const perfUrl = this.findNewVideoUrlInPerformance(urlsBefore);
    if (perfUrl) {
      return perfUrl;
    }

    // 3. Intentar reproducir el video haciendo clic suave en el botón/icono de play
    const playTarget = tile.querySelector<HTMLElement>(
      'button[aria-label*="play" i], button[aria-label*="reproduc" i], button [data-mat-icon-name*="play"], [data-mat-icon-name*="play"], button mat-icon, .play-button, button',
    );

    if (playTarget) {
      try {
        playTarget.click();
      } catch {}
    }

    // 4. Activar hover simulado en el tile para forzar a Flow / Angular a cargar el stream MP4
    for (let attempt = 1; attempt <= 10; attempt++) {
      this.triggerTileActivation(tile);

      await sleep(300);

      // A. Verificar si el contexto de Angular se actualizó tras el hover
      const ctxUrl = this.findVideoUrlInAngularContext(tile, urlsBefore);

      if (ctxUrl) {
        return ctxUrl;
      }

      // B. Verificar si video.src o currentSrc se actualizó con la URL real de video
      video = tile.querySelector<HTMLVideoElement>('video') || video;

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

      // C. Re-consultar Performance Resource Timing
      const perfLoopUrl = this.findNewVideoUrlInPerformance(urlsBefore);
      if (perfLoopUrl) {
        return perfLoopUrl;
      }

      // D. Fallback para pestañas sin foco: si tras 4 intentos el hover no logra cargar el stream,
      // hacer clic directo en la tarjeta para abrir la vista de detalle y extraer el video
      if (attempt === 4) {
        logger.log(
          '[FlowBridge] Activando clic en tile para abrir vista de detalle y extraer stream de video...',
        );

        try {
          tile.click();
          await sleep(500);

          const detailVideo = document.querySelector<HTMLVideoElement>('video');

          if (detailVideo) {
            const detailSrc = this.extractMediaSrc(detailVideo);

            if (this.isRealVideoUrl(detailSrc) && !urlsBefore.has(detailSrc)) {
              logger.log(
                '[FlowBridge] URL real de video capturada desde vista de detalle:',
                detailSrc.substring(0, 80),
              );

              this.closeDetailView();

              return detailSrc;
            }
          }
        } catch {}
      }
    }

    return null;
  }

  private async extractMediaFromTargetTile(
    tile: HTMLElement,
    urlsBefore: Set<string>,
    firstTileSrcBefore: string,
  ): Promise<MediaResult | null> {
    if (!tile) return null;

    const visibleText = (tile.innerText || '').trim();

    if (visibleText.includes('Failed') || visibleText.includes('failed to generate')) {
      throw new Error('La generación del medio falló en Google Flow.');
    }

    // A. Detectar video en la tarjeta objetivo
    const videoEl = tile.querySelector<HTMLVideoElement>('video');
    const isVideoTile = Boolean(
      videoEl ||
      tile.querySelector('flow-video-tile, video') ||
      tile.querySelector('button[aria-label*="play" i], button[aria-label*="reproduc" i]') ||
      tile.querySelector('[data-mat-icon-name*="play"]') ||
      tile.querySelector('mat-icon')?.textContent?.includes('play') ||
      tile.textContent?.includes('play_circle') ||
      tile.getAttribute('aria-label')?.toLowerCase().includes('video'),
    );

    if (isVideoTile) {
      const realVideoUrl = await this.resolveRealVideoUrl(tile, urlsBefore);

      if (realVideoUrl) {
        return {
          el: videoEl || tile,
          type: 'video',
          src: realVideoUrl,
        };
      }

      return null;
    }

    // B. Detectar imagen en la tarjeta objetivo
    const img = tile.querySelector<HTMLImageElement>('img');
    if (img) {
      const src = this.extractMediaSrc(img);

      if (
        src &&
        !urlsBefore.has(src) &&
        src !== firstTileSrcBefore &&
        !this.isAvatarOrAccountAsset(src) &&
        !src.includes('avatar') &&
        !src.includes('favicon') &&
        !src.startsWith('data:image/svg')
      ) {
        const naturalW = img.naturalWidth || 0;
        const naturalH = img.naturalHeight || 0;

        if (naturalW > 0 && naturalH > 0 && (naturalW < 256 || naturalH < 256)) {
          return null; // Miniatura de UI o avatar, ignorar
        }

        return { el: img, type: 'image', src };
      }
    }

    return null;
  }

  private async waitForTargetTileMedia(
    urlsBefore: Set<string>,
    firstTileSrcBefore: string,
    initialTilesSet: Set<HTMLElement>,
    initialTileIds: Set<string>,
  ): Promise<MediaResult> {
    const startTime = Date.now();
    let targetTile: HTMLElement | null = null;
    let targetTileId = '';
    let lastReportedStatus = '';
    let isChecking = false;

    logger.log('[FlowBridge] Monitoreando generación enfocada en la tarjeta del grid...');

    return new Promise((resolve, reject) => {
      let observer: MutationObserver | null = null;

      const cleanup = () => {
        clearInterval(interval);
        clearTimeout(timeoutId);
        if (observer) {
          observer.disconnect();
          observer = null;
        }
        window.removeEventListener('focus', onWakeUp);
        document.removeEventListener('visibilitychange', onWakeUp);
      };

      const timeoutId = setTimeout(() => {
        cleanup();
        reject(
          new Error(
            `Timeout: Google Flow no completó la generación en ${MAX_GENERATION_WAIT_MS / 1000}s`,
          ),
        );
      }, MAX_GENERATION_WAIT_MS);

      const checkStep = async () => {
        if (isChecking) {
          return;
        }

        isChecking = true;

        try {
          // Fase 1: Identificar y fijar la tarjeta objetivo si aún no está fijada o fue removida
          if (!targetTile || !document.contains(targetTile)) {
            const found = this.findTargetGeneratingTile(initialTilesSet, initialTileIds);

            if (found) {
              targetTile = found;
              targetTileId = targetTile.getAttribute('data-tile-id') || targetTile.id || '';
              logger.log(
                '[FlowBridge] Tarjeta objetivo fijada para monitoreo:',
                targetTileId || 'tile-0',
              );
            }
          }

          if (!targetTile) {
            updateBridgeOverlay(tExt('flow.waitingMedia'), '#f59e0b');

            return;
          }

          // Fase 2: Evaluar el estado de generación
          const genStatus = this.isTileGenerating(targetTile);

          if (genStatus.isGenerating) {
            const progressMsg = genStatus.percent
              ? `${tExt('flow.generating')} (${genStatus.percent})`
              : tExt('flow.generating');

            if (progressMsg !== lastReportedStatus) {
              lastReportedStatus = progressMsg;
              updateBridgeOverlay(progressMsg, '#f59e0b');
            }

            return; // Sigue en render, no continuar
          }

          // Si targetTile ya no reporta generación activa, actualizar estado para no dejar porcentaje congelado
          if (lastReportedStatus !== 'extracting') {
            lastReportedStatus = 'extracting';
            updateBridgeOverlay(tExt('flow.downloading'), '#3b82f6');
          }

          // Intentar extraer medio de targetTile
          let media = await this.extractMediaFromTargetTile(
            targetTile,
            urlsBefore,
            firstTileSrcBefore,
          );

          // Si targetTile no retornó medio aún, revisar prioritariamente las primeras tarjetas del grid,
          // que es donde Google Flow suele insertar el nuevo medio al completar el render
          if (!media) {
            const allTiles = Array.from(
              document.querySelectorAll<HTMLElement>(
                'flow-grid-tile-container, flow-tile-container, [data-tile-id]',
              ),
            );

            for (const candidateTile of allTiles.slice(0, 3)) {
              if (
                candidateTile !== targetTile &&
                !this.isTileGenerating(candidateTile).isGenerating
              ) {
                const candidateMedia = await this.extractMediaFromTargetTile(
                  candidateTile,
                  urlsBefore,
                  firstTileSrcBefore,
                );

                if (candidateMedia) {
                  logger.log(
                    '[FlowBridge] Medio detectado en tarjeta de primera posición del grid.',
                  );
                  media = candidateMedia;
                  targetTile = candidateTile;

                  break;
                }
              }
            }
          }

          if (media) {
            const elapsed = Date.now() - startTime;
            if (elapsed > 2000) {
              cleanup();
              logger.log(
                `[FlowBridge] Tarjeta completada con éxito (${media.type}):`,
                media.src.substring(0, 80),
              );
              resolve(media);
            }
          }
        } catch (err: any) {
          cleanup();
          reject(err);
        } finally {
          isChecking = false;
        }
      };

      const onWakeUp = () => {
        if (!isChecking) {
          void checkStep();
        }
      };

      // Disparador reactivo inmediato ante mutaciones de DOM (inmune a throttling de timers en segundo plano)
      try {
        observer = new MutationObserver(() => {
          if (!isChecking) {
            void checkStep();
          }
        });
        observer.observe(document.body, { childList: true, subtree: true, attributes: true });
      } catch {}

      window.addEventListener('focus', onWakeUp);
      document.addEventListener('visibilitychange', onWakeUp);

      const interval = setInterval(checkStep, 1000);
      setTimeout(checkStep, 800);
    });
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
        const isContextInvalidated = (bgErr?.message || '').includes(
          'Extension context invalidated',
        );

        if (isContextInvalidated) {
          updateBridgeOverlay('Extensión actualizada. Recarga la pestaña (F5)', '#ef4444');
          throw new Error(
            'La extensión de Chrome fue recargada o actualizada. Por favor, refresca esta pestaña de Google Flow (F5) para reactivar el puente.',
          );
        }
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
    const width = imgEl.naturalWidth || 512;
    const height = imgEl.naturalHeight || 512;

    if (width < 256 && height < 256) {
      throw new Error(
        `La imagen detectada es demasiado pequeña (${width}x${height}px). Corresponde a un icono o avatar del sistema, no a un render de Google Flow.`,
      );
    }

    canvas.width = width;
    canvas.height = height;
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
