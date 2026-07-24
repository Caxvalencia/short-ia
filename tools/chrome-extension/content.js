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

  const API_BASE = 'http://localhost:3030/api/flow-bridge';
  const POLL_INTERVAL_MS = 3000;
  const MAX_GENERATION_WAIT_MS = 270_000; // 4.5 minutos max por generación (backend timeout: 5 min)

  let isProcessing = false;
  let overlayEl = null;

  // ─── Logging con prefijo visual ──────────────────────────────────
  const log = (...args) =>
    console.log('%c[Short-IA]%c', 'color:#a855f7;font-weight:bold', 'color:inherit', ...args);
  const warn = (...args) =>
    console.warn('%c[Short-IA]%c', 'color:#f59e0b;font-weight:bold', 'color:inherit', ...args);
  const err = (...args) =>
    console.error('%c[Short-IA]%c', 'color:#ef4444;font-weight:bold', 'color:inherit', ...args);

  // ─── Overlay de estado visual ────────────────────────────────────
  function createOverlay() {
    if (overlayEl) return;

    overlayEl = document.createElement('div');
    overlayEl.id = 'shortia-bridge-overlay';
    overlayEl.innerHTML = `
      <div style="
        position: fixed; bottom: 20px; right: 20px; z-index: 999999;
        background: rgba(18,18,30,0.92); backdrop-filter: blur(12px);
        border: 1px solid rgba(168,85,247,0.4); border-radius: 12px;
        padding: 12px 18px; color: white;
        font-family: 'Google Sans', system-ui, sans-serif; font-size: 13px;
        min-width: 240px; box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        transition: all 0.3s ease;
      ">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
          <span id="shortia-dot" style="width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.5);"></span>
          <strong style="color:#a855f7;">Short-IA Bridge</strong>
        </div>
        <div id="shortia-txt" style="color:rgba(255,255,255,.7);font-size:12px;">
          Conectado — Esperando tareas...
        </div>
      </div>`;
    document.body.appendChild(overlayEl);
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

  // ─── Detectar nuevas imágenes generadas ──────────────────────────

  /**
   * Google Flow muestra las imágenes generadas como tarjetas en la galería.
   * Las imágenes son elementos <img> con URLs de gstatic/googleusercontent o blobs.
   *
   * Esperamos a que aparezca una <img> nueva de tamaño sustancial (>= 200px)
   * que no existía antes de disparar la generación.
   */
  async function waitForNewImage(imagesBefore) {
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      // Usar MutationObserver para detectar nuevos nodos eficientemente
      const observer = new MutationObserver(() => {
        const found = findNewGeneratedImage(imagesBefore);

        if (found) {
          observer.disconnect();
          clearTimeout(timeoutId);
          log('Nueva imagen detectada vía MutationObserver:', found.src?.substring(0, 80));
          resolve(found);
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
        const found = findNewGeneratedImage(imagesBefore);
        if (found) {
          resolve(found);
        } else {
          reject(
            new Error(
              `Timeout: Google Flow no generó ninguna imagen en ${MAX_GENERATION_WAIT_MS / 1000}s`,
            ),
          );
        }
      }, MAX_GENERATION_WAIT_MS);

      // También revisar periódicamente (por si el observer no captura todo)
      const interval = setInterval(() => {
        if (Date.now() - startTime > MAX_GENERATION_WAIT_MS) {
          clearInterval(interval);

          return;
        }
        const found = findNewGeneratedImage(imagesBefore);

        if (found) {
          clearInterval(interval);
          clearTimeout(timeoutId);
          observer.disconnect();
          resolve(found);
        }
      }, 2000);
    });
  }

  function findNewGeneratedImage(imagesBefore) {
    // Buscar todas las tarjetas de la galería (Google Flow usa data-tile-id en el contenedor de la imagen)
    const tiles = document.querySelectorAll(
      '[data-tile-id] img[src], div[data-testid="virtuoso-item-list"] img[src]',
    );

    for (const img of tiles) {
      if (imagesBefore.has(img)) continue;

      const src = img.getAttribute('src') || '';
      if (!src) continue;

      // Filtrar iconos/logos UI
      if (src.includes('favicon') || src.includes('avatar') || src.startsWith('data:image/svg')) {
        continue;
      }

      // La imagen de la primera tarjeta en la galería recién generada
      log(`Nueva imagen generada encontrada: ${src.substring(0, 90)}`);
      return img;
    }

    // Fallback: buscar cualquier <img> con src de media que no estuviera antes
    const allImgs = document.querySelectorAll(
      'img[src*="media.getMediaUrlRedirect"], img[alt="Generated image"]',
    );
    for (const img of allImgs) {
      if (!imagesBefore.has(img)) {
        return img;
      }
    }

    return null;
  }

  // ─── Descargar imagen a base64 ───────────────────────────────────

  async function imageToBase64(imgEl) {
    let src = imgEl.getAttribute('src') || '';

    // Convertir URLs relativas a absolutas si es necesario
    if (src.startsWith('/')) {
      src = `${window.location.origin}${src}`;
    }

    // 1. fetch → FileReader (funciona con blob: y https:)
    if (src.startsWith('blob:') || src.startsWith('http')) {
      try {
        const resp = await fetch(src, { credentials: 'omit' });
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

    // Si ya está abierto no hacer nada
    if (modelBtn.getAttribute('data-state') === 'open') {
      log('Popup de configuración ya está abierto');
    } else {
      modelBtn.click();
      await sleep(400);
    }

    // Hacer clic en la pestaña "Image"
    const tabs = document.querySelectorAll('button, [role="tab"]');
    for (const tab of tabs) {
      const txt = (tab.textContent || '').trim().toLowerCase();
      if (txt === 'image' && tab.offsetParent !== null) {
        tab.click();
        log('Seleccionado modo: Image');
        await sleep(300);
        break;
      }
    }

    // Seleccionar el aspect ratio correcto
    const ratioMap = { '9:16': '9:16', '16:9': '16:9', '1:1': '1:1' };
    const targetRatio = ratioMap[aspectRatio] || '9:16';

    const allBtns = document.querySelectorAll('button');
    for (const btn of allBtns) {
      const txt = (btn.textContent || '').trim();
      if (txt === targetRatio && btn.offsetParent !== null) {
        btn.click();
        log(`Aspect ratio seleccionado: ${targetRatio}`);
        await sleep(300);
        break;
      }
    }

    // Cerrar el popup (clic fuera o botón de cierre)
    document.body.click();
    await sleep(300);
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

      // 2. Capturar snapshot de imágenes ANTES de generar
      const imagesBefore = new Set(document.querySelectorAll('img[src]'));
      log(`Imágenes existentes antes de generar: ${imagesBefore.size}`);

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
        // Usamos el truco de crear una instancia real desde el nodo DOM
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

      // 6. Esperar imagen generada
      updateOverlay('⏳ Esperando respuesta de Google Flow...', '#f59e0b');
      log('Esperando nueva imagen en galería...');
      const newImg = await waitForNewImage(imagesBefore);

      // 7. Dar tiempo a que la imagen se cargue completamente
      await sleep(1500);

      // 8. Descargar y convertir a base64
      updateOverlay('📦 Descargando imagen...', '#3b82f6');
      const { base64, mimeType } = await imageToBase64(newImg);

      if (!base64 || base64.length < 500) {
        throw new Error('La imagen descargada está vacía o es inválida');
      }

      // 9. Enviar al backend
      updateOverlay('📤 Enviando al backend...', '#3b82f6');
      await sendResult(task.id, base64, mimeType, true);

      updateOverlay(`✅ Escena ${task.sceneId} completada`, '#22c55e');
      log('Tarea completada:', task.id);
    } catch (error) {
      err('Error en tarea:', task.id, error.message);
      updateOverlay(`❌ Error: ${error.message.substring(0, 50)}`, '#ef4444');
      await sendResult(task.id, '', 'image/png', false, error.message);
    } finally {
      isProcessing = false;
      setTimeout(() => {
        if (!isProcessing) updateOverlay('Conectado — Esperando tareas...', '#22c55e');
      }, 4000);
    }
  }

  async function sendResult(taskId, imageBase64, mimeType, success, errorMsg) {
    try {
      const resp = await fetch(`${API_BASE}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, imageBase64, mimeType, success, error: errorMsg }),
      });

      if (!resp.ok) warn(`Backend respondió ${resp.status}`);
    } catch (e) {
      err('Error enviando resultado:', e.message);
    }
  }

  async function pollForTasks() {
    if (isProcessing) return;

    try {
      const resp = await fetch(`${API_BASE}/pending`);

      if (!resp.ok) {
        updateOverlay('Error conectando al backend', '#ef4444');

        return;
      }

      const { task } = await resp.json();

      if (task) {
        await processTask(task);
      }
    } catch {
      updateOverlay('Backend no disponible (localhost:3030)', '#ef4444');
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // ─── Inicialización ───────────────────────────────────────────────

  function init() {
    log('Extensión activa en:', window.location.href);
    createOverlay();
    setInterval(pollForTasks, POLL_INTERVAL_MS);
    setTimeout(pollForTasks, 1500);
    log('Polling activo. Esperando tareas de Short-IA...');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // Google Flow es una SPA — esperar a que React termine de renderizar
    setTimeout(init, 2500);
  }
})();
