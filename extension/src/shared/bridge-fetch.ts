/**
 * Puente de fetch seguro para comunicación con localhost desde el Content Script
 * Se comunica con el Service Worker (background) a través del script aislado
 * para evadir restricciones de CORS y Private Network Access (PNA) de Chrome.
 */

export interface BridgeFetchResponse<T = any> {
  ok: boolean;
  status: number;
  data: T;
  json: () => Promise<T>;
  text: () => Promise<string>;
}

export async function bridgeFetch<T = any>(
  url: string,
  options?: RequestInit,
  timeoutMs = 5000,
): Promise<BridgeFetchResponse<T>> {
  // Si estamos directamente en un entorno con chrome.runtime (como service worker o script aislado)
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    try {
      const resp = await chrome.runtime.sendMessage({
        type: 'SHORTIA_FETCH',
        url,
        options: {
          method: options?.method || 'GET',
          headers: options?.headers
            ? Object.fromEntries(new Headers(options.headers).entries())
            : undefined,
          body: options?.body ? String(options.body) : undefined,
        },
      });

      if (!resp || !resp.success) {
        throw new Error(resp?.error || 'Fetch failed via runtime');
      }

      const status = resp.status ?? 200;
      const ok = resp.ok ?? (status >= 200 && status < 300);
      const data = resp.data;

      return {
        ok,
        status,
        data,
        json: async () => data,
        text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
      };
    } catch {
      // Fallback a postMessage si runtime falla
    }
  }

  // Si estamos en el MAIN world (sin acceso a chrome.runtime), usamos window.postMessage
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', handler);
      reject(new Error(`Timeout en bridgeFetch para ${url}`));
    }, timeoutMs);

    const handler = (event: MessageEvent) => {
      if (
        event.source !== window ||
        !event.data ||
        event.data.type !== 'SHORTIA_API_RESPONSE' ||
        event.data.requestId !== requestId
      ) {
        return;
      }

      clearTimeout(timer);
      window.removeEventListener('message', handler);

      if (!event.data.success) {
        reject(new Error(event.data.error || 'Network error'));
        return;
      }

      const status = event.data.status ?? 200;
      const ok = event.data.ok ?? (status >= 200 && status < 300);
      const data = event.data.data;

      resolve({
        ok,
        status,
        data,
        json: async () => data,
        text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
      });
    };

    window.addEventListener('message', handler);

    let headersObj: Record<string, string> | undefined;
    if (options?.headers) {
      try {
        headersObj = Object.fromEntries(new Headers(options.headers).entries());
      } catch {
        headersObj = options.headers as Record<string, string>;
      }
    }

    window.postMessage(
      {
        type: 'SHORTIA_API_REQUEST',
        requestId,
        url,
        options: {
          method: options?.method || 'GET',
          headers: headersObj,
          body: options?.body ? String(options.body) : undefined,
        },
      },
      '*',
    );
  });
}

/**
 * Descarga archivos multimedia (videos/imágenes) a través del Background Service Worker
 * para eludir restricciones de CORS (como las redirecciones 302 a googlevideo.com de Flow).
 */
export async function downloadMediaViaBridge(
  url: string,
  timeoutMs = 60000,
): Promise<{ success: boolean; base64: string; mimeType: string; error?: string }> {
  // 1. Si estamos directamente en un entorno con chrome.runtime
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    try {
      const resp = await chrome.runtime.sendMessage({
        type: 'SHORTIA_DOWNLOAD_MEDIA',
        url,
      });

      if (resp && resp.success) {
        return resp;
      }
    } catch {
      // Continuar al fallback postMessage
    }
  }

  // 2. Si estamos en el MAIN world, usar postMessage hacia isolated.js
  const requestId = `media_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', handler);
      resolve({
        success: false,
        base64: '',
        mimeType: '',
        error: `Timeout al descargar medio desde background: ${url}`,
      });
    }, timeoutMs);

    const handler = (event: MessageEvent) => {
      if (
        event.source !== window ||
        !event.data ||
        event.data.type !== 'SHORTIA_DOWNLOAD_MEDIA_RESPONSE' ||
        event.data.requestId !== requestId
      ) {
        return;
      }

      clearTimeout(timer);
      window.removeEventListener('message', handler);

      resolve(event.data);
    };

    window.addEventListener('message', handler);

    window.postMessage(
      {
        type: 'SHORTIA_DOWNLOAD_MEDIA_REQUEST',
        requestId,
        url,
      },
      '*',
    );
  });
}
