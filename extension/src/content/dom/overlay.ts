import { tExt } from '../../shared/i18n';

let overlayHost: HTMLElement | null = null;
let overlayShadow: ShadowRoot | null = null;
let overlayEl: HTMLDivElement | null = null;
let isMinimized = false;
let isListening = true;
const listeningChangeListeners: Array<(active: boolean) => void> = [];

// Estado de escucha específico de ESTA pestaña (aislado mediante sessionStorage)
try {
  const savedListening = sessionStorage.getItem('shortia_tab_listening');
  if (savedListening !== null) {
    isListening = savedListening === 'true';
  }
} catch {}

// Escuchar comandos directos desde popup o background vía chrome.runtime (en ISOLATED world)
if (typeof chrome !== 'undefined' && chrome?.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message) return;

    if (message.type === 'SHORTIA_GET_TAB_STATUS') {
      sendResponse({
        success: true,
        isListening: isListeningActive(),
        isBridgeTab: true,
      });

      return true;
    }

    if (message.type === 'SHORTIA_SET_TAB_LISTENING') {
      const active = Boolean(message.active);
      setListeningActive(active);
      sendResponse({ success: true, active: isListeningActive() });

      return true;
    }
  });
}

// Reposicionar proporcionalmente el widget cuando se redimensione la ventana
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    applySavedPosition();
  });
}

function getOverlayElement<T extends HTMLElement = HTMLElement>(id: string): T | null {
  if (overlayShadow) {
    return overlayShadow.getElementById(id) as T | null;
  }

  return (overlayEl?.querySelector(`#${id}`) || null) as T | null;
}

export function isListeningActive(): boolean {
  return isListening;
}

export function onListeningStateChange(callback: (active: boolean) => void): () => void {
  listeningChangeListeners.push(callback);

  return () => {
    const idx = listeningChangeListeners.indexOf(callback);
    if (idx !== -1) listeningChangeListeners.splice(idx, 1);
  };
}

/**
 * Activa o desactiva la escucha para esta pestaña específica
 */
export function setListeningActive(active: boolean): void {
  isListening = active;

  try {
    sessionStorage.setItem('shortia_tab_listening', String(active));
  } catch {}

  const toggleBtn = getOverlayElement<HTMLButtonElement>('shortia-toggle-btn');
  const dot = getOverlayElement('shortia-dot');
  const txt = getOverlayElement('shortia-txt');

  if (toggleBtn) {
    toggleBtn.title = active ? tExt('overlay.pause') : tExt('overlay.resume');
    toggleBtn.textContent = active ? '⏸' : '▶';
    toggleBtn.style.background = active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)';
    toggleBtn.style.borderColor = active ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)';
    toggleBtn.style.color = active ? '#22c55e' : '#ef4444';
  }

  if (!active) {
    if (dot) {
      dot.style.background = '#64748b';
      dot.style.boxShadow = 'none';
    }
    if (txt) {
      txt.textContent = tExt('overlay.paused');
    }
  } else {
    if (dot) {
      dot.style.background = '#22c55e';
      dot.style.boxShadow = '0 0 8px rgba(34,197,94,.5)';
    }
    if (txt) {
      txt.textContent = tExt('overlay.connectedWaiting');
    }
  }

  for (const fn of listeningChangeListeners) {
    try {
      fn(active);
    } catch {}
  }
}

/**
 * Aplica la posición porcentual guardada asegurando que el widget nunca se salga de la pantalla
 */
