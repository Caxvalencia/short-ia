/**
 * Short-IA Flow Bridge — Service Worker (Background Script)
 *
 * Monitorea el backend de Short-IA en segundo plano sin requerir que la pestaña
 * de Google Labs Flow esté abierta previamente. Cuando detecta una tarea pendiente,
 * abre automáticamente la pestaña de Google Labs Flow para que content.js la procese.
 */

const POLL_INTERVAL_MS = 3000;
const TAB_OPEN_COOLDOWN_MS = 15000; // Evitar abrir pestañas duplicadas en bucle (cooldown 15s)
let activePort = 3030;
let lastTabOpeningTime = 0;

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
          activePort = port;

          return port;
        }
      }
    } catch (e) {
      // Probar siguiente puerto
    }
  }

  return activePort;
}

async function checkPendingTasks() {
  try {
    await discoverActivePort();
    const resp = await fetch(`http://localhost:${activePort}/api/flow-bridge/pending?peek=true`);

    if (!resp.ok) return;

    const data = await resp.json();

    if (data && data.task) {
      console.log(
        `[Short-IA Background] Tarea detectada en cola: ${data.task.id} (Escena ${data.task.sceneId})`,
      );

      // Verificar si ya existe una pestaña de Google Labs Flow abierta
      const flowTabs = await chrome.tabs.query({
        url: ['https://labs.google/fx/*', 'https://labs.google/fx/tools/flow*'],
      });

      if (flowTabs.length === 0) {
        const now = Date.now();

        if (now - lastTabOpeningTime > TAB_OPEN_COOLDOWN_MS) {
          lastTabOpeningTime = now;
          console.log(
            '[Short-IA Background] Abriendo pestaña de Google Labs Flow automáticamente...',
          );

          await chrome.tabs.create({
            url: 'https://labs.google/fx/tools/flow',
            active: true,
          });
        }
      }
    }
  } catch (e) {
    // Silencioso en fondo
  }
}

// Iniciar polling continuo en el service worker
setInterval(checkPendingTasks, POLL_INTERVAL_MS);
checkPendingTasks();
