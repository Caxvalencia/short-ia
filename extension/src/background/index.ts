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

async function checkPendingTasks(): Promise<void> {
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

  return false;
});

// Iniciar polling en background
setInterval(checkPendingTasks, POLL_INTERVAL_MS);
checkPendingTasks();
