/**
 * Short-IA Flow Bridge — Content Script
 *
 * Este script se inyecta en Google Labs Flow (labs.google/fx/tools/flow)
 * y actúa como puente entre el backend de Short-IA y la interfaz web
 * para generar imágenes de forma gratuita.
 *
 * Flujo:
 * 1. Hace polling a GET /api/flow-bridge/pending cada ~2s
 * 2. Si hay una tarea, escribe el prompt en el editor Slate.js
 * 3. Hace clic en el botón de envío (flecha →)
 * 4. Espera a que la imagen nueva aparezca en la galería
 * 5. Descarga la imagen y la envía a POST /api/flow-bridge/complete como base64
 *
 * Estructura DOM de Google Flow (identificada en inspección):
 * - Editor Slate.js: [data-slate-editor="true"] contenteditable
 * - Botón enviar:    button con <i> que contiene texto "arrow_forward"
 * - Galería:         imágenes en tarjetas dentro del área principal
 */

(function () {
  'use strict';

  let activePort = 3030;
  let API_BASE = `http://localhost:${activePort}/api/flow-bridge`;

  const POLL_INTERVAL_MS = 3000;
  const MAX_GENERATION_WAIT_MS = 300_000; // 5 minutos max por generación (backend timeout: 6 min)

  async function discoverActivePort() {
    const candidatePorts = [3030, 3031, 3032, 3033, 3034, 3035, 3036, 3037, 3038, 3039, 3040];

    for (const port of candidatePorts) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 800);
        const resp = await fetch(`http://localhost:${port}/health`, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (resp.ok) {
          const data = await resp.json();

          if (data.status === 'ok') {
            if (activePort !== port) {
              log(`Backend Short-IA detectado dinámicamente en puerto ${port}`);
              activePort = port;
              API_BASE = `http://localhost:${port}/api/flow-bridge`;
            }

            return port;
          }
        }
      } catch (e) {
        // Seguir escaneando el siguiente puerto
      }
    }

    return activePort;
  }

  let isProcessing = false;
  let overlayEl = null;

  // ─── Logging con prefijo visual ──────────────────────────────────
  const log = (...args) =>
    console.log('%c[Short-IA]%c', 'color:#a855f7;font-weight:bold', 'color:inherit', ...args);
  const warn = (...args) =>
    console.warn('%c[Short-IA]%c', 'color:#f59e0b;font-weight:bold', 'color:inherit', ...args);
  const err = (...args) =>
    console.error('%c[Short-IA]%c', 'color:#ef4444;font-weight:bold', 'color:inherit', ...args);

  // ─── Overlay de estado visual (Arrastrable y Minimizable) ────────
  let isMinimized = false;

  function createOverlay() {
    if (overlayEl) return;

    // Cargar posición y estado minimizado guardados
    let savedPos = { top: null, left: null, bottom: '20px', right: '20px' };
    try {
      const pos = JSON.parse(localStorage.getItem('shortia_overlay_pos'));

      if (pos && typeof pos.left === 'number' && typeof pos.top === 'number') {
        savedPos = { top: pos.top + 'px', left: pos.left + 'px', bottom: 'auto', right: 'auto' };
      }

      isMinimized = localStorage.getItem('shortia_overlay_minimized') === 'true';
    } catch (e) {}

    overlayEl = document.createElement('div');
    overlayEl.id = 'shortia-bridge-overlay';

    const posStyle = `
      position: fixed;
      top: ${savedPos.top || 'auto'};
      left: ${savedPos.left || 'auto'};
      bottom: ${savedPos.bottom};
      right: ${savedPos.right};
      z-index: 999999;
      background: rgba(18, 18, 30, 0.92);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(168, 85, 247, 0.4);
      border-radius: 12px;
      color: white;
      font-family: 'Google Sans', system-ui, -apple-system, sans-serif;
      font-size: 13px;
      min-width: ${isMinimized ? 'auto' : '240px'};
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      user-select: none;
      transition: width 0.2s ease, min-width 0.2s ease, opacity 0.2s ease;
    `;

    overlayEl.style.cssText = posStyle;

    overlayEl.innerHTML = `
      <div id="shortia-header" style="
        display: flex; align-items: center; justify-content: space-between;
        padding: 10px 14px; cursor: grab; gap: 10px;
        border-bottom: ${isMinimized ? 'none' : '1px solid rgba(255,255,255,0.08)'};
      ">
        <div style="display:flex; align-items:center; gap:8px;">
          <span id="shortia-dot" style="width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.5);flex-shrink:0;"></span>
          <strong style="color:#a855f7;font-size:13px;white-space:nowrap;">Short-IA Bridge</strong>
        </div>
        <div style="display:flex; align-items:center; gap:4px;">
          <button id="shortia-min-btn" title="${isMinimized ? 'Expandir' : 'Minimizar'}" style="
            background: rgba(255,255,255,0.1); border: none; color: rgba(255,255,255,0.8);
            width: 22px; height: 22px; border-radius: 6px; cursor: pointer;
            display: flex; align-items: center; justify-content: center;
            font-size: 14px; font-weight: bold; line-height: 1; transition: background 0.2s ease;
          ">${isMinimized ? '+' : '−'}</button>
        </div>
      </div>
      <div id="shortia-body" style="
        padding: ${isMinimized ? '0px' : '10px 14px 12px 14px'};
        display: ${isMinimized ? 'none' : 'block'};
      ">
        <div id="shortia-txt" style="color:rgba(255,255,255,.7);font-size:12px;line-height:1.4;">
          Conectado — Esperando tareas...
        </div>
      </div>`;

    document.body.appendChild(overlayEl);

    // Evento Minimizar / Expandir
    const minBtn = document.getElementById('shortia-min-btn');
    if (minBtn) {
      minBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMinimize();
      });

      minBtn.addEventListener(
        'mouseenter',
        () => (minBtn.style.background = 'rgba(168,85,247,0.3)'),
      );
      minBtn.addEventListener(
        'mouseleave',
        () => (minBtn.style.background = 'rgba(255,255,255,0.1)'),
      );
    }

    // Funcionalidad Drag & Drop
    setupDrag(overlayEl);
  }

  function toggleMinimize() {
    isMinimized = !isMinimized;
    const body = document.getElementById('shortia-body');
    const header = document.getElementById('shortia-header');
    const minBtn = document.getElementById('shortia-min-btn');

    if (isMinimized) {
      if (body) body.style.display = 'none';
      if (header) header.style.borderBottom = 'none';
      overlayEl.style.minWidth = 'auto';
      if (minBtn) {
        minBtn.textContent = '+';
        minBtn.title = 'Expandir';
      }
    } else {
      if (body) {
        body.style.display = 'block';
        body.style.padding = '10px 14px 12px 14px';
      }
      if (header) header.style.borderBottom = '1px solid rgba(255,255,255,0.08)';
      overlayEl.style.minWidth = '240px';
      if (minBtn) {
        minBtn.textContent = '−';
        minBtn.title = 'Minimizar';
      }
    }

    try {
      localStorage.setItem('shortia_overlay_minimized', isMinimized);
    } catch (e) {}
  }

  function setupDrag(el) {
    const header = document.getElementById('shortia-header');
    if (!header) return;

    let isDragging = false;
    let startX, startY, initialLeft, initialTop;

    header.addEventListener('mousedown', (e) => {
      // Ignorar clic en el botón de minimizar
      if (e.target.closest('#shortia-min-btn')) return;

      isDragging = true;
      header.style.cursor = 'grabbing';

      const rect = el.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      initialLeft = rect.left;
      initialTop = rect.top;

      // Fijar posición exacta con top/left
      el.style.bottom = 'auto';
      el.style.right = 'auto';
      el.style.left = initialLeft + 'px';
      el.style.top = initialTop + 'px';

      const onMouseMove = (moveEvent) => {
        if (!isDragging) return;

        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        let newLeft = initialLeft + dx;
        let newTop = initialTop + dy;

        // Limitar para mantener dentro de los bordes del navegador
        const maxLeft = window.innerWidth - el.offsetWidth - 10;
        const maxTop = window.innerHeight - el.offsetHeight - 10;

        newLeft = Math.max(10, Math.min(newLeft, maxLeft));
        newTop = Math.max(10, Math.min(newTop, maxTop));

        el.style.left = newLeft + 'px';
        el.style.top = newTop + 'px';
      };

      const onMouseUp = () => {
        if (!isDragging) return;
        isDragging = false;
        header.style.cursor = 'grab';

        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);

        // Guardar posición en localStorage
        const rect = el.getBoundingClientRect();
        try {
          localStorage.setItem(
            'shortia_overlay_pos',
            JSON.stringify({ left: rect.left, top: rect.top }),
          );
        } catch (e) {}
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  }

  function updateOverlay(text, color = '#22c55e') {
    const dot = document.getElementById('shortia-dot');
    const txt = document.getElementById('shortia-txt');

    if (dot) {
      dot.style.background = color;
      dot.style.boxShadow = `0 0 8px ${color}80`;
    }

    if (txt) txt.textContent = text;
  }

  // ─── Encontrar editor Slate.js (Google Flow) ─────────────────────

  /**
   * Google Flow usa un editor Slate.js — es un div contenteditable con
   * atributo data-slate-editor="true" y el placeholder "What do you want to create?"
   *
   * Selector exacto del DOM inspeccionado:
   *   div[data-slate-editor="true"][contenteditable="true"]
   */
  function findSlateEditor() {
    // Selector principal: atributo específico de Slate.js
    const slate = document.querySelector('[data-slate-editor="true"][contenteditable="true"]');
    if (slate) return slate;

    // Fallback: cualquier contenteditable con role="textbox" visible
    const boxes = document.querySelectorAll('[contenteditable="true"][role="textbox"]');
    for (const el of boxes) {
      if (el.offsetParent !== null) return el;
    }

    return null;
  }

  /**
   * Escribe texto en el editor Slate.js de Google Flow.
   *
   * IMPORTANTE: NO usar selectNodeContents(editor) + execCommand — eso rompe
   * el modelo interno de Slate (error: "Cannot resolve a Slate node from DOM node")
   * porque la selécción queda sobre <span> que Slate no puede resolver.
   *
   * Estrategias en orden de confiabilidad:
   *  1. ClipboardEvent('paste') con DataTransfer — Slate tiene onPaste handler nativo
   *  2. InputEvent('beforeinput', insertText) — Slate escucha esto también
   *  3. execCommand selectAll + insertText como fallback final
   */
  /**
   * Escribe texto en el editor Slate.js de Google Flow sin romper React ni Slate.
   */
  /**
   * Escribe texto en el editor Slate.js de Google Flow usando Clipboard API o inserción de texto limpia.
   * IMPORTANTE: NUNCA hacer innerHTML o appendChild sobre nodos de Slate.js, ya que destruye
   * las referencias a los nodos React/Slate internos ("Cannot resolve a Slate node from DOM node").
   */
  function getSlateEditorInstance(domEditor) {
    let el = domEditor;

    while (el) {
      const fiberKey = Object.keys(el).find(
        (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'),
      );

      if (fiberKey && el[fiberKey]) {
        let curr = el[fiberKey];

        while (curr) {
          if (curr.memoizedProps?.editor) return curr.memoizedProps.editor;
          if (curr.stateNode?.props?.editor) return curr.stateNode.props.editor;
          if (curr.memoizedState?.editor) return curr.memoizedState.editor;

          curr = curr.return;
        }
      }

      el = el.parentElement;
    }

    return null;
  }

  async function writeToSlateEditor(editor, text) {
    editor.focus();
    await sleep(200);

    log('Escribiendo texto en Slate con secuencia nativa...');

    // 1. Disparar evento beforeinput que Slate escucha para sincronizar su modelo de datos
    try {
      const beforeInputEvt = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: text,
      });
      editor.dispatchEvent(beforeInputEvt);
      await sleep(200);
    } catch (e) {
      warn('beforeinput falló:', e.message);
    }

    // 2. Si el texto no apareció en el DOM, hacer la inserción con execCommand
    if (!editor.textContent.includes(text.substring(0, 20))) {
      try {
        document.execCommand('insertText', false, text);
      } catch (e) {
        warn('execCommand insertText falló:', e.message);
      }
    }

    // 3. Disparar evento keydown para forzar a Slate y React a re-renderizar y habilitar el botón
    editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    editor.dispatchEvent(new Event('input', { bubbles: true }));

    await sleep(300);
    log('✓ Texto escrito en Slate:', text.substring(0, 60) + '...');
  }

  /** Verifica si el editor de Slate tiene contenido real (no solo el placeholder) */
  function isEditorFilled(editor) {
    const txt = (editor.textContent || '').trim();

    // El placeholder es "What do you want to create?" — si solo hay eso, está vacío
    if (!txt || txt === 'What do you want to create?') {
      return false;
    }

    return txt.length > 5;
  }

  /**
   * Espera hasta que el botón de envío deje de estar deshabilitado.
   * Slate necesita un ciclo de render para procesar el texto insertado.
   */
  async function waitForButtonEnabled(maxMs = 4000) {
    const start = Date.now();

    while (Date.now() - start < maxMs) {
      const btn = findSubmitButton();

      if (btn && btn.getAttribute('aria-disabled') !== 'true' && !btn.disabled) {
        return btn;
      }

      await sleep(200);
    }
  }

  // ─── Encontrar botón de envío ─────────────────────────────────────

  /**
   * El botón de envío en Google Flow es el que tiene:
   *   - Un ícono <i> con texto "arrow_forward" (Google Material Symbols)
   *   - Está cerca del editor de prompt
   *
   * Del HTML inspeccionado:
   *   <button ... class="... sc-26b30722-5 ...">
   *     <i ...>arrow_forward</i>
   *     <span ...>Create</span>
   *   </button>
   */
  function findSubmitButton() {
    // Estrategia 1 (La más sólida y robusta ante recargas):
    // Buscar un <button> que contenga un <i> con el texto o icono Material 'arrow_forward'
    const allButtons = document.querySelectorAll('button');

    for (const btn of allButtons) {
      const icons = btn.querySelectorAll('i');

      for (const icon of icons) {
        const txt = (icon.textContent || '').trim();

        if (txt === 'arrow_forward') {
          return btn;
        }
      }
    }

    // Estrategia 2: Buscar el editor Slate activo y obtener el botón de envío dentro de su contenedor raíz
    const slateEditor = findSlateEditor();

    if (slateEditor) {
      // El contenedor del campo de texto sube hasta el bloque de controles
      const container =
        slateEditor.closest('[class*="sc-"]') || slateEditor.parentElement?.parentElement;

      if (container) {
        // El botón de envío es el botón hermano de la selección de modelo ("Nano Banana Pro")
        const buttons = container.querySelectorAll('button');

        for (const btn of buttons) {
          // El botón tiene la etiqueta oculta "Create"
          const hiddenSpan = btn.querySelector('span');

          if (hiddenSpan && (hiddenSpan.textContent || '').trim() === 'Create') {
            // Asegurarnos de que no es el botón "+" (add_2)
            const icon = btn.querySelector('i');

            if (!icon || (icon.textContent || '').trim() !== 'add_2') {
              return btn;
            }
          }
        }
      }
    }

    return null;
  }

  // ─── Detectar nuevos medios generados (Imágenes o Videos) ────────
  /**
   * Google Flow muestra los medios generados como tarjetas en la galería.
   * - Las imágenes son elementos <img> con URLs de gstatic, googleusercontent o blobs.
   * - Los videos son elementos <video> con URLs como /fx/api/trpc/media.getMediaUrlRedirect?name=...
   *
   * Escucha mutaciones del DOM (childList y atributos src) para detectar cuando un nuevo nodo
   * <video> o <img> se agrega a la galería.
   */
  async function waitForNewMedia(mediaBefore) {
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      // Usar MutationObserver para detectar nuevos nodos e iterar mutaciones
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          // Detectar inserción/modificación de hijos en el DOM
          if (mutation.type === 'childList' || mutation.type === 'attributes') {
            const found = findNewGeneratedMedia(mediaBefore);

            if (found) {
              observer.disconnect();
              clearTimeout(timeoutId);
              log(
                `Nuevo ${found.type.toUpperCase()} detectado vía MutationObserver (${mutation.type}):`,
                found.src?.substring(0, 80),
              );
              resolve(found);

              return;
            }
          }
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src'],
      });

      // Timeout de seguridad
      const timeoutId = setTimeout(() => {
        observer.disconnect();
        // Un último intento antes de rendirse
        const found = findNewGeneratedMedia(mediaBefore);
        if (found) {
          resolve(found);
        } else {
          reject(
            new Error(
              `Timeout: Google Flow no generó ningún contenido en ${MAX_GENERATION_WAIT_MS / 1000}s`,
            ),
          );
        }
      }, MAX_GENERATION_WAIT_MS);

      // También revisar periódicamente por si el observer se salta algún re-render virtualizado
      const interval = setInterval(() => {
        if (Date.now() - startTime > MAX_GENERATION_WAIT_MS) {
          clearInterval(interval);

          return;
        }
        const found = findNewGeneratedMedia(mediaBefore);

        if (found) {
          clearInterval(interval);
          clearTimeout(timeoutId);
          observer.disconnect();
          resolve(found);
        }
      }, 2000);
    });
  }

  function findNewGeneratedMedia(mediaBefore) {
    // 1. Buscar primero si hay un VIDEO nuevo (<video src="...">) en las tarjetas de la galería
    const videoTiles = document.querySelectorAll(
      '[data-tile-id] video[src], div[data-testid="virtuoso-item-list"] video[src], video[src*="media.getMediaUrlRedirect"]',
    );

    for (const video of videoTiles) {
      if (!mediaBefore.has(video)) {
        const src = video.getAttribute('src') || video.currentSrc || '';
        if (src) {
          log(`Nuevo VIDEO generado encontrado: ${src.substring(0, 90)}`);
          return { el: video, type: 'video', src };
        }
      }
    }

    // 2. Buscar si hay una IMAGEN nueva (img[src]) en las tarjetas de la galería
    const imgTiles = document.querySelectorAll(
      '[data-tile-id] img[src], div[data-testid="virtuoso-item-list"] img[src]',
    );

    for (const img of imgTiles) {
      if (mediaBefore.has(img)) continue;

      const src = img.getAttribute('src') || '';
      if (!src) continue;

      // Filtrar iconos/logos UI
      if (src.includes('favicon') || src.includes('avatar') || src.startsWith('data:image/svg')) {
        continue;
      }

      log(`Nueva IMAGEN generada encontrada: ${src.substring(0, 90)}`);

      return { el: img, type: 'image', src };
    }

    // Fallback: buscar cualquier video que no estuviera antes
    const fallbackVideos = document.querySelectorAll('video[src]');
    for (const video of fallbackVideos) {
      if (!mediaBefore.has(video)) {
        const src = video.getAttribute('src') || video.currentSrc || '';

        if (src && src.includes('media.getMediaUrlRedirect')) {
          return { el: video, type: 'video', src };
        }
      }
    }

    // Fallback: buscar cualquier img que no estuviera antes
    const fallbackImgs = document.querySelectorAll(
      'img[src*="media.getMediaUrlRedirect"], img[alt="Generated image"]',
    );
    for (const img of fallbackImgs) {
      if (!mediaBefore.has(img)) {
        const src = img.getAttribute('src') || '';

        return { el: img, type: 'image', src };
      }
    }

    return null;
  }

  // ─── Descargar medio (Imagen o Video) a base64 ───────────────────

  function getFetchOptions(url) {
    // Endpoints de labs.google requieren credenciales de sesión, pero deben usar 'same-origin'
    // para que cuando el servidor redirija al CDN (flow-content.google con Access-Control-Allow-Origin: *),
    // el navegador omita automáticamente las cookies en el destino y NO bloquee la petición por CORS.
    if (url.includes('labs.google') || url.startsWith('/') || url.includes('/fx/api/')) {
      return { credentials: 'same-origin' };
    }

    return { credentials: 'omit' };
  }

  async function mediaToBase64(mediaResult) {
    const { el, type } = mediaResult;
    let src = el
      ? el.getAttribute('src') || el.currentSrc || mediaResult.src || ''
      : mediaResult.src || '';

    // Convertir URLs relativas a absolutas si es necesario
    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    const isVideoTag = el && el.tagName && el.tagName.toLowerCase() === 'video';
    const isImageTag = el && el.tagName && el.tagName.toLowerCase() === 'img';

    // Si es un VIDEO explícito o etiqueta <video> y NO una etiqueta <img>
    if ((type === 'video' || isVideoTag) && !isImageTag) {
      log('Descargando archivo de VIDEO MP4 desde:', src.substring(0, 90));

      // Estrategias de fetch secuenciales para evitar bloqueos por CORS o 401
      const fetchStrategies = [{ credentials: 'same-origin' }, { credentials: 'omit' }, {}];

      let lastError = null;

      for (const opts of fetchStrategies) {
        try {
          log(`Intentando fetch de video con opciones:`, JSON.stringify(opts));
          const resp = await fetch(src, opts);

          if (resp.ok) {
            const blob = await resp.blob();
            const base64Res = await blobToBase64(blob);
            const mime = blob.type || base64Res.mimeType || '';
            const isActualImage = mime.startsWith('image/');

            return {
              base64: base64Res.base64,
              mimeType: mime || (isActualImage ? 'image/png' : 'video/mp4'),
              mediaType: isActualImage ? 'image' : 'video',
            };
          } else {
            warn(`fetch con ${JSON.stringify(opts)} retornó status ${resp.status}`);
          }
        } catch (e) {
          lastError = e;
          warn(`fetch con ${JSON.stringify(opts)} falló:`, e.message);
        }
      }

      throw new Error(
        `Error descargando video generado: ${lastError ? lastError.message : 'HTTP status no OK'}`,
      );
    }

    // Si es una IMAGEN:
    const imgRes = await imageToBase64(el);
    const mime = imgRes.mimeType || 'image/png';
    const isActualVideo = mime.startsWith('video/');

    return {
      base64: imgRes.base64,
      mimeType: mime,
      mediaType: isActualVideo ? 'video' : 'image',
    };
  }

  async function imageToBase64(imgEl) {
    let src = imgEl.getAttribute('src') || '';

    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    // 1. fetch → FileReader (funciona con blob: y https:)
    if (src.startsWith('blob:') || src.startsWith('http')) {
      try {
        const fetchOpts = getFetchOptions(src);
        const resp = await fetch(src, fetchOpts);

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

        const blob = await resp.blob();

        return await blobToBase64(blob);
      } catch (e) {
        warn('fetch falló, intentando canvas:', e.message);
      }
    }

    // 2. data:image directo
    if (src.startsWith('data:image/')) {
      return {
        base64: src.split(',')[1],
        mimeType: src.split(';')[0].split(':')[1],
      };
    }

    // 3. Dibujar en canvas (último recurso, puede fallar por CORS)
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth || 512;
    canvas.height = imgEl.naturalHeight || 512;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imgEl, 0, 0);

    return {
      base64: canvas.toDataURL('image/png').split(',')[1],
      mimeType: 'image/png',
    };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result;
        resolve({
          base64: dataUrl.split(',')[1],
          mimeType: dataUrl.split(';')[0].split(':')[1],
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // ─── Configurar el modo imagen y aspect ratio ─────────────────────

  /**
   * Verifica si Google Flow está en modo "Image" (no "Video").
   * Si no, hace clic en el botón del modelo/ratio para abrir el picker
   * y seleccionar "Image" + el ratio correcto.
   *
   * Del HTML inspeccionado, el botón del modelo muestra:
   *   "🍌 Nano Banana Pro [icono de ratio] 1x"
   * Al hacer clic abre un dropdown con:
   *   - Tabs: "Image" / "Video"
   *   - Grid de ratios: 16:9, 4:3, 1:1, 3:4, 9:16
   */
  async function ensureImageMode(aspectRatio) {
    // Abrir el popup del modelo (botón que tiene el icono de ratio + "1x")
    const modelBtn = findModelButton();
    if (!modelBtn) {
      warn('No se encontró el botón de modelo/ratio. Continuando sin configurar...');
      return;
    }

    // Configurar aspect ratio deseado si el modal está disponible
    const ratioMap = { '9:16': '9:16', '16:9': '16:9', '1:1': '1:1' };
    const targetRatio = ratioMap[aspectRatio] || '9:16';

    if (modelBtn.getAttribute('data-state') !== 'open') {
      modelBtn.click();

      await sleep(300);
    }

    const allBtns = document.querySelectorAll('button');
    for (const btn of allBtns) {
      const txt = (btn.textContent || '').trim();

      if (txt === targetRatio && btn.offsetParent !== null) {
        btn.click();
        log(`Aspect ratio seleccionado: ${targetRatio}`);

        await sleep(200);

        break;
      }
    }

    // Cerrar el popup de configuración
    document.body.click();
    await sleep(200);
  }

  function findModelButton() {
    // El botón que abre el picker de modelo/ratio tiene aria-haspopup="menu"
    // y contiene el ícono de aspect ratio (crop_9_16, etc.)
    const menuBtns = document.querySelectorAll('button[aria-haspopup="menu"]');

    for (const btn of menuBtns) {
      const icons = btn.querySelectorAll('i');

      for (const icon of icons) {
        const txt = (icon.textContent || '').trim();

        if (txt.startsWith('crop_') || txt.startsWith('aspect_ratio')) {
          return btn;
        }
      }
    }

    // Fallback: botón que tiene "1x" y está cerca del editor
    const allBtns = document.querySelectorAll('button[aria-haspopup]');
    for (const btn of allBtns) {
      if ((btn.textContent || '').includes('1x') && btn.offsetParent !== null) {
        return btn;
      }
    }

    return null;
  }

  // ─── Lógica principal ─────────────────────────────────────────────

  async function processTask(task) {
    isProcessing = true;
    updateOverlay(`⚙️ Procesando escena ${task.sceneId}...`, '#f59e0b');
    log('Iniciando tarea:', task.id, '— Escena:', task.sceneId);

    try {
      // 0. Asegurarse de estar en modo Image con el aspect ratio correcto
      updateOverlay('Configurando modo imagen...', '#3b82f6');
      await ensureImageMode(task.aspectRatio || '9:16');

      // 1. Encontrar el editor Slate.js
      const editor = findSlateEditor();
      if (!editor) {
        throw new Error(
          'No se encontró el editor de Google Flow. ' +
            'Asegúrate de estar en: labs.google/fx/tools/flow',
        );
      }

      // 2. Capturar snapshot de medios (imágenes y videos) ANTES de generar
      const mediaBefore = new Set([
        ...document.querySelectorAll('img[src]'),
        ...document.querySelectorAll('video[src]'),
      ]);
      log(`Medios existentes antes de generar: ${mediaBefore.size}`);

      // 3. Escribir el prompt
      updateOverlay('Escribiendo prompt...', '#3b82f6');
      await writeToSlateEditor(editor, task.prompt);

      await sleep(400);

      // 4. Buscar la referencia actual del botón de envío (ahora que está habilitado)
      const submitBtn = findSubmitButton() || document.querySelector('button.sc-26b30722-5');

      // 5. Accionar el envío invocando los handlers React del fiber tree del botón
      updateOverlay('Enviando a Google Flow...', '#f59e0b');
      if (submitBtn) {
        log('Accionando envío via React fiber tree...');

        // Crear un nativeEvent real (isTrusted=true internamente en el browser al ser real click DOM)
        submitBtn.focus();
        await sleep(100);

        // Recorrer el fiber tree del botón invocando cada onClick que encuentre
        const fk = Object.keys(submitBtn).find((k) => k.startsWith('__reactFiber$'));
        if (fk) {
          const nativeClickEvt = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
          });

          let curr = submitBtn[fk];
          let invoked = false;

          while (curr) {
            const props = curr.memoizedProps || {};

            if (typeof props.onClick === 'function') {
              try {
                log('Invocando onClick en fiber: ' + (curr.type?.name || curr.type || 'anon'));

                props.onClick({
                  nativeEvent: nativeClickEvt,
                  currentTarget: submitBtn,
                  target: submitBtn,
                  preventDefault: () => {},
                  stopPropagation: () => {},
                  type: 'click',
                });

                invoked = true;
              } catch (e) {
                warn('onClick fiber falló:', e.message);
              }
            }

            if (typeof props.onSubmit === 'function') {
              try {
                props.onSubmit({
                  nativeEvent: new Event('submit', { bubbles: true }),
                  preventDefault: () => {},
                  stopPropagation: () => {},
                });

                invoked = true;
              } catch (e) {}
            }
            curr = curr.return;
          }

          if (!invoked) {
            log('No se encontró onClick en fiber tree. Intentando click() nativo...');

            submitBtn.click();
          }
        } else {
          // Fallback: click nativo
          submitBtn.click();
        }
      }

      // 6. Esperar medio generada (imagen o video)
      updateOverlay('⏳ Esperando respuesta de Google Flow...', '#f59e0b');
      log('Esperando nuevo contenido en galería...');
      const newMedia = await waitForNewMedia(mediaBefore);

      // 7. Dar tiempo a que el medio se cargue / procese completamente
      await sleep(1500);

      // 8. Descargar y convertir a base64
      updateOverlay(`📦 Descargando ${newMedia.type}...`, '#3b82f6');
      const { base64, mimeType, mediaType } = await mediaToBase64(newMedia);

      if (!base64 || base64.length < 500) {
        throw new Error('El archivo descargado está vacío o es inválido');
      }

      // 9. Enviar al backend
      updateOverlay(`📤 Enviando ${mediaType} al backend...`, '#3b82f6');
      await sendResult(task.id, base64, mimeType, mediaType, true);

      updateOverlay(`✅ Escena ${task.sceneId} completada (${mediaType})`, '#22c55e');
      log('Tarea completada:', task.id, `(${mediaType})`);
    } catch (error) {
      err('Error en tarea:', task.id, error.message);
      updateOverlay(`❌ Error: ${error.message.substring(0, 50)}`, '#ef4444');

      await sendResult(task.id, '', 'image/png', 'image', false, error.message);
    } finally {
      isProcessing = false;
      setTimeout(() => {
        if (!isProcessing) updateOverlay('Conectado — Esperando tareas...', '#22c55e');
      }, 4000);
    }
  }

  // Enviar confirmación de recepción (ACK) al backend inmediatamente al descargar la tarea
  async function acknowledgeTask(taskId) {
    try {
      const resp = await fetch(`${API_BASE}/ack`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });

      if (resp.ok) {
        log(`✓ Confirmación de recepción (ACK) enviada al backend para: ${taskId}`);

        return true;
      }
    } catch (e) {
      warn('Error enviando ACK al backend:', e.message);
    }

    return false;
  }

  // Enviar resultado al backend con reintentos y verificación de confirmación del servidor
  async function sendResult(taskId, imageBase64, mimeType, mediaType, success, errorMsg) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        log(`Enviando resultado al backend (intento ${attempt}/${maxAttempts})...`);

        const resp = await fetch(`${API_BASE}/complete`, {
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
          const data = await resp.json().catch(() => ({}));

          if (data.acknowledged !== false) {
            log(`✓ Resultado de tarea ${taskId} entregado y confirmado por backend.`);

            return true;
          }
        }

        warn(
          `Backend respondió status ${resp.status} sin confirmación en intento ${attempt}/${maxAttempts}`,
        );
      } catch (e) {
        err(`Error enviando resultado (intento ${attempt}/${maxAttempts}):`, e.message);
      }

      if (attempt < maxAttempts) {
        await sleep(1500); // Esperar 1.5s antes de reintentar la entrega
      }
    }

    err(
      `❌ No se pudo entregar el resultado de la tarea ${taskId} al backend tras ${maxAttempts} intentos.`,
    );

    return false;
  }

  async function pollForTasks() {
    if (isProcessing) return;

    try {
      const resp = await fetch(`${API_BASE}/pending`);

      if (!resp.ok) {
        await discoverActivePort();
        updateOverlay(`Reconectando... (puerto ${activePort})`, '#f59e0b');

        return;
      }

      const { task } = await resp.json();

      if (task) {
        log('Tarea asignada:', task.id);
        await acknowledgeTask(task.id);
        await processTask(task);
      }
    } catch {
      await discoverActivePort();
      updateOverlay(`Buscando servidor... (puerto ${activePort})`, '#ef4444');
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // ─── Inicialización ───────────────────────────────────────────────

  async function init() {
    log('Extensión activa en:', window.location.href);

    createOverlay();
    await discoverActivePort();
    setInterval(pollForTasks, POLL_INTERVAL_MS);
    setTimeout(pollForTasks, 1500);

    log(`Polling activo en puerto ${activePort}. Esperando tareas de Short-IA...`);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // Google Flow es una SPA — esperar a que React termine de renderizar
    setTimeout(init, 2500);
  }
})();
