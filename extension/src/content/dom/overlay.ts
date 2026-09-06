import { tExt } from '../../shared/i18n';

let overlayEl: HTMLDivElement | null = null;
let isMinimized = false;

export function createBridgeOverlay(bridgeName = 'Short-IA Bridge'): void {
  if (overlayEl) return;

  let savedPos = { top: '', left: '', bottom: '20px', right: '20px' };

  try {
    const rawPos = localStorage.getItem('shortia_overlay_pos');

    if (rawPos) {
      const pos = JSON.parse(rawPos);

      if (typeof pos.left === 'number' && typeof pos.top === 'number') {
        savedPos = { top: pos.top + 'px', left: pos.left + 'px', bottom: 'auto', right: 'auto' };
      }
    }

    isMinimized = localStorage.getItem('shortia_overlay_minimized') === 'true';
  } catch {}

  overlayEl = document.createElement('div');
  overlayEl.id = 'shortia-bridge-overlay';

  overlayEl.style.cssText = `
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
  dot.style.cssText =
    'width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,.5);flex-shrink:0;';

  const title = document.createElement('strong');
  title.style.cssText = 'color:#a855f7;font-size:13px;white-space:nowrap;';
  title.textContent = bridgeName;

  leftContainer.appendChild(dot);
  leftContainer.appendChild(title);

  const rightContainer = document.createElement('div');
  rightContainer.style.cssText = 'display:flex; align-items:center; gap:4px;';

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
  txt.textContent = tExt('overlay.connectedWaiting');

  body.appendChild(txt);

  overlayEl.appendChild(header);
  overlayEl.appendChild(body);

  document.body.appendChild(overlayEl);

  minBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMinimize();
  });

  setupDrag(overlayEl);
}

function toggleMinimize(): void {
  if (!overlayEl) return;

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
}

function setupDrag(el: HTMLElement): void {
  const header = document.getElementById('shortia-header');

  if (!header) return;

  let isDragging = false;
  let startX: number, startY: number, initialLeft: number, initialTop: number;

  header.addEventListener('mousedown', (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('#shortia-min-btn')) {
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

      const rect = el.getBoundingClientRect();
      try {
        localStorage.setItem(
          'shortia_overlay_pos',
          JSON.stringify({ left: rect.left, top: rect.top }),
        );
      } catch {}
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
}

export function updateBridgeOverlay(text: string, color = '#22c55e'): void {
  const dot = document.getElementById('shortia-dot');
  const txt = document.getElementById('shortia-txt');

  if (dot) {
    dot.style.background = color;
    dot.style.boxShadow = `0 0 8px ${color}80`;
  }

  if (txt) txt.textContent = text;
}
