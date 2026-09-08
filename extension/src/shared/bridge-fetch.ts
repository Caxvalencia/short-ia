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
  // Si estamos en entorno de extensión con chrome.runtime (Content script aislado o background)
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    let headersObj: Record<string, string> | undefined;
    if (options?.headers) {
      try {
        headersObj = Object.fromEntries(new Headers(options.headers).entries());
      } catch {
        headersObj = options.headers as Record<string, string>;
      }
    }

    const resp = await chrome.runtime.sendMessage({
      type: 'SHORTIA_FETCH',
      url,
      options: {
        method: options?.method || 'GET',
        headers: headersObj,
        body: options?.body ? String(options.body) : undefined,
      },
    });

    if (!resp || !resp.success) {
      throw new Error(resp?.error || `Fetch failed via runtime for ${url}`);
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
  }

  // Fallback directo a fetch estándar si no hay chrome.runtime
  const resp = await fetch(url, options);
  const data = await resp.json().catch(async () => await resp.text());

  return {
    ok: resp.ok,
    status: resp.status,
    data,
    json: async () => data,
    text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
  };
}

/**
 * Descarga archivos multimedia (videos/imágenes) a través del Background Service Worker
 * para eludir restricciones de CORS (como las redirecciones 302 a googlevideo.com de Flow).
 */
export async function downloadMediaViaBridge(
  url: string,
  timeoutMs = 60000,
): Promise<{ success: boolean; base64: string; mimeType: string; error?: string }> {
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    const resp = await chrome.runtime.sendMessage({
      type: 'SHORTIA_DOWNLOAD_MEDIA',
      url,
    });

    if (resp && resp.success) {
      return resp;
    }

    throw new Error(resp?.error || `Error al descargar medio vía background: ${url}`);
  }

  // Fallback directo a fetch local
  const resp = await fetch(url, { credentials: 'same-origin' });
  if (!resp.ok) {
    throw new Error(`HTTP error ${resp.status}`);
  }

  const blob = await resp.blob();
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

  return {
    success: true,
    base64: btoa(binary),
    mimeType: blob.type || 'video/mp4',
  };
}