export function applySavedPosition(): void {
  if (!overlayEl) return;

  const margin = 16;
  const overlayWidth = overlayEl.offsetWidth || 240;
  const overlayHeight = overlayEl.offsetHeight || 44;

  const maxLeft = Math.max(margin, window.innerWidth - overlayWidth - margin);
  const maxTop = Math.max(margin, window.innerHeight - overlayHeight - margin);

  let xRatio = 1.0;
  let yRatio = 1.0;

  try {
    const rawRatio = localStorage.getItem('shortia_overlay_ratio');
    if (rawRatio) {
      const parsed = JSON.parse(rawRatio);
      if (typeof parsed.xRatio === 'number') xRatio = Math.max(0, Math.min(1, parsed.xRatio));
      if (typeof parsed.yRatio === 'number') yRatio = Math.max(0, Math.min(1, parsed.yRatio));
    } else {
      // Migración o valor por defecto: esquina inferior derecha (ratio 1.0)
      const oldRaw = localStorage.getItem('shortia_overlay_pos');
      if (oldRaw) {
        const oldPos = JSON.parse(oldRaw);
        if (typeof oldPos.left === 'number' && typeof oldPos.top === 'number') {
          const availableW = Math.max(1, window.innerWidth - overlayWidth - 2 * margin);
          const availableH = Math.max(1, window.innerHeight - overlayHeight - 2 * margin);
          xRatio = Math.max(0, Math.min(1, (oldPos.left - margin) / availableW));
          yRatio = Math.max(0, Math.min(1, (oldPos.top - margin) / availableH));
        }
      }
    }
  } catch {}

  const targetLeft = Math.round(margin + xRatio * (maxLeft - margin));
  const targetTop = Math.round(margin + yRatio * (maxTop - margin));

  overlayEl.style.left = `${Math.max(margin, Math.min(targetLeft, maxLeft))}px`;
  overlayEl.style.top = `${Math.max(margin, Math.min(targetTop, maxTop))}px`;
  overlayEl.style.right = 'auto';
  overlayEl.style.bottom = 'auto';
}

