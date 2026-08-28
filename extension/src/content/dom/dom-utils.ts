/**
 * Utilidades para manipulación y espera en el DOM
 */

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitForElement<T extends Element = Element>(
  selector: string,
  timeoutMs = 15000,
): Promise<T | null> {
  const existing = document.querySelector<T>(selector);
  if (existing) return existing;

  return new Promise<T | null>((resolve) => {
    const observer = new MutationObserver(() => {
      const el = document.querySelector<T>(selector);

      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeoutMs);
  });
}

export function simulateClick(el: HTMLElement): void {
  const events = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];

  for (const eventName of events) {
    el.dispatchEvent(
      new MouseEvent(eventName, {
        bubbles: true,
        cancelable: true,
        view: window,
      }),
    );
  }
}

export async function imageToBase64(url: string): Promise<string> {
  // Si ya es base64
  if (url.startsWith('data:image/')) {
    return url.split(',')[1];
  }

  // Descargar vía fetch
  const resp = await fetch(url);
  const blob = await resp.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      const base64data = (reader.result as string).split(',')[1];
      resolve(base64data);
    };

    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
