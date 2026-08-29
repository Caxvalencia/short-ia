import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { AlertTriangle, Info, LucideAngularModule, Trash2, X } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()" style="z-index: 99999;">
        <div
          class="card modal-card"
          (click)="$event.stopPropagation()"
          style="width: 100%; max-width: 440px; padding: 24px; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: 0 20px 50px rgba(0,0,0,0.5); position: relative;"
        >
          <!-- Botón cerrar (X) -->
          <button
            (click)="close()"
            class="btn-secondary"
            style="position: absolute; top: 16px; right: 16px; padding: 6px; border-radius: 50%;"
          >
            <lucide-icon [img]="XIcon" size="16"></lucide-icon>
          </button>

          <!-- Ícono de Advertencia / Basura / Personalizado -->
          <div
            [style.background]="
              type === 'danger'
                ? 'rgba(239, 68, 68, 0.12)'
                : type === 'warning'
                  ? 'rgba(245, 158, 11, 0.12)'
                  : 'rgba(59, 130, 246, 0.12)'
            "
            [style.border-color]="
              type === 'danger'
                ? 'rgba(239, 68, 68, 0.3)'
                : type === 'warning'
                  ? 'rgba(245, 158, 11, 0.3)'
                  : 'rgba(59, 130, 246, 0.3)'
            "
            [style.color]="
              type === 'danger' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'
            "
            style="width: 52px; height: 52px; border-radius: 50%; border: 1px solid; display: flex; align-items: center; justify-content: center; margin-bottom: 16px;"
          >
            <lucide-icon [img]="activeIcon" size="24"></lucide-icon>
          </div>

          <!-- Título -->
          <h3
            style="font-family: var(--font-display); font-size: 1.15rem; font-weight: 700; margin: 0 0 8px; color: var(--text-primary);"
          >
            {{ title || i18n.t('common.confirmTitle') }}
          </h3>

          <!-- Mensaje -->
          <p
            style="color: var(--text-secondary); font-size: 0.88rem; line-height: 1.5; margin: 0 0 24px; max-width: 360px;"
          >
            {{ message }}
          </p>

          <!-- Botones de Acción -->
          <div style="display: flex; gap: 12px; width: 100%; justify-content: center;">
            <button
              class="btn-secondary"
              (click)="close()"
              style="flex: 1; padding: 9px 16px; font-size: 0.88rem; justify-content: center;"
            >
              {{ cancelText || i18n.t('common.cancel') }}
            </button>

            <button
              [style.background]="
                type === 'danger'
                  ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                  : type === 'warning'
                    ? 'linear-gradient(135deg, #f59e0b, #d97706)'
                    : 'var(--gradient-primary)'
              "
              style="flex: 1; color: white; border: none; padding: 9px 16px; font-size: 0.88rem; font-weight: 600; border-radius: var(--radius-sm); cursor: pointer; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25); display: flex; align-items: center; justify-content: center; gap: 6px;"
              (click)="onConfirm()"
            >
              <lucide-icon [img]="activeIcon" size="15"></lucide-icon>
              {{ confirmText || i18n.t('common.confirm') }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent implements OnChanges, OnDestroy {
  XIcon = X;

  @Input() isOpen = false;
  @Input() title = '';
  @Input() message = '';
  @Input() confirmText = '';
  @Input() cancelText = '';
  @Input() type: 'danger' | 'warning' | 'info' = 'danger';
  @Input() icon?: any;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  constructor(public i18n: I18nService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }

  get activeIcon(): any {
    if (this.icon) return this.icon;

    if (this.type === 'danger') return Trash2;
    if (this.type === 'warning') return AlertTriangle;

    return Info;
  }

  close() {
    document.body.style.overflow = '';
    this.cancel.emit();
  }

  onConfirm() {
    document.body.style.overflow = '';
    this.confirm.emit();
  }
}
