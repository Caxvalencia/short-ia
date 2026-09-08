/**
 * Short-IA Web Bridge — Background Service Worker
 *
 * Monitorea el backend de Short-IA en segundo plano y levanta las pestañas web correspondientes
 * (Google Labs Flow, Gemini Chat, ChatGPT) cuando detecta tareas en la cola.
 */

import { setExtensionLanguage, tExt } from '../shared/i18n';
import { logger } from '../shared/logger';
import { PortDiscovery } from '../shared/port-discovery';
import { BridgePendingResponse, BridgePlatform } from '../types/bridge.types';

const POLL_INTERVAL_MS = 3000;
const TAB_OPEN_COOLDOWN_MS = 15000;
let lastTabOpeningTime = 0;
let isListeningActive = true;

function updateActionBadge(active: boolean): void {
  try {
    if (chrome.action) {
      if (active) {
        chrome.action.setBadgeText({ text: '' });
      } else {
        chrome.action.setBadgeText({ text: 'OFF' });
        chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
      }
    }
  } catch {}
}

// Cargar estado inicial de escucha
chrome.storage.local.get(['shortia_listening_active'], (res) => {
  if (typeof res.shortia_listening_active === 'boolean') {
    isListeningActive = res.shortia_listening_active;
  }
  updateActionBadge(isListeningActive);
});

// Reaccionar a cambios en storage
chrome.storage.onChanged.addListener((changes) => {
  if (changes.shortia_listening_active) {
    isListeningActive = Boolean(changes.shortia_listening_active.newValue);
    updateActionBadge(isListeningActive);
  }
});

async function checkPendingTasks(): Promise<void> {
  if (!isListeningActive) {
    return; // Escucha apagada por el usuario
  }

  try {
    const port = await PortDiscovery.discoverActivePort();
    const resp = await fetch(`http://localhost:${port}/api/flow-bridge/pending?peek=true`);

    if (!resp.ok) return;

    const data: BridgePendingResponse = await resp.json();

    if (data?.language) {
      setExtensionLanguage(data.language);
    }

    if (data && data.task) {
      logger.log(
        tExt('background.taskDetected', {
          taskId: data.task.id,
          sceneId: data.task.sceneId || 'N/A',
        }),
      );

      // Determinar la URL destino según la plataforma de la tarea
      const platform = data.task.platform || BridgePlatform.GOOGLE_FLOW;
      let targetUrl = 'https://flow.google.com';
      let queryPattern = [
        'https://flow.google.com/*',
        'https://labs.google/fx/*',
        'https://labs.google/fx/tools/flow*',
      ];

      if (platform === BridgePlatform.GEMINI_WEB) {
        targetUrl = 'https://gemini.google.com/app';
        queryPattern = ['https://gemini.google.com/*'];
      } else if (platform === BridgePlatform.CHATGPT_WEB) {
        targetUrl = 'https://chatgpt.com';
        queryPattern = ['https://chatgpt.com/*', 'https://chat.openai.com/*'];
      }

      // Verificar si ya existe una pestaña abierta
      const existingTabs = await chrome.tabs.query({ url: queryPattern });

      if (existingTabs.length === 0) {
        const now = Date.now();

        if (now - lastTabOpeningTime > TAB_OPEN_COOLDOWN_MS) {
          lastTabOpeningTime = now;
          logger.log(tExt('background.openingTab', { platform, url: targetUrl }));

          await chrome.tabs.create({
            url: targetUrl,
            active: true,
          });
        }
      }
    }
  } catch {
    // Silencioso en fondo
  }
}

// Handler para peticiones proxied desde Content Scripts (bypasea CORS y Loopback restrictions)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === 'SHORTIA_FETCH') {
    const { url, options } = message;

    fetch(url, options)
      .then(async (res) => {
        const text = await res.text();
        let data: any;

        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }

        sendResponse({
          success: true,
          status: res.status,
          ok: res.ok,
          data,
        });
      })
      .catch((err) => {
        sendResponse({
          success: false,
          status: 0,
          ok: false,
          error: err?.message || 'Fetch failed in background worker',
        });
      });

    return true; // Retener canal para respuesta asíncrona
  }

  if (message && message.type === 'SHORTIA_DOWNLOAD_MEDIA') {
    const { url } = message;

    fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP error ${res.status}`);
        }

        const blob = await res.blob();
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        const chunkSize = 0x8000;
        let binary = '';

        for (let i = 0; i < len; i += chunkSize) {
          binary += String.fromCharCode.apply(
            null,
            bytes.subarray(i, Math.min(i + chunkSize, len)) as any,
          );
        }

        const base64 = btoa(binary);

        sendResponse({
          success: true,
          base64,
          mimeType:
            blob.type ||
            (url.includes('/video') || url.includes('.mp4') ? 'video/mp4' : 'image/png'),
        });
      })
      .catch((err) => {
        sendResponse({
          success: false,
          error: err?.message || 'Error downloading media in background',
        });
      });

    return true; // Retener canal para respuesta asíncrona
  }

  if (message && message.type === 'SHORTIA_UPDATE_LISTENING') {
    isListeningActive = Boolean(message.active);
    chrome.storage.local.set({ shortia_listening_active: isListeningActive });
    updateActionBadge(isListeningActive);
    sendResponse({ success: true, active: isListeningActive });

    return true;
  }

  if (message && message.type === 'SHORTIA_GET_LISTENING_STATUS') {
    sendResponse({ active: isListeningActive, port: PortDiscovery.currentPort });

    return true;
  }

  return false;
});

// Iniciar polling en background
setInterval(checkPendingTasks, POLL_INTERVAL_MS);
checkPendingTasks();
