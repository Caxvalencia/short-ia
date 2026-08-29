import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { Copy, LucideAngularModule, RefreshCw, Share2, X } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-metadata-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 650px; max-height: 85vh; display: flex; flex-direction: column; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.25rem; display: flex; align-items: center; gap: 8px; margin: 0;"
            >
              <lucide-icon [img]="Share2Icon" size="20"></lucide-icon>
              {{ i18n.t('metadataModal.title') }}
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Tabs Plataformas -->
          <div
            style="display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 8px;"
          >
            @for (platform of platforms; track platform) {
              <button
                class="btn-secondary"
                [style.background]="
                  activeTab === platform ? 'rgba(168, 85, 247, 0.2)' : 'transparent'
                "
                [style.color]="activeTab === platform ? 'var(--accent-1)' : 'var(--text-secondary)'"
                [style.borderColor]="activeTab === platform ? 'var(--accent-1)' : 'transparent'"
                (click)="activeTab = platform"
                style="text-transform: capitalize; padding: 6px 14px; font-weight: 600;"
              >
                {{ platform }}
              </button>
            }
          </div>

          <!-- Contenido del Tab -->
          <div
            style="flex: 1; overflow-x: hidden; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;"
          >
            @if (loading) {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                ⏳ {{ i18n.t('metadataModal.loading') }}
              </div>
            } @else if (currentDeliverable) {
              <!-- Título -->
              <div
                style="background: var(--bg-nested); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px;"
              >
                <div
                  style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;"
                >
                  <span
                    style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-secondary); font-weight: 700;"
                    >{{ i18n.t('metadataModal.titleSuggested') }}</span
                  >
                  <button
                    class="btn-secondary"
                    (click)="copyText(currentDeliverable.titulo)"
                    style="padding: 4px 10px; font-size: 0.75rem; display: flex; align-items: center; gap: 4px; border-radius: 999px;"
                  >
                    <lucide-icon [img]="CopyIcon" size="12"></lucide-icon>
                    {{ i18n.t('metadataModal.copyBtn') }}
                  </button>
                </div>
                <div style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary);">
                  {{ currentDeliverable.titulo }}
                </div>
              </div>

              <!-- Descripción -->
              <div
                style="background: var(--bg-nested); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px;"
              >
                <div
                  style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;"
                >
                  <span
                    style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-secondary); font-weight: 700;"
                    >{{ i18n.t('metadataModal.descCopy') }}</span
                  >
                  <button
                    class="btn-secondary"
                    (click)="copyText(currentDeliverable.descripcion)"
                    style="padding: 4px 10px; font-size: 0.75rem; display: flex; align-items: center; gap: 4px; border-radius: 999px;"
                  >
                    <lucide-icon [img]="CopyIcon" size="12"></lucide-icon>
                    {{ i18n.t('metadataModal.copyBtn') }}
                  </button>
                </div>
                <div
                  style="font-size: 0.88rem; color: var(--text-secondary); white-space: pre-wrap; line-height: 1.5;"
                >
                  {{ currentDeliverable.descripcion }}
                </div>
              </div>

              <!-- Tags / Hashtags -->
              @if (currentTags.length > 0) {
                <div
                  style="background: var(--bg-nested); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 14px;"
                >
                  <div
                    style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;"
                  >
                    <span
                      style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-secondary); font-weight: 700;"
                      >Etiquetas / Hashtags</span
                    >
                    <button
                      class="btn-secondary"
                      (click)="copyText(currentTags.join(', '))"
                      style="padding: 4px 10px; font-size: 0.75rem; display: flex; align-items: center; gap: 4px; border-radius: 999px;"
                    >
                      <lucide-icon [img]="CopyIcon" size="12"></lucide-icon>
                      Copiar
                    </button>
                  </div>
                  <div style="font-size: 0.85rem; color: var(--accent-2); word-break: break-all;">
                    {{ currentTags.join(', ') }}
                  </div>
                </div>
              }
            } @else {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                No se encontraron entregables generados para esta plataforma.
              </div>
            }
          </div>

          <!-- Footer Acciones -->
          <div
            style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px; display: flex; justify-content: flex-end; gap: 12px;"
          >
            <button
              class="btn-primary"
              (click)="onRegenerate()"
              [disabled]="regenerating"
              style="display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon [img]="RefreshCwIcon" size="14"></lucide-icon>
              {{ regenerating ? 'Regenerando...' : 'Regenerar Copys con IA' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class MetadataModalComponent implements OnChanges, OnDestroy {
  XIcon = X;
  CopyIcon = Copy;
  RefreshCwIcon = RefreshCw;
  Share2Icon = Share2;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() entregables: any = null;
  @Output() closeEvent = new EventEmitter<void>();

  platforms = ['youtube', 'tiktok', 'instagram', 'facebook'];
  activeTab = 'youtube';
  loading = false;
  regenerating = false;

  constructor(
    private jobService: JobService,
    public i18n: I18nService,
  ) {}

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

  get currentDeliverable() {
    const raw = this.entregables?.[this.activeTab];

    if (!raw) {
      return null;
    }

    return {
      titulo: raw.titulo || raw.title || '',
      descripcion: raw.descripcion || raw.description || raw.caption || raw.post_text || '',
    };
  }

  get currentTags(): string[] {
    const raw = this.entregables?.[this.activeTab];

    return raw?.tags || raw?.hashtags || [];
  }

  close() {
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  copyText(text: string) {
    if (text) {
      navigator.clipboard.writeText(text);
    }
  }

  onRegenerate() {
    if (!this.jobId) return;
    this.regenerating = true;
    this.jobService.regenerateMetadata(this.jobId).subscribe({
      next: (res) => {
        this.entregables = res.entregables;
        this.regenerating = false;
      },
      error: () => {
        this.regenerating = false;
      },
    });
  }
}
