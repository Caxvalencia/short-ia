import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'warn';
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);
  private counter = 0;
  public onToastAdded?: (toast: Toast) => void;

  show(message: string, type: Toast['type'] = 'info', duration = 5000) {
    const id = ++this.counter;
    const toast: Toast = { id, message, type, duration };
    this.toasts.update((list) => [...list, toast]);

    if (this.onToastAdded) {
      this.onToastAdded(toast);
    }
  }

  success(msg: string, duration = 4000) {
    this.show(msg, 'success', duration);
  }

  error(msg: string, duration = 7000) {
    // Los errores tienen mayor duración por defecto (7s) para facilitar su lectura
    this.show(msg, 'error', duration);
  }

  info(msg: string, duration = 4000) {
    this.show(msg, 'info', duration);
  }

  warn(msg: string, duration = 5000) {
    this.show(msg, 'warn', duration);
  }

  remove(id: number) {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
