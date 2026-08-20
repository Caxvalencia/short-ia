/**
 * Helper para copiar texto al portapapeles de manera resiliente.
 * Compatible con Node/Electron/Navegador:
 *  1. IPC nativo de Electron (prioridad máxima para evitar bloqueos por pérdida de foco)
 *  2. Clipboard API estándar (navigator.clipboard)
 *  3. Fallback en DOM con textarea y document.execCommand
 *
 * @param text Texto a copiar al portapapeles
 * @returns Promise<boolean> true si se copió con éxito
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) {
    return false;
  }

  const globalScope = typeof globalThis !== 'undefined' ? (globalThis as any) : undefined;

  if (!globalScope) {
    return false;
  }

  // 1. Intentar a través del canal IPC nativo de Electron (evita problemas de foco en macOS/Windows tras biometría)
  try {
    const electron = globalScope.window?.electronAPI || globalScope.electronAPI;

    if (electron && typeof electron.copyToClipboard === 'function') {
      const res = await electron.copyToClipboard(text);

      if (res && res.success !== false) {
        return true;
      }
    }
  } catch {
    // Continuar al siguiente fallback
  }

  // 2. Intentar a través de la Clipboard API estándar del navegador
  try {
    const navigatorObj = globalScope.navigator;

    if (navigatorObj?.clipboard && typeof navigatorObj.clipboard.writeText === 'function') {
      await navigatorObj.clipboard.writeText(text);

      return true;
    }
  } catch {
    // Continuar al siguiente fallback
  }

  // 3. Fallback de manipulación del DOM (document.execCommand)
  try {
    const documentObj = globalScope.document;

    if (documentObj && typeof documentObj.createElement === 'function') {
      const textarea = documentObj.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      textarea.setAttribute('readonly', '');
      documentObj.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const success = documentObj.execCommand('copy');
      documentObj.body.removeChild(textarea);

      if (success) {
        return true;
      }
    }
  } catch {
    // Error al ejecutar execCommand
  }

  return false;
}
