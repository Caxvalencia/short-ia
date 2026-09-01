import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { Provider } from '@short-ia/shared';
import {
  ExternalLink,
  HelpCircle,
  Key,
  Lightbulb,
  LucideAngularModule,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { HelpGuide, HelpStep, getHelpGuides } from './config-help-modal.config';

export type { HelpGuide, HelpStep };

@Component({
  selector: 'app-config-help-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (showModal && guide) {
      <div class="modal-overlay" (click)="close()" style="z-index: 99999;">
        <div class="card modal-card" (click)="$event.stopPropagation()">
          <!-- Header modal con degradado dinámico (Fijo) -->
          <div
            style="flex-shrink: 0; display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--border);"
          >
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <lucide-icon
                  [img]="HelpCircleIcon"
                  size="20"
                  [style.color]="guide.accentColor"
                ></lucide-icon>

                <h3
                  [style.color]="guide.accentColor"
                  style="margin:0; font-size: 1.25rem; font-weight: 700; font-family: var(--font-display); line-height: 1.3;"
                >
                  {{ guide.title }}
                </h3>
              </div>

              <p style="font-size: 0.83rem; color: var(--text-muted); margin: 0; line-height: 1.4;">
                {{ guide.subtitle }}
              </p>
            </div>

            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%; flex-shrink: 0;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Cuerpo Con Scroll Interno -->
          <div
            style="flex: 1; overflow-y: auto; padding-right: 6px; display: flex; flex-direction: column; gap: 16px;"
          >
            <!-- DIAGRAMA VISUAL DEL MODO HÍBRIDO EN SVG -->
            @if (guide.key === 'hybrid') {
              <div class="hybrid-diagram-card">
                <div class="diagram-header">
                  <lucide-icon [img]="SparklesIcon" size="14" style="color: #a855f7;"></lucide-icon>
                  <span>{{ i18n.t('helpModal.diagramTitle') }}</span>
                </div>

                <svg
                  class="hybrid-svg-diagram"
                  viewBox="0 0 540 370"
                  width="100%"
                  height="auto"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <!-- Degradados para badges de nodos -->
                    <linearGradient id="grad-node-1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#6366f1" />
                      <stop offset="100%" stop-color="#8b5cf6" />
                    </linearGradient>

                    <linearGradient id="grad-node-2" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#a855f7" />
                      <stop offset="100%" stop-color="#3b82f6" />
                    </linearGradient>

                    <linearGradient id="grad-node-3" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#f59e0b" />
                      <stop offset="100%" stop-color="#ef4444" />
                    </linearGradient>

                    <linearGradient id="grad-node-4" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#10b981" />
                      <stop offset="100%" stop-color="#06b6d4" />
                    </linearGradient>

                    <!-- Marcadores de flechas -->
                    <marker
                      id="arrow-purple"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#a855f7" />
                    </marker>
                    <marker
                      id="arrow-blue"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b82f6" />
                    </marker>
                    <marker
                      id="arrow-pink"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#ec4899" />
                    </marker>
                    <marker
                      id="arrow-green"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10b981" />
                    </marker>
                  </defs>

                  <!-- LÍNEAS CONECTORAS SVG -->
                  <!-- Conector 1 -> 2 -->
                  <path
                    d="M 270 54 L 270 78"
                    stroke="#a855f7"
                    stroke-width="2"
                    stroke-dasharray="3 3"
                    marker-end="url(#arrow-purple)"
                    fill="none"
                  />

                  <!-- Conectores Bifurcación 2 -> Ramas -->
                  <path
                    d="M 230 120 C 230 138, 95 136, 95 154"
                    stroke="#3b82f6"
                    stroke-width="2"
                    marker-end="url(#arrow-blue)"
                    fill="none"
                  />
                  <path
                    d="M 270 120 L 270 154"
                    stroke="#ec4899"
                    stroke-width="2"
                    marker-end="url(#arrow-pink)"
                    fill="none"
                  />
                  <path
                    d="M 310 120 C 310 138, 445 136, 445 154"
                    stroke="#10b981"
                    stroke-width="2"
                    marker-end="url(#arrow-green)"
                    fill="none"
                  />

                  <!-- Conectores Convergencia Ramas -> 3 -->
                  <path
                    d="M 95 214 C 95 232, 235 232, 245 246"
                    stroke="#3b82f6"
                    stroke-width="1.8"
                    stroke-dasharray="2 2"
                    fill="none"
                  />
                  <path
                    d="M 270 214 L 270 246"
                    stroke="#ec4899"
                    stroke-width="1.8"
                    stroke-dasharray="2 2"
                    fill="none"
                  />
                  <path
                    d="M 445 214 C 445 232, 305 232, 295 246"
                    stroke="#10b981"
                    stroke-width="1.8"
                    stroke-dasharray="2 2"
                    fill="none"
                  />

                  <!-- Conector 3 -> 4 -->
                  <path
                    d="M 270 292 L 270 312"
                    stroke="#a855f7"
                    stroke-width="2"
                    marker-end="url(#arrow-purple)"
                    fill="none"
                  />

                  <!-- NODOS Y TARJETAS SVG -->
                  <!-- NODO 1: Escena del Guión -->
                  <g class="svg-node">
                    <rect x="130" y="10" width="280" height="44" rx="10" class="svg-card-bg" />
                    <circle cx="152" cy="32" r="11" fill="url(#grad-node-1)" />
                    <text x="152" y="36" text-anchor="middle" class="svg-badge-text">1</text>
                    <text x="172" y="27" class="svg-title-text">
                      {{ i18n.t('helpModal.stepInput') }}
                    </text>
                    <text x="172" y="42" class="svg-desc-text">
                      {{ i18n.t('helpModal.stepInputDesc') }}
                    </text>
                  </g>

                  <!-- NODO 2: Clasificador IA -->
                  <g class="svg-node">
                    <rect x="150" y="78" width="240" height="42" rx="10" class="svg-card-bg" />
                    <circle cx="172" cy="99" r="11" fill="url(#grad-node-2)" />
                    <text x="172" y="103" text-anchor="middle" class="svg-badge-text">2</text>
                    <text x="192" y="104" class="svg-title-text">
                      {{ i18n.t('helpModal.stepClassifier') }}
                    </text>
                  </g>

                  <!-- RAMA 1: Espacio -->
                  <g class="svg-node">
                    <rect
                      x="15"
                      y="154"
                      width="160"
                      height="60"
                      rx="9"
                      class="svg-branch-space-bg"
                    />
                    <text x="25" y="176" class="svg-branch-tag">
                      🌌 {{ i18n.t('helpModal.branchSpace') }}
                    </text>
                    <text x="25" y="196" class="svg-branch-dest">
                      🚀 {{ i18n.t('helpModal.branchSpaceDest') }}
                    </text>
                  </g>

                  <!-- RAMA 2: Fantasía -->
                  <g class="svg-node">
                    <rect
                      x="190"
                      y="154"
                      width="160"
                      height="60"
                      rx="9"
                      class="svg-branch-fantasy-bg"
                    />
                    <text x="200" y="176" class="svg-branch-tag">
                      🎨 {{ i18n.t('helpModal.branchFantasy') }}
                    </text>
                    <text x="200" y="196" class="svg-branch-dest">
                      ✨ {{ i18n.t('helpModal.branchFantasyDest') }}
                    </text>
                  </g>

                  <!-- RAMA 3: Mundo Real -->
                  <g class="svg-node">
                    <rect
                      x="365"
                      y="154"
                      width="160"
                      height="60"
                      rx="9"
                      class="svg-branch-real-bg"
                    />
                    <text x="375" y="176" class="svg-branch-tag">
                      📽️ {{ i18n.t('helpModal.branchReal') }}
                    </text>
                    <text x="375" y="196" class="svg-branch-dest">
                      📹 {{ i18n.t('helpModal.branchRealDest') }}
                    </text>
                  </g>

                  <!-- NODO 3: Filtro Anti-Estancamiento -->
                  <g class="svg-node">
                    <rect x="70" y="248" width="400" height="44" rx="10" class="svg-card-bg" />
                    <circle cx="92" cy="270" r="11" fill="url(#grad-node-3)" />
                    <text x="92" y="274" text-anchor="middle" class="svg-badge-text">3</text>
                    <text x="112" y="265" class="svg-title-text">
                      {{ i18n.t('helpModal.stepRule') }}
                    </text>
                    <text x="112" y="280" class="svg-desc-text">
                      {{ i18n.t('helpModal.stepRuleDesc') }}
                    </text>
                  </g>

                  <!-- NODO 4: B-Roll 9:16 Final -->
                  <g class="svg-node">
                    <rect x="120" y="312" width="300" height="44" rx="10" class="svg-card-bg" />
                    <circle cx="142" cy="334" r="11" fill="url(#grad-node-4)" />
                    <text x="142" y="338" text-anchor="middle" class="svg-badge-text">4</text>
                    <text x="162" y="329" class="svg-title-text">
                      {{ i18n.t('helpModal.stepOutput') }}
                    </text>
                    <text x="162" y="344" class="svg-desc-text">
                      {{ i18n.t('helpModal.stepOutputDesc') }}
                    </text>
                  </g>
                </svg>
              </div>
            }

            <!-- Pasos de ayuda -->
            <div style="display: flex; flex-direction: column; gap: 16px;">
              @for (step of guide.steps; track step.number) {
                <div style="display: flex; gap: 14px; align-items: flex-start;">
                  <!-- Número de paso en círculo -->
                  <div
                    [style.background]="guide.colorGradient"
                    style="color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; box-shadow: 0 4px 12px rgba(0,0,0,0.25);"
                  >
                    {{ step.number }}
                  </div>

                  <div style="flex: 1;">
                    <div
                      style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                    >
                      {{ step.title }}
                    </div>

                    <div
                      style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.5; white-space: pre-line;"
                    >
                      {{ step.desc }}
                    </div>

                    @if (step.link) {
                      <a [href]="step.link.url" target="_blank" class="help-link-pill">
                        {{ step.link.label }}
                        <lucide-icon [img]="ExternalLinkIcon" size="12"></lucide-icon>
                      </a>
                    }

                    @if (step.code) {
                      <code class="help-code-block">{{ step.code }}</code>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Nota informativa opcional -->
            @if (guide.note) {
              <div
                style="margin-top: 4px; padding: 12px 16px; background: rgba(168,85,247,0.08); border: 1px solid rgba(168,85,247,0.25); border-radius: 10px; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.6; display: flex; align-items: flex-start; gap: 8px;"
              >
                <lucide-icon
                  [img]="LightbulbIcon"
                  size="16"
                  style="color: #a855f7; flex-shrink: 0; margin-top: 2px;"
                ></lucide-icon>
                <span>
                  <strong style="color: var(--text-primary);"
                    >{{ i18n.t('helpModal.importantNote') }}:</strong
                  >
                  {{ guide.note }}
                </span>
              </div>
            }
          </div>

          <!-- Footer con botones (Fijo) -->
          <div
            style="flex-shrink: 0; margin-top: 22px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 14px;"
          >
            @if (guide.externalUrl) {
              <a
                [href]="guide.externalUrl"
                target="_blank"
                class="btn-secondary"
                style="font-size: 0.83rem; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px;"
              >
                {{ guide.externalUrlLabel || i18n.t('helpModal.openOfficialPanel') }}
                <lucide-icon [img]="ExternalLinkIcon" size="13"></lucide-icon>
              </a>
            } @else {
              <div></div>
            }

            <div style="display: flex; gap: 8px;">
              @if (guide.actionText) {
                <button
                  (click)="onAction()"
                  class="btn-secondary"
                  style="font-size: 0.85rem; display: flex; align-items: center; gap: 6px;"
                >
                  <lucide-icon [img]="RefreshCwIcon" size="13"></lucide-icon>
                  {{ guide.actionText }}
                </button>
              }
              <button
                (click)="close()"
                class="btn-primary"
                style="font-size: 0.85rem; width: auto; margin: 0; padding: 8px 18px;"
              >
                {{ i18n.t('helpModal.understoodBtn') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-card {
        width: 100%;
        max-width: 640px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        background: var(--bg-modal, #181829);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 24px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
        overflow: hidden;
      }

      :host-context([data-theme='light']) .help-code-block {
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #0284c7;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
      }

      :host-context([data-theme='dark']) .help-code-block {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--border);
        color: #38bdf8;
      }

      .help-link-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
        font-size: 0.82rem;
        font-weight: 600;
        text-decoration: none;
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 8px;
        padding: 6px 12px;
        background: rgba(56, 189, 248, 0.12);
        color: #38bdf8 !important;
        transition: all 0.2s ease;
      }

      .help-link-pill:hover {
        background: rgba(56, 189, 248, 0.24);
        border-color: #38bdf8;
        transform: translateY(-1px);
        color: #7dd3fc !important;
      }

      :host-context([data-theme='light']) .help-link-pill {
        color: #0284c7 !important;
        background: rgba(2, 132, 199, 0.08);
        border: 1px solid rgba(2, 132, 199, 0.25);
      }

      :host-context([data-theme='light']) .help-link-pill:hover {
        background: rgba(2, 132, 199, 0.16);
        border-color: #0284c7;
        color: #0369a1 !important;
      }

      :host-context([data-theme='dark']) .help-link-pill {
        color: #38bdf8 !important;
        background: rgba(56, 189, 248, 0.12);
        border: 1px solid rgba(56, 189, 248, 0.35);
      }

      :host-context([data-theme='dark']) .help-link-pill:hover {
        background: rgba(56, 189, 248, 0.24);
        border-color: #38bdf8;
        color: #7dd3fc !important;
      }

      /* Diagrama Vectorial SVG del Modo Híbrido */
      .hybrid-diagram-card {
        background: rgba(168, 85, 247, 0.04);
        border: 1px solid rgba(168, 85, 247, 0.22);
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 6px;
      }

      :host-context([data-theme='light']) .hybrid-diagram-card {
        background: #faf5ff;
        border-color: #e9d5ff;
      }

      .diagram-header {
        font-size: 0.76rem;
        font-weight: 700;
        color: #a855f7;
        display: flex;
        align-items: center;
        gap: 6px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 10px;
      }

      .hybrid-svg-diagram {
        width: 100%;
        height: auto;
        display: block;
        overflow: visible;
      }

      .svg-card-bg {
        fill: rgba(255, 255, 255, 0.03);
        stroke: var(--border);
        stroke-width: 1.2;
        transition: all 0.2s ease;
      }

      :host-context([data-theme='light']) .svg-card-bg {
        fill: #ffffff;
        stroke: #e2e8f0;
      }

      .svg-badge-text {
        font-size: 11px;
        font-weight: 700;
        fill: #ffffff;
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      .svg-title-text {
        font-size: 12px;
        font-weight: 600;
        fill: var(--text-primary);
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      :host-context([data-theme='light']) .svg-title-text {
        fill: #0f172a;
      }

      .svg-desc-text {
        font-size: 10px;
        fill: var(--text-muted);
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      :host-context([data-theme='light']) .svg-desc-text {
        fill: #64748b;
      }

      .svg-branch-space-bg {
        fill: rgba(59, 130, 246, 0.08);
        stroke: rgba(59, 130, 246, 0.35);
        stroke-width: 1.2;
      }

      .svg-branch-fantasy-bg {
        fill: rgba(168, 85, 247, 0.08);
        stroke: rgba(168, 85, 247, 0.35);
        stroke-width: 1.2;
      }

      .svg-branch-real-bg {
        fill: rgba(16, 185, 129, 0.08);
        stroke: rgba(16, 185, 129, 0.35);
        stroke-width: 1.2;
      }

      :host-context([data-theme='light']) .svg-branch-space-bg {
        fill: #eff6ff;
        stroke: #bfdbfe;
      }

      :host-context([data-theme='light']) .svg-branch-fantasy-bg {
        fill: #fbf5ff;
        stroke: #e9d5ff;
      }

      :host-context([data-theme='light']) .svg-branch-real-bg {
        fill: #f0fdf4;
        stroke: #bbf7d0;
      }

      .svg-branch-tag {
        font-size: 11px;
        font-weight: 700;
        fill: var(--text-primary);
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      :host-context([data-theme='light']) .svg-branch-tag {
        fill: #0f172a;
      }

      .svg-branch-dest {
        font-size: 10px;
        fill: var(--text-secondary);
        font-family:
          system-ui,
          -apple-system,
          sans-serif;
      }

      :host-context([data-theme='light']) .svg-branch-dest {
        fill: #475569;
      }
    `,
  ],
})
export class ConfigHelpModalComponent implements OnChanges, OnDestroy {
  i18n = inject(I18nService);

  HelpCircleIcon = HelpCircle;
  XIcon = X;
  ExternalLinkIcon = ExternalLink;
  LightbulbIcon = Lightbulb;
  RefreshCwIcon = RefreshCw;
  KeyIcon = Key;
  SparklesIcon = Sparkles;

  @Input() guideKey: Provider | string | null = null;
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() closeModal = new EventEmitter<void>();
  @Output() actionEvent = new EventEmitter<string>();

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] || changes['guideKey']) {
      if (this.showModal) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }

  get guide(): HelpGuide | null {
    if (!this.guideKey) {
      return null;
    }

    const guides = getHelpGuides(this.i18n.currentLanguage());

    return guides[this.guideKey] || null;
  }

  get showModal(): boolean {
    return this.isOpen && !!this.guideKey && !!this.guide;
  }

  close() {
    document.body.style.overflow = '';
    this.closeEvent.emit();
    this.closeModal.emit();
  }

  onAction() {
    if (this.guideKey) {
      this.actionEvent.emit(this.guideKey);
    }
  }
}
