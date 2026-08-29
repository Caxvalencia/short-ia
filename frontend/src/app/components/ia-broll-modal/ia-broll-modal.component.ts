import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Puzzle, Sparkles, X } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-ia-broll-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 560px; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.15rem; background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0;"
            >
              🤖 {{ i18n.t('iaBroll.title') }}
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Selector de Proveedor -->
          <div style="margin-bottom: 16px;">
            <label
              style="font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; display: block; margin-bottom: 8px;"
            >
              {{ i18n.t('iaBroll.engineLabel') }}
            </label>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <!-- Opción Gemini -->
              <button
                (click)="selectedProvider = 'gemini'"
                [style.border]="
                  selectedProvider === 'gemini' ? '2px solid #a855f7' : '1px solid var(--border)'
                "
                [style.background]="
                  selectedProvider === 'gemini' ? 'rgba(168,85,247,0.12)' : 'rgba(255,255,255,0.03)'
                "
                style="padding: 12px 14px; border-radius: 10px; cursor: pointer; text-align: left; transition: all 0.2s; color: var(--text-primary);"
              >
                <div
                  style="font-size: 0.9rem; font-weight: 600; margin-bottom: 3px; display: flex; align-items: center; gap: 6px;"
                >
                  <lucide-icon [img]="SparklesIcon" size="14" style="color: #a855f7;"></lucide-icon>
                  Gemini Image
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">
                  {{ i18n.t('iaBroll.geminiSub') }}
                </div>
              </button>

              <!-- Opción Google Flow (Chrome Ext) -->
              <button
                (click)="selectedProvider = 'google-flow'"
                [style.border]="
                  selectedProvider === 'google-flow'
                    ? '2px solid #06b6d4'
                    : '1px solid var(--border)'
                "
                [style.background]="
                  selectedProvider === 'google-flow'
                    ? 'rgba(6,182,212,0.10)'
                    : 'rgba(255,255,255,0.03)'
                "
                style="padding: 12px 14px; border-radius: 10px; cursor: pointer; text-align: left; transition: all 0.2s; color: var(--text-primary); position: relative;"
              >
                <div
                  style="font-size: 0.9rem; font-weight: 600; margin-bottom: 3px; display: flex; align-items: center; gap: 6px;"
                >
                  <lucide-icon [img]="PuzzleIcon" size="14" style="color: #06b6d4;"></lucide-icon>
                  Google Flow
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">
                  {{ i18n.t('iaBroll.flowSub') }}
                </div>

                <!-- Badge de estado -->
                <span
                  [style.background]="
                    flowBridgeOnline ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'
                  "
                  [style.color]="flowBridgeOnline ? '#22c55e' : '#ef4444'"
                  [style.border]="
                    flowBridgeOnline
                      ? '1px solid rgba(34,197,94,0.3)'
                      : '1px solid rgba(239,68,68,0.3)'
                  "
                  style="position: absolute; top: 8px; right: 8px; font-size: 0.65rem; font-weight: 700; padding: 2px 6px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px;"
                >
                  {{ flowBridgeOnline ? 'Online' : 'Offline' }}
                </span>
              </button>
            </div>

            <!-- Aviso cuando Flow está offline y está seleccionado -->
            @if (selectedProvider === 'google-flow' && !flowBridgeOnline) {
              <div
                style="margin-top: 10px; padding: 10px 14px; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 8px; font-size: 0.8rem; color: #ef4444;"
              >
                ⚠️ La extensión de Chrome no está conectada. Abre una pestaña de
                <a
                  href="https://labs.google/fx/tools/image-fx"
                  target="_blank"
                  style="color: #06b6d4; text-decoration: underline;"
                  >Google ImageFX</a
                >
                con la extensión instalada.
              </div>
            }
          </div>

          <!-- Prompt -->
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <label style="font-size: 0.82rem; color: var(--text-secondary); font-weight: 600;">
              {{ i18n.t('iaBroll.promptLabel') }}
            </label>
            <textarea
              [(ngModel)]="prompt"
              name="prompt"
              rows="4"
              class="form-textarea"
              style="resize: vertical;"
              [placeholder]="i18n.t('iaBroll.promptPlaceholder')"
            ></textarea>
          </div>

          <!-- Footer -->
          <div
            style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;"
          >
            <button class="btn-secondary" (click)="close()">{{ i18n.t('common.cancel') }}</button>
            <button
              class="btn-primary"
              (click)="submit()"
              [disabled]="generating || (selectedProvider === 'google-flow' && !flowBridgeOnline)"
              [style.background]="
                selectedProvider === 'google-flow'
                  ? 'linear-gradient(135deg, #0891b2, #06b6d4)'
                  : ''
              "
              style="display: flex; align-items: center; gap: 6px; width: auto; margin: 0;"
            >
              @if (selectedProvider === 'google-flow') {
                <lucide-icon [img]="PuzzleIcon" size="14"></lucide-icon>
              } @else {
                <lucide-icon [img]="SparklesIcon" size="14"></lucide-icon>
              }
              {{ generating ? i18n.t('iaBroll.generating') : i18n.t('iaBroll.generateBtn') }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class IaBrollModalComponent implements OnChanges, OnDestroy {
  XIcon = X;
  SparklesIcon = Sparkles;
  PuzzleIcon = Puzzle;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() sceneId: number | null = null;
  @Input() defaultPrompt = '';
  @Input() brollIndex?: number | null = null;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() generated = new EventEmitter<void>();

  prompt = '';
  generating = false;
  selectedProvider: 'gemini' | 'google-flow' = 'gemini';
  flowBridgeOnline = false;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    private http: HttpClient,
    public i18n: I18nService,
  ) {}

  ngOnChanges(changes?: SimpleChanges) {
    if (changes && changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    } else if (this.isOpen) {
      document.body.style.overflow = 'hidden';
    }

    if (this.isOpen && this.defaultPrompt) {
      this.prompt = this.defaultPrompt;
    }

    if (this.isOpen) {
      this.checkFlowBridge();
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }

  checkFlowBridge() {
    this.http.get<any>('/api/flow-bridge/status').subscribe({
      next: (res) => {
        this.flowBridgeOnline = res.extensionOnline ?? false;
      },
      error: () => {
        this.flowBridgeOnline = false;
      },
    });
  }

  close() {
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  submit() {
    if (!this.jobId || this.sceneId === null || !this.prompt.trim()) return;

    this.generating = true;
    this.jobService
      .regenerateBrollIa(
        this.jobId,
        this.sceneId,
        this.prompt,
        this.selectedProvider,
        this.brollIndex !== null && this.brollIndex !== undefined ? this.brollIndex : undefined,
      )
      .subscribe({
        next: () => {
          const providerLabel = this.selectedProvider === 'google-flow' ? 'Google Flow' : 'Gemini';

          this.toast.success(this.i18n.t('iaBroll.generatedSuccess', { provider: providerLabel }));

          this.generated.emit();
          this.close();
          this.generating = false;
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('iaBroll.generateError'));
          this.generating = false;
        },
      });
  }
}
