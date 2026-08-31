/**
 * Short-IA Web Bridge — Content Script Aislado (ISOLATED World)
 * Tiene acceso a chrome.runtime y actúa como puente de mensajes
 * entre el MAIN World (donde opera el DOM/React de Flow) y el Service Worker (background).
 */

window.addEventListener('message', async (event) => {
  if (event.source !== window || !event.data || event.data.type !== 'SHORTIA_API_REQUEST') {
    return;
  }

  const { requestId, url, options } = event.data;

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SHORTIA_FETCH',
      url,
      options,
    });

    window.postMessage(
      {
        type: 'SHORTIA_API_RESPONSE',
        requestId,
        ...response,
      },
      '*',
    );
  } catch (err: any) {
    window.postMessage(
      {
        type: 'SHORTIA_API_RESPONSE',
        requestId,
        success: false,
        error: err?.message || 'Error comunicando con background service worker',
      },
      '*',
    );
  }
});
