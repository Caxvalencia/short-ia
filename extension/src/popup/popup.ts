import { setExtensionLanguage, tExt } from '../shared/i18n';
import { PortDiscovery } from '../shared/port-discovery';

document.addEventListener('DOMContentLoaded', async () => {
  const checkbox = document.getElementById('listening-checkbox') as HTMLInputElement | null;
  const statusPill = document.getElementById('status-pill');
  const controlCard = document.getElementById('control-card');
  const serverDot = document.getElementById('server-dot');
  const serverText = document.getElementById('server-text');
  const toggleDesc = document.getElementById('toggle-desc');

  // Enlaces
  const btnFlow = document.getElementById('btn-flow');
  const btnGemini = document.getElementById('btn-gemini');
  const btnChatgpt = document.getElementById('btn-chatgpt');

  // Aplicar textos traducidos
  applyTranslations();

  // Variables de control de pestaña activa
  let activeTabId: number | null = null;
  let isBridgeTab = false;
  let isTabActive = true;

  // 1. Cargar idioma desde storage
  chrome.storage.local.get(['shortia_ext_lang'], (res) => {
    if (typeof res.shortia_ext_lang === 'string') {
      setExtensionLanguage(res.shortia_ext_lang);
      applyTranslations();
    }
  });

  // 2. Determinar si la pestaña activa es un bridge compatible
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];

    if (currentTab?.id) {
      activeTabId = currentTab.id;

      try {
        const response = await chrome.tabs.sendMessage(currentTab.id, {
          type: 'SHORTIA_GET_TAB_STATUS',
        });

        if (response && response.isBridgeTab) {
          isBridgeTab = true;
          isTabActive = response.isListening !== false;
          updateTabUI(true, isTabActive);
        } else {
          updateTabUI(false, false);
        }
      } catch {
        // La pestaña activa no tiene el content script inyectado (no es un bridge)
        updateTabUI(false, false);
      }
    } else {
      updateTabUI(false, false);
    }
  } catch {
    updateTabUI(false, false);
  }

  // 3. Manejar cambio en el switch toggle para la pestaña activa
  if (checkbox) {
    checkbox.addEventListener('change', async () => {
      if (!isBridgeTab || !activeTabId) return;

      const active = checkbox.checked;
      isTabActive = active;
      updateTabUI(true, active);

      try {
        await chrome.tabs.sendMessage(activeTabId, {
          type: 'SHORTIA_SET_TAB_LISTENING',
          active,
        });
      } catch {}
    });
  }

  function updateTabUI(bridgeDetected: boolean, active: boolean) {
    const toggleTitleText = document.getElementById('toggle-title-text');

    if (!bridgeDetected) {
      if (checkbox) {
        checkbox.checked = false;
        checkbox.disabled = true;
      }

      if (statusPill) {
        statusPill.textContent = tExt('popup.standby');
        statusPill.className = 'status-pill paused';
      }

      if (controlCard) {
        controlCard.className = 'control-card paused';
      }

      if (toggleTitleText) {
        toggleTitleText.textContent = tExt('popup.listeningToggle');
      }

      if (toggleDesc) {
        toggleDesc.textContent = tExt('popup.tabNotBridge');
      }

      return;
    }

    if (checkbox) {
      checkbox.checked = active;
      checkbox.disabled = false;
    }

    if (toggleTitleText) {
      toggleTitleText.textContent = tExt('popup.tabListeningToggle');
    }

    if (statusPill) {
      statusPill.textContent = active
        ? tExt('popup.listeningActive')
        : tExt('popup.listeningPaused');
      statusPill.className = `status-pill ${active ? 'active' : 'paused'}`;
    }

    if (controlCard) {
      controlCard.className = `control-card ${active ? 'active' : 'paused'}`;
    }

    if (toggleDesc) {
      toggleDesc.textContent = active
        ? tExt('popup.tabListeningDescActive')
        : tExt('popup.tabListeningDescPaused');
    }
  }

  // 3. Comprobar estado de conexión con el backend
  checkBackendConnection();

  // 4. Configurar botones de plataformas
  btnFlow?.addEventListener('click', () => openOrFocusTab('https://flow.google.com'));
  btnGemini?.addEventListener('click', () => openOrFocusTab('https://gemini.google.com/app'));
  btnChatgpt?.addEventListener('click', () => openOrFocusTab('https://chatgpt.com'));

  async function checkBackendConnection() {
    try {
      const port = await PortDiscovery.discoverActivePort();
      const resp = await fetch(`http://localhost:${port}/api/flow-bridge/status`);

      if (resp.ok) {
        if (serverDot) {
          serverDot.className = 'status-dot online';
        }

        if (serverText) {
          serverText.textContent = tExt('popup.connected', { port });
          serverText.style.color = '#4ade80';
        }
      } else {
        markOffline();
      }
    } catch {
      markOffline();
    }
  }

  function markOffline() {
    if (serverDot) {
      serverDot.className = 'status-dot offline';
    }

    if (serverText) {
      serverText.textContent = tExt('popup.searching');
      serverText.style.color = '#94a3b8';
    }
  }

  function applyTranslations() {
    const title = document.getElementById('popup-title');
    const subtitle = document.getElementById('popup-subtitle');
    const serverLabel = document.getElementById('server-label');
    const linksTitle = document.getElementById('links-title');
    const labelFlow = document.getElementById('label-flow');
    const labelGemini = document.getElementById('label-gemini');
    const labelChatgpt = document.getElementById('label-chatgpt');

    if (title) title.textContent = tExt('popup.title');
    if (subtitle) subtitle.textContent = tExt('popup.subtitle');
    if (serverLabel) serverLabel.textContent = tExt('popup.serverStatus');
    if (linksTitle) linksTitle.textContent = tExt('popup.quickLinks');
    if (labelFlow) labelFlow.textContent = tExt('popup.openFlow');
    if (labelGemini) labelGemini.textContent = tExt('popup.openGemini');
    if (labelChatgpt) labelChatgpt.textContent = tExt('popup.openChatGPT');

    // Traducir dinámicamente la tarjeta de pestaña activa
    updateTabUI(isBridgeTab, isTabActive);

    // Si aún no está conectado, asegurar que el texto de búsqueda use el idioma actual
    if (serverDot && !serverDot.classList.contains('online') && serverText) {
      serverText.textContent = tExt('popup.searching');
    }
  }

  async function openOrFocusTab(url: string) {
    try {
      const domain = new URL(url).hostname;
      const existing = await chrome.tabs.query({ url: `*://${domain}/*` });

      if (existing.length > 0 && existing[0]?.id) {
        await chrome.tabs.update(existing[0].id, { active: true });

        if (existing[0].windowId) {
          await chrome.windows.update(existing[0].windowId, { focused: true });
        }
      } else {
        await chrome.tabs.create({ url, active: true });
      }
      window.close();
    } catch {
      window.open(url, '_blank');
    }
  }
});
