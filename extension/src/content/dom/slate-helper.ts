/**
 * Helper para interactuar con editores Slate.js (Google Flow)
 */

import { logger } from '../../shared/logger';
import { sleep } from './dom-utils';

export function findSlateEditor(): HTMLElement | null {
  // Selector principal: atributo específico de Slate.js
  const slate = document.querySelector<HTMLElement>(
    '[data-slate-editor="true"][contenteditable="true"]',
  );

  if (slate) return slate;

  // Fallback: cualquier contenteditable con role="textbox" visible
  const boxes = document.querySelectorAll<HTMLElement>('[contenteditable="true"][role="textbox"]');

  for (const el of boxes) {
    if (el.offsetParent !== null) return el;
  }

  return null;
}

export function isEditorFilled(editor: HTMLElement): boolean {
  const txt = (editor.textContent || '').trim();

  if (!txt || txt === 'What do you want to create?') {
    return false;
  }

  return txt.length > 5;
}

export async function writeToSlateEditor(editor: HTMLElement, text: string): Promise<void> {
  editor.focus();
  await sleep(200);

  logger.log('Escribiendo texto en Slate con secuencia nativa...');

  // 1. Disparar evento beforeinput que Slate escucha para sincronizar su modelo de datos
  try {
    const beforeInputEvt = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: text,
    });

    editor.dispatchEvent(beforeInputEvt);

    await sleep(200);
  } catch (e: any) {
    logger.warn('beforeinput falló:', e.message);
  }

  // 2. Si el texto no apareció en el DOM, hacer la inserción con execCommand
  if (!editor.textContent?.includes(text.substring(0, 20))) {
    try {
      document.execCommand('insertText', false, text);
    } catch (e: any) {
      logger.warn('execCommand insertText falló:', e.message);
    }
  }

  // 3. Disparar evento keydown e input para forzar a Slate y React a re-renderizar y habilitar el botón
  editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  editor.dispatchEvent(new Event('input', { bubbles: true }));

  await sleep(300);

  logger.log('✓ Texto escrito en Slate:', text.substring(0, 60) + '...');
}
