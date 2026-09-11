import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  FileText,
  Film,
  LucideAngularModule,
  Mic,
  PlayCircle,
  RefreshCw,
  Terminal,
  Trash2,
  Type,
  Youtube,
  Zap,
} from 'lucide-angular';

import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-progress-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (jobId) {
      <div class="card" style="margin-top: 24px;">
        <!-- Alerta de Batch: Job activo en segundo plano diferente al seleccionado -->
        @if (activeBatchJob; as act) {
          @if (act.id !== jobId) {
            <div class="batch-bg-notice" (click)="selectBatchJob.emit(act.id)">
              <div class="batch-bg-left">
                <div class="batch-bg-radar">
                  <div class="radar-dot"></div>
                  <div class="radar-wave"></div>
                </div>

                <div class="batch-bg-desc">
                  <span class="batch-bg-badge">{{ i18n.t('progress.batchNoticeBadge') }}</span>

                  <span class="batch-bg-title">
                    <span class="batch-bg-num">#{{ activeBatchIndex + 1 }}</span>
                    {{ act.topic || act.id.slice(0, 8) }}
                  </span>
                </div>
              </div>

              <button
                type="button"
                class="batch-bg-btn"
                (click)="selectBatchJob.emit(act.id); $event.stopPropagation()"
              >
                <lucide-icon [img]="ZapIcon" size="13"></lucide-icon>

                <span>{{ i18n.t('batchQueue.viewActiveJob') }}</span>
              </button>
            </div>
          }
        }

        <!-- Header: ID + Status -->
        <div
          style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;"
        >
          <div
            style="font-family: monospace; font-size: 0.8rem; font-weight: 700; background: rgba(168,85,247,0.15); border: 1px solid rgba(168,85,247,0.3); color: var(--accent-1); padding: 4px 10px; border-radius: 999px;"
          >
            JOB · {{ jobId.slice(0, 8).toUpperCase() }}
          </div>
          <div style="font-size: 0.88rem; color: var(--text-secondary); font-weight: 600;">
            {{ statusText }}
          </div>
        </div>

        <!-- Steps Track -->
        <div
          style="display: flex; align-items: center; justify-content: space-between; margin-top: -16px; margin-bottom: 20px; overflow-x: auto; padding-top: 24px; padding-bottom: 16px; padding-left: 6px; padding-right: 6px;"
        >
          @for (step of steps; track step.key; let last = $last) {
            <div style="display: flex; align-items: center; flex: 1; min-width: 0;">
              <div
                style="display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0; min-width: 75px;"
              >
                <div
                  [class.active-step-circle]="getStepStatus(step.key) === 'active'"
                  [style.background]="getStepBg(step.key)"
                  [style.border-color]="getStepBorder(step.key)"
                  [style.box-shadow]="getStepShadow(step.key)"
                  style="position: relative; width: 36px; height: 36px; border-radius: 50%; border: 2px solid; display: flex; align-items: center; justify-content: center; transition: all 0.3s ease; font-size: 0.85rem; font-weight: 700;"
                >
                  @if (getStepStatus(step.key) === 'done') {
                    <lucide-icon
                      [img]="CheckIcon"
                      size="16"
                      style="color: #22c55e; stroke-width: 3;"
                    ></lucide-icon>
                  } @else if (getStepStatus(step.key) === 'active') {
                    <div class="active-conic-ring"></div>
                    <div class="active-pulse-ring ring-1"></div>
                    <div class="active-pulse-ring ring-2"></div>

                    <lucide-icon
                      [img]="step.icon"
                      size="16"
                      style="color: #ffffff; z-index: 2; position: relative;"
                    ></lucide-icon>
                  } @else {
                    <lucide-icon
                      [img]="step.icon"
                      size="16"
                      style="color: var(--text-muted);"
                    ></lucide-icon>
                  }
                </div>

                <div style="text-align: center;">
                  <div
                    [class.active-step-paso]="getStepStatus(step.key) === 'active'"
                    [style.color]="
                      getStepStatus(step.key) === 'active' ? 'var(--accent-1)' : 'var(--text-muted)'
                    "
                    style="font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; transition: color 0.3s; display: flex; align-items: center; justify-content: center; gap: 4px;"
                  >
                    @if (getStepStatus(step.key) === 'active') {
                      <span class="active-live-dot"></span>
                    }
                    {{ i18n.t('progress.stepPrefix') }} {{ step.num }}
                  </div>
                  <div
                    [class.active-step-title]="getStepStatus(step.key) === 'active'"
                    [style.color]="getStepTextColor(step.key)"
                    [style.font-weight]="getStepTextWeight(step.key)"
                    [style.text-shadow]="
                      getStepStatus(step.key) === 'active'
                        ? '0 0 12px rgba(168, 85, 247, 0.7)'
                        : 'none'
                    "
                    style="font-size: 0.78rem; white-space: nowrap; margin-top: 1px; transition: all 0.3s;"
                  >
                    {{ i18n.t('progress.step' + step.num + 'Name') }}
                  </div>
                </div>
              </div>

              @if (!last) {
                <div
                  [style.background]="getConnectorBg(step.key)"
                  style="flex: 1; height: 3px; margin: 0 6px; transition: background 0.3s; margin-bottom: 26px; border-radius: 99px; position: relative; overflow: hidden;"
                >
                  @if (getStepStatus(step.key) === 'active' || isNextStepActive(step.key)) {
                    <div class="active-connector-flow"></div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Terminal de Logs -->
        <div
          style="background: #0a0a0f; border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); overflow: hidden; margin-bottom: 20px;"
        >
          <div
            style="display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);"
          >
            <span
              style="display: flex; align-items: center; gap: 6px; font-size: 0.78rem; font-weight: 600; color: var(--text-secondary);"
            >
              <lucide-icon [img]="TerminalIcon" size="13"></lucide-icon>
              {{ i18n.t('progress.realtimeConsole') }}
            </span>
            <button
              (click)="clearLogs()"
              style="background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; padding: 2px;"
              [attr.data-tooltip]="i18n.t('progress.clearTooltip')"
            >
              <lucide-icon [img]="TrashIcon" size="13"></lucide-icon>
            </button>
          </div>
          <div
            #logsContainer
            style="height: 180px; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 3px; font-family: monospace; font-size: 0.78rem;"
          >
            @if (logs.length === 0) {
              <div style="color: rgba(255,255,255,0.3);">
                {{ i18n.t('progress.consoleReady') }}
              </div>
            }
            @for (log of logs; track $index) {
              <div [style.color]="getLogColor(log.level)">
                <span style="color: rgba(255,255,255,0.2);">{{
                  formatLogTime(log.timestamp)
                }}</span>
                <span
                  [style.color]="getLogLevelColor(log.level)"
                  style="font-weight: 700; margin: 0 6px;"
                >
                  [{{ (log.level || 'INFO').toUpperCase() }}]
                </span>
                {{ log.message }}
              </div>
            }
          </div>
        </div>

        <!-- Área de confirmación guión (step1_done) -->
        @if (status === 'step1_done') {
          <div
            style="background: rgba(168,85,247,0.05); border: 1px solid rgba(168,85,247,0.2); border-radius: var(--radius-sm); padding: 18px; margin-bottom: 20px;"
          >
            <div
              style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: var(--text-primary); margin-bottom: 6px;"
            >
              <lucide-icon [img]="ZapIcon" size="18" style="color: var(--accent-1);"></lucide-icon>
              {{ i18n.t('progress.scriptReadyTitle') }}
            </div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 14px;">
              {{ i18n.t('progress.scriptReadyDesc') }}
            </div>
          </div>
        }

        <!-- Área de descarga (done) -->
        @if (status === 'done') {
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div
              style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: #22c55e; font-size: 1rem;"
            >
              <lucide-icon [img]="CheckIcon" size="20" style="color: #22c55e;"></lucide-icon>
              {{ i18n.t('progress.videoSuccessTitle') }}
            </div>

            <!-- Reproductor de Video -->
            <div
              style="position: relative; width: 220px; aspect-ratio: 9/16; margin: 0 auto; border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border); background: #000; box-shadow: 0 10px 25px rgba(0,0,0,0.4);"
            >
              <video
                [src]="'/api/output/' + jobId + '/stream?t=' + videoCacheKey"
                style="width: 100%; height: 100%; object-fit: cover;"
                controls
                playsinline
                preload="auto"
              ></video>
            </div>

            <!-- Acciones -->
            <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
              <a
                [href]="'/api/output/' + jobId + '?t=' + videoCacheKey"
                download
                class="btn-primary"
                style="text-decoration: none; display: inline-flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="DownloadIcon" size="16"></lucide-icon>
                {{ i18n.t('progress.downloadBtn') }}
              </a>

              <button
                class="btn-primary"
                (click)="onPublishYoutube()"
                style="background: #e50914; border: none; box-shadow: 0 4px 12px rgba(229,9,20,0.3); display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="YoutubeIcon" size="16"></lucide-icon>
                {{ i18n.t('progress.publishYoutube') }}
              </button>

              <button
                class="btn-secondary"
                (click)="navigateToGallery()"
                style="display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="FilmIcon" size="16"></lucide-icon>
                {{ i18n.t('progress.viewGallery') }}
              </button>
            </div>
          </div>
        }

        <!-- Error y Opción de Reintentar Amigable -->
        @if (status === 'failed') {
          <div class="error-banner-container">
            <div class="error-banner-header">
              <div class="error-icon-box">
                <lucide-icon [img]="AlertTriangleIcon" size="22"></lucide-icon>
              </div>

              <div class="error-header-content">
                <h4 class="error-title">{{ i18n.t('progress.errorBannerTitle') }}</h4>
                <p class="error-description">{{ getUserFriendlyErrorMessage(errorMsg) }}</p>
              </div>
            </div>

            @if (errorMsg) {
              <div class="error-tech-accordion">
                <button
                  type="button"
                  class="btn-tech-toggle"
                  (click)="showTechnicalDetails = !showTechnicalDetails"
                >
                  <span>
                    {{
                      showTechnicalDetails
                        ? i18n.t('progress.hideDetails')
                        : i18n.t('progress.showDetails')
                    }}
                  </span>

                  <lucide-icon
                    [img]="showTechnicalDetails ? ChevronUpIcon : ChevronDownIcon"
                    size="14"
                  ></lucide-icon>
                </button>

                @if (showTechnicalDetails) {
                  <div class="tech-details-box">
                    <span class="tech-details-label"
                      >{{ i18n.t('progress.technicalDetails') }}:</span
                    >
                    <pre class="tech-details-pre">{{ errorMsg }}</pre>
                  </div>
                }
              </div>
            }

            <div class="error-actions">
              <button class="btn-primary btn-retry" (click)="onRetryJob()" [disabled]="retrying">
                <lucide-icon
                  [img]="RefreshIcon"
                  size="16"
                  [class.spin-icon]="retrying"
                ></lucide-icon>
                <span>{{
                  retrying ? i18n.t('progress.retrying') : i18n.t('progress.retryJob')
                }}</span>
              </button>
            </div>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      @keyframes spin-ring {
        0% {
          transform: rotate(0deg);
        }
        100% {
          transform: rotate(360deg);
        }
      }

      @keyframes active-breath {
        0% {
          transform: scale(1.1);
          box-shadow:
            0 0 12px rgba(168, 85, 247, 0.6),
            0 0 22px rgba(6, 182, 212, 0.4);
        }
        50% {
          transform: scale(1.18);
          box-shadow:
            0 0 18px rgba(168, 85, 247, 0.9),
            0 0 32px rgba(6, 182, 212, 0.65);
        }
        100% {
          transform: scale(1.1);
          box-shadow:
            0 0 12px rgba(168, 85, 247, 0.6),
            0 0 22px rgba(6, 182, 212, 0.4);
        }
      }

      @keyframes active-pulse-expand {
        0% {
          transform: scale(0.9);
          opacity: 0.95;
        }
        100% {
          transform: scale(1.65);
          opacity: 0;
        }
      }

      @keyframes live-dot-pulse {
        0%,
        100% {
          transform: scale(0.85);
          opacity: 0.7;
          box-shadow: 0 0 4px #06b6d4;
        }
        50% {
          transform: scale(1.35);
          opacity: 1;
          box-shadow:
            0 0 10px #a855f7,
            0 0 14px #06b6d4;
        }
      }

      @keyframes title-shimmer {
        0% {
          opacity: 0.85;
          filter: drop-shadow(0 0 4px rgba(168, 85, 247, 0.5));
        }
        50% {
          opacity: 1;
          filter: drop-shadow(0 0 12px rgba(6, 182, 212, 0.9));
        }
        100% {
          opacity: 0.85;
          filter: drop-shadow(0 0 4px rgba(168, 85, 247, 0.5));
        }
      }

      @keyframes line-flow {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(100%);
        }
      }

      .active-step-circle {
        animation: active-breath 2.2s ease-in-out infinite !important;
        z-index: 5;
      }

      .active-conic-ring {
        position: absolute;
        inset: -4px;
        border-radius: 50%;
        background: conic-gradient(
          from 0deg,
          transparent 0%,
          var(--accent-1) 35%,
          #06b6d4 70%,
          transparent 100%
        );
        animation: spin-ring 1.8s linear infinite;
        mask: radial-gradient(circle, transparent 58%, black 61%);
        -webkit-mask: radial-gradient(circle, transparent 58%, black 61%);
        pointer-events: none;
      }

      .active-pulse-ring {
        position: absolute;
        inset: -2px;
        border-radius: 50%;
        border: 2px solid var(--accent-1);
        pointer-events: none;
      }

      .active-pulse-ring.ring-1 {
        animation: active-pulse-expand 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
      }

      .active-pulse-ring.ring-2 {
        animation: active-pulse-expand 2s cubic-bezier(0.215, 0.61, 0.355, 1) 0.85s infinite;
      }

      .active-live-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: linear-gradient(135deg, #a855f7, #06b6d4);
        display: inline-block;
        animation: live-dot-pulse 1.2s infinite ease-in-out;
      }

      .active-step-paso {
        animation: title-shimmer 2s infinite ease-in-out;
      }

      .active-step-title {
        animation: title-shimmer 2s infinite ease-in-out 0.3s;
      }

      .active-connector-flow {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgba(168, 85, 247, 0.9) 50%,
          rgba(6, 182, 212, 0.9) 80%,
          transparent 100%
        );
        animation: line-flow 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }

      .error-banner-container {
        background: rgba(239, 68, 68, 0.08);
        border: 1px solid rgba(239, 68, 68, 0.28);
        border-radius: var(--radius);
        padding: 20px;
        margin-top: 16px;
        box-shadow: 0 4px 20px rgba(239, 68, 68, 0.08);
        animation: fadeIn 0.3s ease-out;
      }

      .error-banner-header {
        display: flex;
        align-items: flex-start;
        gap: 14px;
      }

      .error-icon-box {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: rgba(239, 68, 68, 0.15);
        border: 1px solid rgba(239, 68, 68, 0.3);
        color: #ef4444;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .error-header-content {
        flex: 1;
      }

      .error-title {
        font-family: var(--font-display);
        font-size: 1.05rem;
        font-weight: 700;
        color: #ef4444;
        margin: 0 0 6px 0;
      }

      .error-description {
        font-size: 0.88rem;
        color: var(--text-primary);
        line-height: 1.45;
        margin: 0;
      }

      .error-tech-accordion {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px solid rgba(239, 68, 68, 0.15);
      }

      .btn-tech-toggle {
        background: transparent;
        border: none;
        color: var(--text-muted);
        font-size: 0.78rem;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        padding: 4px 0;
        transition: color 0.2s;

        &:hover {
          color: var(--text-primary);
        }
      }

      .tech-details-box {
        margin-top: 8px;
        background: rgba(0, 0, 0, 0.35);
        border: 1px solid rgba(239, 68, 68, 0.2);
        border-radius: 6px;
        padding: 10px 12px;
      }

      .tech-details-label {
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        color: #ef4444;
        display: block;
        margin-bottom: 4px;
      }

      .tech-details-pre {
        margin: 0;
        font-family: monospace;
        font-size: 0.75rem;
        color: #fca5a5;
        white-space: pre-wrap;
        word-break: break-all;
        max-height: 120px;
        overflow-y: auto;
      }

      .error-actions {
        margin-top: 16px;
      }

      .btn-retry {
        background: linear-gradient(135deg, #ef4444, #dc2626) !important;
        border: none !important;
        padding: 10px 20px !important;
        font-size: 0.88rem !important;
        font-weight: 600 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35) !important;
        cursor: pointer !important;
        transition: all 0.2s ease !important;

        &:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.5) !important;
        }

        &:disabled {
          opacity: 0.7;
          cursor: not-allowed !important;
        }
      }

      .spin-icon {
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        from {
          transform: rotate(0deg);
        }
        to {
          transform: rotate(360deg);
        }
      }

      :host-context([data-theme='light']) {
        .error-banner-container {
          background: #fef2f2;
          border-color: #fecaca;
          box-shadow: 0 4px 20px rgba(239, 68, 68, 0.06);
        }

        .error-icon-box {
          background: #fee2e2;
          border-color: #fca5a5;
        }

        .error-title {
          color: #dc2626;
        }

        .error-description {
          color: #1f2937;
        }

        .error-tech-accordion {
          border-top-color: #fee2e2;
        }

        .btn-tech-toggle {
          color: #6b7280;

          &:hover {
            color: #111827;
          }
        }

        .tech-details-box {
          background: #ffffff;
          border-color: #fecaca;
        }

        .tech-details-label {
          color: #dc2626;
        }

        .tech-details-pre {
          color: #991b1b;
        }
      }

      .batch-bg-notice {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 14px;
        background: linear-gradient(
          90deg,
          rgba(168, 85, 247, 0.16) 0%,
          rgba(6, 182, 212, 0.1) 100%
        );
        border: 1px solid rgba(168, 85, 247, 0.45);
        border-radius: 8px;
        margin-bottom: 16px;
        cursor: pointer;
        transition: all 0.2s ease;

        &:hover {
          background: linear-gradient(
            90deg,
            rgba(168, 85, 247, 0.26) 0%,
            rgba(6, 182, 212, 0.18) 100%
          );
          border-color: var(--accent-1);
          box-shadow: 0 0 16px rgba(168, 85, 247, 0.2);
        }
      }

      .batch-bg-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1;
      }

      .batch-bg-radar {
        position: relative;
        width: 12px;
        height: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .radar-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #00ff91;
        box-shadow: 0 0 6px #00ff91;
      }

      .radar-wave {
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        border: 1.5px solid #00ff91;
        animation: radar-ping 1.6s cubic-bezier(0.25, 0.1, 0.25, 1) infinite;
      }

      @keyframes radar-ping {
        0% {
          transform: scale(0.6);
          opacity: 1;
        }
        100% {
          transform: scale(2.2);
          opacity: 0;
        }
      }

      .batch-bg-desc {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 0.8rem;
      }

      .batch-bg-badge {
        color: var(--accent-1);
        font-weight: 700;
        text-transform: uppercase;
        font-size: 0.68rem;
        letter-spacing: 0.04em;
        flex-shrink: 0;
      }

      .batch-bg-title {
        color: var(--text-primary);
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .batch-bg-num {
        color: #00ff91;
        font-weight: 800;
        margin-right: 2px;
      }

      .batch-bg-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border-radius: 6px;
        background: rgba(168, 85, 247, 0.25);
        border: 1px solid rgba(168, 85, 247, 0.45);
        color: #ffffff;
        font-size: 0.74rem;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.2s;
        flex-shrink: 0;

        &:hover {
          background: var(--accent-1);
          box-shadow: 0 0 10px rgba(168, 85, 247, 0.35);
        }
      }
    `,
  ],
})
export class ProgressPanelComponent implements OnChanges, OnDestroy {
  CheckIcon = Check;
  TerminalIcon = Terminal;
  TrashIcon = Trash2;
  ZapIcon = Zap;
  DownloadIcon = Download;
  YoutubeIcon = Youtube;
  FilmIcon = Film;
  RefreshIcon = RefreshCw;
  AlertTriangleIcon = AlertTriangle;
  ChevronDownIcon = ChevronDown;
  ChevronUpIcon = ChevronUp;

  i18n = inject(I18nService);

  @Input() jobId: string | null = null;
  @Input() batchJobs: any[] = [];
  @Output() selectBatchJob = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<string>();
  @Output() goToGallery = new EventEmitter<void>();
  @Output() openYoutube = new EventEmitter<string>();

  get activeBatchJob(): any | null {
    if (!this.batchJobs || this.batchJobs.length === 0) return null;

    return (
      this.batchJobs.find((job: any) => {
        const status = (job.status || '').toLowerCase();

        return (
          status &&
          status !== 'done' &&
          status !== 'completed' &&
          status !== 'failed' &&
          status !== 'error' &&
          status !== 'pending'
        );
      }) || null
    );
  }

  get activeBatchIndex(): number {
    if (!this.batchJobs || this.batchJobs.length === 0) return -1;

    return this.batchJobs.findIndex((job: any) => {
      const status = (job.status || '').toLowerCase();

      return (
        status &&
        status !== 'done' &&
        status !== 'completed' &&
        status !== 'failed' &&
        status !== 'error' &&
        status !== 'pending'
      );
    });
  }

  @ViewChild('logsContainer') logsContainerRef?: ElementRef<HTMLDivElement>;

  status = '';
  statusText = 'Iniciando...';
  errorMsg = '';
  logs: any[] = [];
  retrying = false;
  showTechnicalDetails = false;

  getUserFriendlyErrorMessage(raw: string): string {
    if (!raw) {
      return this.i18n.t('progress.errorGeneric');
    }

    const lower = raw.toLowerCase();

    // 1. Modelo no encontrado / no soportado
    if (
      lower.includes('404') ||
      lower.includes('not found') ||
      lower.includes('is not found for api version') ||
      lower.includes('is not supported for generatecontent') ||
      (lower.includes('model') && lower.includes('supported'))
    ) {
      return this.i18n.t('progress.errorModelUnavailable');
    }

    // 2. Límite de cuota / Rate limit
    if (
      lower.includes('429') ||
      lower.includes('quota') ||
      lower.includes('rate limit') ||
      lower.includes('too many requests') ||
      lower.includes('resource exhausted')
    ) {
      return this.i18n.t('progress.errorQuotaExceeded');
    }

    // 3. Clave de API inválida / no configurada
    if (
      lower.includes('401') ||
      lower.includes('403') ||
      lower.includes('api_key') ||
      lower.includes('api key') ||
      lower.includes('unauthorized') ||
      lower.includes('forbidden') ||
      lower.includes('no está configurada') ||
      lower.includes('not configured')
    ) {
      return this.i18n.t('progress.errorApiKeyInvalid');
    }

    // 4. Conexión de red / Timeout
    if (
      lower.includes('enotfound') ||
      lower.includes('etimedout') ||
      lower.includes('econnrefused') ||
      lower.includes('fetch failed') ||
      lower.includes('network') ||
      lower.includes('timeout')
    ) {
      return this.i18n.t('progress.errorNetwork');
    }

    // 5. Paso 2 - Generación de Audio / TTS
    if (
      lower.includes('paso 2') ||
      lower.includes('audio') ||
      lower.includes('tts') ||
      lower.includes('speech') ||
      lower.includes('elevenlabs')
    ) {
      return this.i18n.t('progress.errorAudioStep');
    }

    // 6. Paso 3 - B-Roll / Visuales
    if (
      lower.includes('paso 3') ||
      lower.includes('b-roll') ||
      lower.includes('broll') ||
      lower.includes('pexels') ||
      lower.includes('pixabay') ||
      lower.includes('imagen')
    ) {
      return this.i18n.t('progress.errorBrollStep');
    }

    // 7. Paso 4 - Subtítulos / Whisper
    if (
      lower.includes('paso 4') ||
      lower.includes('subtítulo') ||
      lower.includes('subtitle') ||
      lower.includes('whisper')
    ) {
      return this.i18n.t('progress.errorSubtitlesStep');
    }

    // 8. Paso 5/6 - Preproceso / Render FFmpeg
    if (
      lower.includes('paso 5') ||
      lower.includes('paso 6') ||
      lower.includes('render') ||
      lower.includes('ffmpeg') ||
      lower.includes('composition')
    ) {
      return this.i18n.t('progress.errorRenderStep');
    }

    return this.i18n.t('progress.errorGeneric');
  }

  onRetryJob() {
    if (!this.jobId || this.retrying) {
      return;
    }

    this.retrying = true;

    this.jobService.continuePipeline(this.jobId, {}).subscribe({
      next: () => {
        this.retrying = false;
        this.status = 'pending';
        this.errorMsg = '';
        this.startPolling();
      },
      error: () => {
        this.retrying = false;
      },
    });
  }

  steps = [
    { key: 'step1', num: 1, name: 'Guión IA', icon: FileText },
    { key: 'step2', num: 2, name: 'Audio TTS', icon: Mic },
    { key: 'step3', num: 3, name: 'B-Roll', icon: Film },
    { key: 'step4', num: 4, name: 'Subtítulos', icon: Type },
    { key: 'step5', num: 5, name: 'Procesar', icon: Cpu },
    { key: 'step6', num: 6, name: 'Renderizar', icon: PlayCircle },
  ];

  private pollInterval: any = null;
  private logInterval: any = null;
  videoCacheKey = Date.now();

  constructor(private jobService: JobService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['jobId'] && this.jobId) {
      this.status = '';
      this.logs = [];
      this.errorMsg = '';
      this.videoCacheKey = Date.now();
      this.statusText = 'Iniciando...';
      this.startPolling();
    }
  }

  ngOnDestroy() {
    this.stopAll();
  }

  startPolling() {
    this.stopAll();
    this.videoCacheKey = Date.now();
    this.pollLogs();
    this.pollInterval = setInterval(() => this.fetchStatus(), 2000);
    this.logInterval = setInterval(() => this.pollLogs(), 3000);
    this.fetchStatus();
  }

  playSuccessNotificationSound() {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

      // Tono 1 (C5)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      gain1.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);

      osc1.start(audioCtx.currentTime);
      osc1.stop(audioCtx.currentTime + 0.35);

      // Tono 2 (E5)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.12);
      gain2.gain.setValueAtTime(0.12, audioCtx.currentTime + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);

      osc2.start(audioCtx.currentTime + 0.12);
      osc2.stop(audioCtx.currentTime + 0.45);
    } catch (err) {
      console.warn('No se pudo reproducir el sonido de notificación:', err);
    }
  }

  fetchStatus() {
    if (!this.jobId) return;
    this.jobService.getJob(this.jobId).subscribe({
      next: (job) => {
        const oldStatus = this.status;
        this.status = job.status;
        this.statusText = this.getStatusText(job.status);
        this.errorMsg = job.error || '';
        this.statusChange.emit(job.status);

        if (job.status === 'done' || job.status === 'failed') {
          clearInterval(this.pollInterval);
          this.pollInterval = null;
          clearInterval(this.logInterval);
          this.logInterval = null;

          if (job.status === 'done') {
            this.videoCacheKey = Date.now();
            if (oldStatus !== 'done') {
              this.playSuccessNotificationSound();
            }
          }
        } else if (job.status === 'step1_done') {
          clearInterval(this.pollInterval);
          this.pollInterval = null;
          // Keep logInterval running in case there are final step 1 logs, or just to be ready.
          // The parent will restart polling by calling startPolling() when continuing.
        }
      },
    });
  }

  pollLogs() {
    if (!this.jobId) return;
    this.jobService.getLogs(this.jobId).subscribe({
      next: (res) => {
        if (res.logs && res.logs.length > this.logs.length) {
          this.logs = res.logs;
          this.scrollToBottom();
        }
      },
    });
  }

  private scrollToBottom() {
    setTimeout(() => {
      if (this.logsContainerRef?.nativeElement) {
        const el = this.logsContainerRef.nativeElement;
        el.scrollTop = el.scrollHeight;
      }
    }, 50);
  }

  clearLogs() {
    this.logs = [];
  }

  stopAll() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    if (this.logInterval) {
      clearInterval(this.logInterval);
      this.logInterval = null;
    }
  }

  getStepStatus(stepKey: string): 'pending' | 'active' | 'done' {
    const stepNum = parseInt(stepKey.replace('step', ''), 10);
    const s = this.status || '';

    if (s === 'done') return 'done';
    if (s === 'failed' || s === 'pending') return 'pending';

    // Pasos que ya han finalizado en el pipeline
    const doneStepMap: Record<string, number> = {
      step1_done: 1,
      step2_done: 2,
      step3_done: 3,
      step4_done: 4,
      step5_done: 5,
    };

    // Pasos que están en ejecución activa
    const activeStepMap: Record<string, number> = {
      step1: 1,
      step1_script: 1,
      processing_step1: 1,
      step2: 2,
      step2_audio: 2,
      generating_audio: 2,
      step3: 3,
      step3_broll: 3,
      processing_broll: 3,
      step4: 4,
      step4_subtitles: 4,
      generating_subtitles: 4,
      step5: 5,
      step5_preprocess: 5,
      preprocessing: 5,
      step6: 6,
      step6_render: 6,
      rendering: 6,
    };

    if (activeStepMap[s] === stepNum) {
      return 'active';
    }

    if (activeStepMap[s]) {
      const activeNum = activeStepMap[s];
      if (stepNum < activeNum) return 'done';
      return 'pending';
    }

    if (doneStepMap[s]) {
      const completedNum = doneStepMap[s];
      if (stepNum <= completedNum) return 'done';
      return 'pending';
    }

    // Evaluación flexible si viene con formato alternativo
    const lowerS = s.toLowerCase();
    if (lowerS.includes(`step${stepNum}`)) {
      if (lowerS.includes('done')) return 'done';
      return 'active';
    }

    return 'pending';
  }

  isNextStepActive(stepKey: string): boolean {
    const stepNum = parseInt(stepKey.replace('step', ''), 10);
    const nextStepKey = `step${stepNum + 1}`;

    return this.getStepStatus(nextStepKey) === 'active';
  }

  getStepBg(stepKey: string): string {
    const s = this.getStepStatus(stepKey);

    if (s === 'done') {
      return 'rgba(34, 197, 94, 0.15)';
    }

    if (s === 'active') {
      return 'linear-gradient(135deg, rgba(168, 85, 247, 0.4), rgba(6, 182, 212, 0.4))';
    }

    return 'rgba(255, 255, 255, 0.03)';
  }

  getStepBorder(stepKey: string): string {
    const s = this.getStepStatus(stepKey);

    if (s === 'done') {
      return '#22c55e';
    }

    if (s === 'active') {
      return 'var(--accent-1)';
    }

    return 'rgba(255, 255, 255, 0.12)';
  }

  getStepShadow(stepKey: string): string {
    const s = this.getStepStatus(stepKey);

    if (s === 'done') {
      return '0 0 10px rgba(34, 197, 94, 0.3)';
    }
    if (s === 'active') {
      return '0 0 16px rgba(168, 85, 247, 0.7), 0 0 8px rgba(6, 182, 212, 0.5)';
    }

    return '0 0 10px rgba(0, 0, 0, 0.2)';
  }

  getConnectorBg(stepKey: string): string {
    const s = this.getStepStatus(stepKey);

    if (s === 'done') {
      return 'linear-gradient(90deg, #22c55e 0%, var(--accent-1) 100%)';
    }

    return 'rgba(255, 255, 255, 0.08)';
  }

  getStepTextColor(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    if (s === 'done') return '#22c55e';
    if (s === 'active') return 'var(--accent-1)';

    return 'var(--text-secondary)';
  }

  getStepTextWeight(stepKey: string): string {
    const s = this.getStepStatus(stepKey);

    return s === 'pending' ? '500' : '800';
  }

  getStatusText(status: string): string {
    const map: Record<string, string> = {
      pending: this.i18n.t('progress.statusPending'),
      step1_script: this.i18n.t('progress.statusStep1Script'),
      processing_step1: this.i18n.t('progress.statusStep1Script'),
      step1_done: this.i18n.t('progress.statusStep1Done'),
      step2_audio: this.i18n.t('progress.statusStep2Audio'),
      generating_audio: this.i18n.t('progress.statusStep2Audio'),
      step2_done: this.i18n.t('progress.statusStep2Done'),
      step3_broll: this.i18n.t('progress.statusStep3Broll'),
      processing_broll: this.i18n.t('progress.statusStep3Broll'),
      step3_done: this.i18n.t('progress.statusStep3Done'),
      step4_subtitles: this.i18n.t('progress.statusStep4Subtitles'),
      generating_subtitles: this.i18n.t('progress.statusStep4Subtitles'),
      step4_done: this.i18n.t('progress.statusStep4Done'),
      step5_preprocess: this.i18n.t('progress.statusStep5Preprocess'),
      preprocessing: this.i18n.t('progress.statusStep5Preprocess'),
      step5_done: this.i18n.t('progress.statusStep5Done'),
      step6_render: this.i18n.t('progress.statusStep6Render'),
      rendering: this.i18n.t('progress.statusStep6Render'),
      done: this.i18n.t('progress.statusDone'),
      failed: this.i18n.t('progress.statusFailed'),
    };

    return map[status] || status.replace(/_/g, ' ');
  }

  getLogColor(level: string): string {
    return 'rgba(255,255,255,0.75)';
  }

  getLogLevelColor(level: string): string {
    const map: Record<string, string> = {
      error: '#ef4444',
      warn: '#f59e0b',
      success: '#22c55e',
      info: '#06b6d4',
      debug: 'rgba(255,255,255,0.3)',
    };
    return map[(level || 'info').toLowerCase()] || '#06b6d4';
  }

  formatLogTime(ts: string): string {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString('es', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '';
    }
  }

  navigateToGallery() {
    this.goToGallery.emit();
  }

  onPublishYoutube() {
    if (this.jobId) this.openYoutube.emit(this.jobId);
  }
}
