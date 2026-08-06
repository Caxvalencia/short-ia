import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { AlertTriangle, CheckCircle2, Info, LucideAngularModule, X, XCircle } from 'lucide-angular';
import { Toast, ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      class="toast-container"
      style="position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; max-width: 460px; width: calc(100vw - 48px); pointer-events: none;"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="toast-item"
          [style.border-left]="'4px solid ' + getBorderColor(toast.type)"
          (mouseenter)="pauseToast(toast.id)"
          (mouseleave)="resumeToast(toast.id)"
          style="pointer-events: auto; background: rgba(20, 20, 34, 0.96); backdrop-filter: blur(14px); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 14px 16px; color: var(--text-primary); font-size: 0.89rem; line-height: 1.45; word-break: break-word; box-shadow: 0 10px 36px rgba(0, 0, 0, 0.6); display: flex; align-items: flex-start; gap: 12px; transition: transform 0.2s ease, box-shadow 0.2s ease; animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);"
        >
          <!-- Icono de Tipo -->
          <lucide-icon
            [img]="getIcon(toast.type)"
            size="20"
            [style.color]="getBorderColor(toast.type)"
            style="flex-shrink: 0; margin-top: 1px;"
          ></lucide-icon>

          <!-- Contenido del mensaje -->
          <div style="flex: 1; font-weight: 500;">
            {{ toast.message }}
          </div>

          <!-- Botón de Cerrar -->
          <button
            type="button"
            (click)="remove(toast.id)"
            title="Cerrar notificación"
            style="background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 2px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.2s, background 0.2s; flex-shrink: 0;"
            onmouseover="this.style.color='#f1f5f9'; this.style.background='rgba(255,255,255,0.1)'"
            onmouseout="this.style.color='var(--text-muted)'; this.style.background='none'"
          >
            <lucide-icon [img]="XIcon" size="16"></lucide-icon>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateY(16px) scale(0.96);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
      .toast-item:hover {
        transform: translateY(-2px);
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.7) !important;
      }
    `,
  ],
})
export class ToastContainerComponent implements OnInit, OnDestroy {
  toastService = inject(ToastService);

  CheckIcon = CheckCircle2;
  ErrorIcon = XCircle;
  WarnIcon = AlertTriangle;
  InfoIcon = Info;
  XIcon = X;

  private timers = new Map<number, ReturnType<typeof setTimeout>>();
  private hoverStates = new Set<number>();

  ngOnInit() {
    // Sincronizar temporizadores para nuevos toasts
    this.toastService.onToastAdded = (toast: Toast) => {
      this.startTimer(toast.id, toast.duration || 4500);
    };
  }

  ngOnDestroy() {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
  }

  getIcon(type: Toast['type']) {
    switch (type) {
      case 'success':
        return this.CheckIcon;
      case 'error':
        return this.ErrorIcon;
      case 'warn':
        return this.WarnIcon;
      default:
        return this.InfoIcon;
    }
  }

  getBorderColor(type: Toast['type']): string {
    switch (type) {
      case 'success':
        return '#22c55e';
      case 'error':
        return '#ef4444';
      case 'warn':
        return '#f59e0b';
      default:
        return '#38bdf8';
    }
  }

  startTimer(id: number, duration: number) {
    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
    }

    const timer = setTimeout(() => {
      if (!this.hoverStates.has(id)) {
        this.remove(id);
      }
    }, duration);

    this.timers.set(id, timer);
  }

  pauseToast(id: number) {
    this.hoverStates.add(id);

    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
      this.timers.delete(id);
    }
  }

  resumeToast(id: number) {
    this.hoverStates.delete(id);
    // Al quitar el mouse, darle 3000ms adicionales antes de cerrar
    this.startTimer(id, 3000);
  }

  remove(id: number) {
    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
      this.timers.delete(id);
    }

    this.hoverStates.delete(id);
    this.toastService.remove(id);
  }
}
