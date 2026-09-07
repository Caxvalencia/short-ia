/**
 * Helper para interactuar con editores Slate.js (Google Flow)
 */

import { logger } from '../../shared/logger';
import { sleep } from './dom-utils';

export function findSlateEditor(): HTMLElement | null {
  // 1. Selector de ProseMirror (nuevo Google Flow en Angular/Wiz)
  const proseMirror = document.querySelector<HTMLElement>(
    'flow-rich-text-editor .ProseMirror, .prosemirror-editor .ProseMirror, .prompt-input .ProseMirror, div.ProseMirror[contenteditable="true"]',
  );

  if (proseMirror && proseMirror.offsetParent !== null) {
    return proseMirror;
  }

  // 2. Selector clásico de Slate.js (labs.google/fx/tools/flow)
  const slate = document.querySelector<HTMLElement>(
    '[data-slate-editor="true"][contenteditable="true"]',
  );

  if (slate && slate.offsetParent !== null) return slate;

  // 3. Fallback en componentes del prompt box de Flow
  const flowBox = document.querySelector<HTMLElement>(
    'flow-base-prompt-box [contenteditable="true"], .prompt-box-content [contenteditable="true"], .base-prompt-box [contenteditable="true"]',
  );

  if (flowBox && flowBox.offsetParent !== null) {
    return flowBox;
  }

  // 4. Fallback: cualquier contenteditable visible fuera del overlay
  const boxes = document.querySelectorAll<HTMLElement>('[contenteditable="true"]');

  for (const el of boxes) {
    if (el.offsetParent !== null && !el.closest('#shortia-bridge-overlay')) {
      return el;
    }
  }

  return null;
}

export function isEditorFilled(editor: HTMLElement): boolean {
  // Limpiar placeholders conocidos
  const clone = editor.cloneNode(true) as HTMLElement;
  const placeholder = clone.querySelector('.prosemirror-placeholder, [data-slate-placeholder="true"]');
  if (placeholder) placeholder.remove();

  const txt = (clone.textContent || '').trim();

  if (!txt || txt === 'What do you want to create?') {
    return false;
  }

  return txt.length > 3;
}

export async function writeToSlateEditor(editor: HTMLElement, text: string): Promise<void> {
  editor.focus();
  await sleep(150);

  logger.log('Escribiendo texto en editor (ProseMirror / Slate)...');

  // Posicionar cursor dentro del editor
  try {
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      const p = editor.querySelector('p') || editor;
      range.selectNodeContents(p);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  } catch {}

  // 1. Disparar evento beforeinput que ProseMirror y Slate escuchan nativamente
  let inputHandled = false;
  try {
    const beforeInputEvt = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      composed: true,
      inputType: 'insertText',
      data: text,
    });

    inputHandled = !editor.dispatchEvent(beforeInputEvt);
    await sleep(150);
  } catch (e: any) {
    logger.warn('beforeinput falló:', e.message);
  }

  // 2. Si el texto no apareció en el DOM, usar execCommand
  const currentContent = (editor.textContent || '').replace('What do you want to create?', '').trim();
  if (!currentContent.includes(text.substring(0, 15))) {
    try {
      document.execCommand('selectAll', false, undefined);
      document.execCommand('insertText', false, text);
      await sleep(100);
    } catch (e: any) {
      logger.warn('execCommand insertText falló:', e.message);
    }
  }

  // 3. Fallback directo en nodos DOM si ProseMirror mantiene el placeholder
  const verifyContent = (editor.textContent || '').replace('What do you want to create?', '').trim();
  if (!verifyContent.includes(text.substring(0, 15))) {
    const placeholder = editor.querySelector('.prosemirror-placeholder');
    if (placeholder) {
      placeholder.remove();
    }

    let p = editor.querySelector('p');
    if (!p) {
      p = document.createElement('p');
      editor.appendChild(p);
    }
    p.textContent = text;
  }

  // 4. Disparar eventos nativos para sincronizar Angular/Material y habilitar el botón de envío
  editor.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  editor.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  editor.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, composed: true }));
  editor.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true, composed: true }));

  await sleep(250);
  logger.log('✓ Texto escrito en editor:', text.substring(0, 60) + '...');
}