export function createBridgeOverlay(bridgeName = 'Short-IA Bridge'): void {
  if (overlayHost || overlayEl) return;

  try {
    isMinimized = localStorage.getItem('shortia_overlay_minimized') === 'true';
  } catch {}

  overlayHost = document.createElement('div');
  overlayHost.id = 'shortia-bridge-host';
  overlayHost.style.cssText = 'display: contents;';

  overlayShadow = overlayHost.attachShadow({ mode: 'open' });

  overlayEl = document.createElement('div');
  overlayEl.id = 'shortia-bridge-overlay';

  overlayEl.style.cssText = `
    position: fixed;
    top: 100px;
    left: 100px;
    z-index: 2147483647;
    pointer-events: auto;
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

  // Construcción segura del DOM compatible con CSP Trusted Types (evita innerHTML)
  const header = document.createElement('div');
  header.id = 'shortia-header';
  header.style.cssText = `
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px; cursor: grab; gap: 10px;
    border-bottom: ${isMinimized ? 'none' : '1px solid rgba(255,255,255,0.08)'};
  `;

  const leftContainer = document.createElement('div');
  leftContainer.style.cssText = 'display:flex; align-items:center; gap:8px;';

  const dot = document.createElement('span');
  dot.id = 'shortia-dot';
  dot.style.cssText = isListening
    ? 'width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.5);flex-shrink:0;'
    : 'width:8px;height:8px;border-radius:50%;background:#64748b;box-shadow:none;flex-shrink:0;';

  const title = document.createElement('strong');
  title.style.cssText = 'color:#a855f7;font-size:13px;white-space:nowrap;';
  title.textContent = bridgeName;

  leftContainer.appendChild(dot);
  leftContainer.appendChild(title);

  const rightContainer = document.createElement('div');
  rightContainer.style.cssText = 'display:flex; align-items:center; gap:6px;';

  // Botón de Pausar / Reanudar escucha
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'shortia-toggle-btn';
  toggleBtn.title = isListening ? tExt('overlay.pause') : tExt('overlay.resume');
  toggleBtn.textContent = isListening ? '⏸' : '▶';
  toggleBtn.style.cssText = `
    background: ${isListening ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'};
    border: 1px solid ${isListening ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'};
    color: ${isListening ? '#22c55e' : '#ef4444'};
    width: 22px; height: 22px; border-radius: 6px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: bold; line-height: 1; transition: all 0.2s ease;
  `;

  const minBtn = document.createElement('button');
  minBtn.id = 'shortia-min-btn';
  minBtn.title = isMinimized ? tExt('overlay.expand') : tExt('overlay.minimize');
  minBtn.textContent = isMinimized ? '+' : '-';
  minBtn.style.cssText = `
    background: rgba(255,255,255,0.1); border: none; color: rgba(255,255,255,0.8);
    width: 22px; height: 22px; border-radius: 6px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; font-weight: bold; line-height: 1; transition: background 0.2s ease;
  `;

  rightContainer.appendChild(toggleBtn);
  rightContainer.appendChild(minBtn);
  header.appendChild(leftContainer);
  header.appendChild(rightContainer);

  const body = document.createElement('div');
  body.id = 'shortia-body';
  body.style.cssText = `
    padding: ${isMinimized ? '0px' : '10px 14px 12px 14px'};
    display: ${isMinimized ? 'none' : 'block'};
  `;

  const txt = document.createElement('div');
  txt.id = 'shortia-txt';
  txt.style.cssText = 'color:rgba(255,255,255,.7);font-size:12px;line-height:1.4;';
  txt.textContent = isListening ? tExt('overlay.connectedWaiting') : tExt('overlay.paused');

  body.appendChild(txt);

  overlayEl.appendChild(header);
  overlayEl.appendChild(body);

  overlayShadow.appendChild(overlayEl);
  (document.body || document.documentElement).appendChild(overlayHost);

  // Posicionar usando los ratios porcentuales
  applySavedPosition();

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setListeningActive(!isListening);
  });

  minBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMinimize();
  });

  setupDrag(overlayEl);
}

function toggleMinimize(): void {
  if (!overlayEl) return;

  isMinimized = !isMinimized;
  const body = getOverlayElement('shortia-body');
  const header = getOverlayElement('shortia-header');
  const minBtn = getOverlayElement('shortia-min-btn');

  if (isMinimized) {
    if (body) body.style.display = 'none';
    if (header) header.style.borderBottom = 'none';

    overlayEl.style.minWidth = 'auto';

    if (minBtn) {
      minBtn.textContent = '+';
      minBtn.title = tExt('overlay.expand');
    }
  } else {
    if (body) {
      body.style.display = 'block';
      body.style.padding = '10px 14px 12px 14px';
    }

    if (header) header.style.borderBottom = '1px solid rgba(255,255,255,0.08)';

    overlayEl.style.minWidth = '240px';

    if (minBtn) {
      minBtn.textContent = '-';
      minBtn.title = tExt('overlay.minimize');
    }
  }

  try {
    localStorage.setItem('shortia_overlay_minimized', String(isMinimized));
  } catch {}

  // Re-ajustar posición asegurando que no exceda el viewport tras cambiar de tamaño
  applySavedPosition();
}

function setupDrag(el: HTMLElement): void {
  const header = getOverlayElement('shortia-header');

  if (!header) return;

  let isDragging = false;
  let startX: number, startY: number, initialLeft: number, initialTop: number;

  header.addEventListener('mousedown', (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('#shortia-min-btn, #shortia-toggle-btn')) {
      return;
    }

    isDragging = true;
    header.style.cursor = 'grabbing';

    const rect = el.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    initialLeft = rect.left;
    initialTop = rect.top;

    el.style.bottom = 'auto';
    el.style.right = 'auto';
    el.style.left = initialLeft + 'px';
    el.style.top = initialTop + 'px';

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging) return;

      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      const margin = 16;
      const maxLeft = Math.max(margin, window.innerWidth - el.offsetWidth - margin);
      const maxTop = Math.max(margin, window.innerHeight - el.offsetHeight - margin);

      newLeft = Math.max(margin, Math.min(newLeft, maxLeft));
      newTop = Math.max(margin, Math.min(newTop, maxTop));

      el.style.left = newLeft + 'px';
      el.style.top = newTop + 'px';
    };

    const onMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      header.style.cursor = 'grab';

      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      const margin = 16;
      const rect = el.getBoundingClientRect();
      const availableW = Math.max(1, window.innerWidth - el.offsetWidth - 2 * margin);
      const availableH = Math.max(1, window.innerHeight - el.offsetHeight - 2 * margin);

      const xRatio = Math.max(0, Math.min(1, (rect.left - margin) / availableW));
      const yRatio = Math.max(0, Math.min(1, (rect.top - margin) / availableH));

      try {
        localStorage.setItem('shortia_overlay_ratio', JSON.stringify({ xRatio, yRatio }));
      } catch {}
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
}

export function updateBridgeOverlay(text: string, color = '#22c55e'): void {
  const dot = getOverlayElement('shortia-dot');
  const txt = getOverlayElement('shortia-txt');

  if (dot) {
    dot.style.background = color;
    dot.style.boxShadow = `0 0 8px ${color}80`;
  }

  if (txt) txt.textContent = text;
}
