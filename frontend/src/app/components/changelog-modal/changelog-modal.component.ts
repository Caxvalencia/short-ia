import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, inject, Input, Output } from '@angular/core';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Layers,
  LucideAngularModule,
  Rocket,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-angular';
import { ChangelogRelease } from '../../models/changelog.models';
import { I18nService } from '../../services/i18n.service';
import { VersionChangelogService } from '../../services/version-changelog.service';

@Component({
  selector: 'app-changelog-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="changelog-overlay" (click)="close()">
        <div class="changelog-card" (click)="$event.stopPropagation()">
          <!-- Header Modal -->
          <div class="modal-header">
            <div class="header-left">
              <div class="header-badge-icon">
                <lucide-icon [img]="SparklesIcon" size="20"></lucide-icon>
              </div>

              <div>
                <div class="title-row">
                  <h2 class="modal-title">{{ i18n.t('changelog.title') }}</h2>

                  <span class="version-pill">
                    v{{ currentRelease.version }}

                    @if (currentRelease.isLatest) {
                      <span class="latest-tag">{{ i18n.t('changelog.latestBadge') }}</span>
                    }
                  </span>
                </div>

                <p class="modal-subtitle">{{ i18n.t('changelog.subtitle') }}</p>
              </div>
            </div>

            <button
              type="button"
              class="btn-close tooltip-bottom-left"
              (click)="close()"
              [attr.data-tooltip]="i18n.t('common.close')"
              aria-label="Cerrar modal"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Selector de Versiones Históricas -->
          <div class="version-selector-bar">
            <span class="selector-label">
              <lucide-icon [img]="LayersIcon" size="14"></lucide-icon>
              {{ i18n.t('changelog.allReleases') }}:
            </span>

            <div class="versions-pills-list">
              @for (rel of releases; track rel.version) {
                <button
                  class="ver-tab"
                  [class.active]="rel.version === currentRelease.version"
                  (click)="selectVersion(rel.version)"
                >
                  v{{ rel.version }}
                  @if (rel.isLatest) {
                    <span class="dot-latest"></span>
                  }
                </button>
              }
            </div>
          </div>

          <!-- Highlight Banner de la Versión Seleccionada -->
          <div class="release-banner">
            <div class="banner-top">
              <h3 class="banner-title">{{ currentRelease.highlightTitle }}</h3>
              <div class="release-date">
                <lucide-icon [img]="CalendarIcon" size="13"></lucide-icon>
                <span>{{ currentRelease.releaseDate }}</span>
              </div>
            </div>

            @if (currentRelease.highlightSubtitle) {
              <p class="banner-desc">{{ currentRelease.highlightSubtitle }}</p>
            }
          </div>

          <!-- Lista de Cambios y Nuevas Funcionalidades -->
          <div class="changelog-items-scroll">
            @for (item of currentRelease.items; track item.title) {
              <div class="changelog-item" [class]="'type-' + item.type">
                <div class="item-badge-wrap">
                  <span class="badge" [class]="'badge-' + item.type">
                    @if (item.type === 'feature') {
                      <lucide-icon [img]="ZapIcon" size="12"></lucide-icon>
                      {{ i18n.t('changelog.feature') }}
                    } @else if (item.type === 'improvement') {
                      <lucide-icon [img]="RocketIcon" size="12"></lucide-icon>
                      {{ i18n.t('changelog.improvement') }}
                    } @else {
                      <lucide-icon [img]="WrenchIcon" size="12"></lucide-icon>
                      {{ i18n.t('changelog.fix') }}
                    }
                  </span>
                </div>

                <div class="item-content">
                  <h4 class="item-title">{{ item.title }}</h4>
                  <p class="item-description">{{ item.description }}</p>
                </div>
              </div>
            }
          </div>

          <!-- Footer con CTA principal -->
          <div class="modal-footer">
            <div class="footer-info">
              <span class="installed-tag">
                <lucide-icon [img]="CheckCircleIcon" size="14"></lucide-icon>
                Short-IA v{{ versionService.currentVersion() }}
              </span>
            </div>

            <button class="btn-got-it" (click)="close()">
              <span>{{ i18n.t('changelog.gotIt') }}</span>
              <lucide-icon [img]="ChevronRightIcon" size="16"></lucide-icon>
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .changelog-overlay {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(8, 8, 18, 0.78);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: scale(0.97);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .changelog-card {
        background: var(--bg-modal);
        border: 1px solid rgba(168, 85, 247, 0.25);
        border-radius: var(--radius);
        width: 100%;
        max-width: 680px;
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        box-shadow:
          0 25px 50px -12px rgba(0, 0, 0, 0.7),
          0 0 45px rgba(168, 85, 247, 0.15);
        overflow: hidden;
        position: relative;
      }

      /* Modal Header */
      .modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        padding: 24px 28px 18px;
        border-bottom: 1px solid rgba(168, 85, 247, 0.15);
      }

      .header-left {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .header-badge-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: linear-gradient(135deg, var(--accent-1), var(--accent-2));
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        box-shadow: 0 8px 20px rgba(168, 85, 247, 0.35);
        flex-shrink: 0;
      }

      .title-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .modal-title {
        font-family: var(--font-display);
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
      }

      .version-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(168, 85, 247, 0.15);
        border: 1px solid rgba(168, 85, 247, 0.3);
        font-size: 0.76rem;
        font-weight: 700;
        color: var(--accent-1);
      }

      .latest-tag {
        font-size: 0.68rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #06b6d4;
      }

      .modal-subtitle {
        color: var(--text-secondary);
        font-size: 0.85rem;
        margin: 4px 0 0;
      }

      .btn-close {
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid rgba(239, 68, 68, 0.3);
        color: #ef4444;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s ease;
        flex-shrink: 0;
      }

      .btn-close:hover {
        background: rgba(239, 68, 68, 0.2);
        border-color: rgba(239, 68, 68, 0.5);
        color: #dc2626;
        transform: scale(1.06);
      }

      /* Selector de Versiones */
      .version-selector-bar {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 28px;
        background: rgba(168, 85, 247, 0.04);
        border-bottom: 1px solid rgba(168, 85, 247, 0.12);
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        -ms-overflow-style: none;
        flex-shrink: 0;

        &::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      }

      .selector-label {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--text-muted);
        white-space: nowrap;
        flex-shrink: 0;
      }

      .versions-pills-list {
        display: flex;
        gap: 6px;
        align-items: center;
        flex-wrap: nowrap;
        flex-shrink: 0;
      }

      .ver-tab {
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 0.76rem;
        font-weight: 600;
        background: var(--bg-card);
        border: 1px solid rgba(168, 85, 247, 0.2);
        color: var(--text-secondary);
        cursor: pointer;
        transition: all 0.2s ease;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }

      .ver-tab:hover {
        background: rgba(168, 85, 247, 0.1);
        color: var(--text-primary);
        border-color: rgba(168, 85, 247, 0.4);
      }

      .ver-tab.active {
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.22), rgba(6, 182, 212, 0.18));
        border-color: var(--accent-1);
        color: var(--text-primary);
        font-weight: 700;
      }

      .dot-latest {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #06b6d4;
        box-shadow: 0 0 6px #06b6d4;
      }

      /* Banner de la Release */
      .release-banner {
        margin: 18px 28px 12px;
        padding: 16px 20px;
        border-radius: 12px;
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.08), rgba(6, 182, 212, 0.06));
        border: 1px solid rgba(168, 85, 247, 0.2);
        box-shadow: 0 2px 10px rgba(168, 85, 247, 0.04);
      }

      .banner-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }

      .banner-title {
        font-size: 0.98rem;
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
      }

      .release-date {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 0.75rem;
        color: var(--text-muted);
        font-weight: 500;
      }

      .banner-desc {
        color: var(--text-secondary);
        font-size: 0.82rem;
        line-height: 1.45;
        margin: 6px 0 0;
      }

      /* Lista de Items con Scroll */
      .changelog-items-scroll {
        flex: 1;
        overflow-y: auto;
        padding: 8px 28px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .changelog-item {
        display: flex;
        gap: 14px;
        padding: 14px 18px;
        border-radius: 12px;
        background: var(--bg-card);
        border: 1px solid rgba(168, 85, 247, 0.14);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        transition:
          transform 0.15s ease,
          border-color 0.15s ease,
          background 0.15s ease,
          box-shadow 0.15s ease;
      }

      .changelog-item:hover {
        border-color: rgba(168, 85, 247, 0.4);
        background: var(--bg-card-hover);
        box-shadow: 0 4px 16px rgba(168, 85, 247, 0.09);
        transform: translateY(-2px);
      }

      .item-badge-wrap {
        flex-shrink: 0;
        padding-top: 1px;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }

      .badge-feature {
        background: rgba(168, 85, 247, 0.18);
        color: #c084fc;
        border: 1px solid rgba(168, 85, 247, 0.35);
      }

      .badge-improvement {
        background: rgba(6, 182, 212, 0.18);
        color: #22d3ee;
        border: 1px solid rgba(6, 182, 212, 0.35);
      }

      .badge-fix {
        background: rgba(245, 158, 11, 0.18);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.35);
      }

      .item-content {
        flex: 1;
      }

      .item-title {
        font-size: 0.88rem;
        font-weight: 600;
        color: var(--text-primary);
        margin: 0 0 4px;
      }

      .item-description {
        font-size: 0.8rem;
        line-height: 1.45;
        color: var(--text-secondary);
        margin: 0;
      }

      /* Modal Footer */
      .modal-footer {
        padding: 16px 28px;
        background: linear-gradient(to right, rgba(168, 85, 247, 0.04), rgba(6, 182, 212, 0.04));
        border-top: 1px solid rgba(168, 85, 247, 0.12);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }

      .installed-tag {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(34, 197, 94, 0.08);
        border: 1px solid rgba(34, 197, 94, 0.25);
        font-size: 0.76rem;
        color: #16a34a;
        font-weight: 600;
      }

      .btn-got-it {
        background: linear-gradient(135deg, var(--accent-1), var(--accent-2));
        color: #ffffff;
        border: none;
        padding: 10px 22px;
        border-radius: var(--radius-sm);
        font-size: 0.88rem;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        box-shadow: 0 4px 18px rgba(168, 85, 247, 0.35);
        transition:
          transform 0.15s ease,
          box-shadow 0.15s ease;
      }

      .btn-got-it:hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 24px rgba(168, 85, 247, 0.5);
      }

      .btn-got-it:active {
        transform: translateY(0);
      }
    `,
  ],
})
export class ChangelogModalComponent {
  SparklesIcon = Sparkles;
  XIcon = X;
  ZapIcon = Zap;
  RocketIcon = Rocket;
  WrenchIcon = Wrench;
  CalendarIcon = Calendar;
  CheckCircleIcon = CheckCircle2;
  ChevronRightIcon = ChevronRight;
  LayersIcon = Layers;

  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();

  public versionService = inject(VersionChangelogService);
  public i18n = inject(I18nService);

  get releases(): ChangelogRelease[] {
    return this.versionService.getReleases();
  }

  get currentRelease(): ChangelogRelease {
    return this.versionService.selectedRelease();
  }

  @HostListener('window:keydown.escape')
  handleEscape() {
    if (this.isOpen) {
      this.close();
    }
  }

  selectVersion(version: string) {
    this.versionService.selectReleaseByVersion(version);
  }

  close() {
    this.versionService.markVersionAsSeen();
    this.closeEvent.emit();
  }
}
