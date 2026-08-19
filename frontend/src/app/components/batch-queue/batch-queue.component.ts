import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Film,
  Layers,
  LucideAngularModule,
  X,
} from 'lucide-angular';
import { Job } from '../../models/script.models';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-batch-queue',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (queueJobs().length > 0) {
      <div class="card batch-queue-card">
        <!-- Header del Batch Queue -->
        <div class="queue-header">
          <div class="queue-title-wrapper">
            <div class="queue-icon-badge">
              <lucide-icon [img]="LayersIcon" size="18"></lucide-icon>
            </div>

            <div>
              <div class="queue-title">
                {{ i18n.t('batchQueue.title') }}

                <span class="queue-count-pill" [class.all-done]="isAllDone()">
                  {{ completedCount() }} / {{ totalCount() }} {{ i18n.t('batchQueue.completed') }}
                </span>
              </div>

              <div class="queue-subtitle">
                @if (isAllDone()) {
                  <span class="text-success">{{ i18n.t('batchQueue.allDone') }}</span>
                } @else {
                  <span>
                    {{
                      i18n.t('batchQueue.remainingCount', {
                        count: remainingCount(),
                        total: totalCount(),
                      })
                    }}
                  </span>
                }
              </div>
            </div>
          </div>

          <div class="queue-actions">
            @if (isAllDone() || completedCount() > 0) {
              <button
                type="button"
                class="btn-gallery-quick"
                (click)="goToGallery.emit()"
                [title]="i18n.t('batchQueue.viewInGallery')"
              >
                <lucide-icon [img]="FilmIcon" size="14"></lucide-icon>
                <span>{{ i18n.t('batchQueue.viewInGallery') }}</span>
              </button>
            }

            @if (isAllDone()) {
              <button
                type="button"
                class="btn-close-queue"
                (click)="dismissQueue.emit()"
                [title]="i18n.t('batchQueue.dismiss')"
              >
                <lucide-icon [img]="XIcon" size="16"></lucide-icon>
              </button>
            }
          </div>
        </div>

        <!-- Barra de Progreso Global del Lote -->
        <div class="batch-progress-wrapper">
          <div class="batch-progress-track">
            <div
              class="batch-progress-bar"
              [style.width.%]="progressPercent()"
              [class.progress-completed]="isAllDone()"
            ></div>
          </div>

          <div class="batch-progress-labels">
            <div class="metric-chips">
              <span class="chip chip-in-progress" *ngIf="inProgressCount() > 0">
                <span class="pulse-dot"></span>
                {{ inProgressCount() }} {{ i18n.t('batchQueue.inProgress') }}
              </span>

              <span class="chip chip-pending" *ngIf="pendingCount() > 0">
                <lucide-icon [img]="ClockIcon" size="12"></lucide-icon>
                {{ pendingCount() }} {{ i18n.t('batchQueue.pending') }}
              </span>

              <span class="chip chip-done" *ngIf="completedCount() > 0">
                <lucide-icon [img]="CheckCircleIcon" size="12"></lucide-icon>
                {{ completedCount() }} {{ i18n.t('batchQueue.completed') }}
              </span>

              <span class="chip chip-failed" *ngIf="failedCount() > 0">
                <lucide-icon [img]="AlertCircleIcon" size="12"></lucide-icon>
                {{ failedCount() }} {{ i18n.t('batchQueue.failed') }}
              </span>
            </div>
            <span class="percent-label">{{ progressPercent() }}%</span>
          </div>
        </div>

        <!-- Lista de Tarjetas de Videos en el Lote -->
        <div class="queue-items-grid">
          @for (job of queueJobs(); track job.id; let idx = $index) {
            <div
              class="queue-item-card"
              [class.active-selected]="selectedJobId === job.id"
              [class.status-in-progress]="isJobInProgress(job.status)"
              [class.status-done]="isJobDone(job.status)"
              [class.status-pending]="isJobPending(job.status)"
              [class.status-failed]="isJobFailed(job.status)"
              (click)="onSelectJob(job.id)"
            >
              <!-- Cabecera del Item: Índice + Estado -->
              <div class="item-header">
                <div class="item-index-badge">
                  <span class="index-num">#{{ idx + 1 }}</span>
                  <span class="item-id-short">{{ job.id.slice(0, 6).toUpperCase() }}</span>
                </div>

                <div class="item-status-pill">
                  @if (isJobDone(job.status)) {
                    <span class="pill pill-done">
                      <lucide-icon [img]="CheckCircleIcon" size="12"></lucide-icon>
                      {{ i18n.t('batchQueue.completed') }}
                    </span>
                  } @else if (isJobInProgress(job.status)) {
                    <span class="pill pill-progress">
                      <span class="pulse-dot"></span>
                      {{ formatStatusLabel(job.status) }}
                    </span>
                  } @else if (isJobFailed(job.status)) {
                    <span class="pill pill-failed">
                      <lucide-icon [img]="AlertCircleIcon" size="12"></lucide-icon>
                      {{ i18n.t('batchQueue.failed') }}
                    </span>
                  } @else {
                    <span class="pill pill-pending">
                      <lucide-icon [img]="ClockIcon" size="12"></lucide-icon>
                      {{ i18n.t('batchQueue.pending') }}
                    </span>
                  }
                </div>
              </div>

              <!-- Tema / Título del Video -->
              <div class="item-topic" [title]="job.topic">
                {{ job.topic }}
              </div>

              <!-- Footer del Item con Indicador "Viendo en vivo" -->
              <div class="item-footer">
                @if (selectedJobId === job.id) {
                  <span class="live-indicator">
                    <lucide-icon [img]="EyeIcon" size="12"></lucide-icon>
                    {{ i18n.t('batchQueue.viewingLive') }}
                  </span>
                } @else {
                  <span class="inspect-hint">
                    <span>{{ i18n.t('batchQueue.inspect') }}</span>
                    <lucide-icon [img]="ChevronRightIcon" size="12"></lucide-icon>
                  </span>
                }
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .batch-queue-card {
        margin-top: 24px;
        margin-bottom: 8px;
        background: rgba(18, 18, 30, 0.7);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(168, 85, 247, 0.35);
        border-radius: var(--radius);
        padding: 20px 24px;
        box-shadow:
          0 8px 32px rgba(0, 0, 0, 0.4),
          0 0 30px rgba(168, 85, 247, 0.12);
        animation: fadeIn 0.3s ease-out;
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .queue-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 18px;
        gap: 16px;
      }

      .queue-title-wrapper {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .queue-icon-badge {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: linear-gradient(
          135deg,
          rgba(168, 85, 247, 0.25) 0%,
          rgba(6, 182, 212, 0.25) 100%
        );
        border: 1px solid rgba(168, 85, 247, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--accent-1);
        box-shadow: 0 0 15px rgba(168, 85, 247, 0.2);
      }

      .queue-title {
        font-family: var(--font-display);
        font-size: 1.15rem;
        font-weight: 700;
        color: var(--text-primary);
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .queue-count-pill {
        font-family: var(--font-sans);
        font-size: 0.72rem;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(168, 85, 247, 0.15);
        border: 1px solid rgba(168, 85, 247, 0.3);
        color: var(--accent-1);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .queue-count-pill.all-done {
        background: rgba(16, 185, 129, 0.15);
        border-color: rgba(16, 185, 129, 0.35);
        color: #10b981;
      }

      .queue-subtitle {
        font-size: 0.82rem;
        color: var(--text-secondary);
        margin-top: 2px;
      }

      .text-success {
        color: #10b981;
        font-weight: 600;
      }

      .queue-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .btn-gallery-quick {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 8px;
        background: rgba(168, 85, 247, 0.15);
        border: 1px solid rgba(168, 85, 247, 0.35);
        color: var(--text-primary);
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .btn-gallery-quick:hover {
        background: rgba(168, 85, 247, 0.3);
        border-color: var(--accent-1);
        color: #ffffff;
      }

      .btn-close-queue {
        background: transparent;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .btn-close-queue:hover {
        color: var(--text-primary);
        background: rgba(255, 255, 255, 0.08);
      }

      .batch-progress-wrapper {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 20px;
      }

      .batch-progress-track {
        height: 6px;
        background: rgba(255, 255, 255, 0.08);
        border-radius: 999px;
        overflow: hidden;
        position: relative;
      }

      .batch-progress-bar {
        height: 100%;
        background: linear-gradient(90deg, #a855f7 0%, #06b6d4 100%);
        border-radius: 999px;
        transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 0 10px rgba(168, 85, 247, 0.5);
      }

      .batch-progress-bar.progress-completed {
        background: #10b981;
        box-shadow: 0 0 10px rgba(16, 185, 129, 0.5);
      }

      .batch-progress-labels {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .metric-chips {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 0.72rem;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 6px;
      }

      .chip-in-progress {
        background: rgba(168, 85, 247, 0.12);
        color: var(--accent-1);
        border: 1px solid rgba(168, 85, 247, 0.25);
      }

      .chip-pending {
        background: rgba(148, 163, 184, 0.1);
        color: var(--text-secondary);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .chip-done {
        background: rgba(16, 185, 129, 0.1);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.25);
      }

      .chip-failed {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
        border: 1px solid rgba(239, 68, 68, 0.25);
      }

      .pulse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: var(--accent-1);
        animation: pulse-dot-anim 1.5s infinite;
      }

      @keyframes pulse-dot-anim {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.3;
          transform: scale(0.8);
        }
      }

      .percent-label {
        font-size: 0.8rem;
        font-weight: 700;
        color: var(--text-primary);
      }

      .queue-items-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 12px;
      }

      .queue-item-card {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 12px 14px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: all 0.25s ease;
        position: relative;
        overflow: hidden;
      }

      .queue-item-card:hover {
        background: rgba(255, 255, 255, 0.06);
        border-color: rgba(168, 85, 247, 0.4);
        transform: translateY(-2px);
      }

      .queue-item-card.active-selected {
        border-color: var(--accent-1);
        background: rgba(168, 85, 247, 0.08);
        box-shadow:
          0 0 16px rgba(168, 85, 247, 0.2),
          inset 0 0 12px rgba(168, 85, 247, 0.05);
      }

      .queue-item-card.status-in-progress {
        border-color: rgba(168, 85, 247, 0.4);
      }

      .queue-item-card.status-done {
        border-color: rgba(16, 185, 129, 0.25);
      }

      .queue-item-card.status-done:hover {
        border-color: rgba(16, 185, 129, 0.5);
      }

      .item-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .item-index-badge {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .index-num {
        font-size: 0.72rem;
        font-weight: 800;
        color: var(--text-primary);
        background: rgba(255, 255, 255, 0.1);
        padding: 2px 6px;
        border-radius: 4px;
      }

      .item-id-short {
        font-family: monospace;
        font-size: 0.7rem;
        color: var(--text-muted);
      }

      .item-status-pill .pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 0.68rem;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 999px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }

      .pill-done {
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.3);
      }

      .pill-progress {
        background: rgba(168, 85, 247, 0.15);
        color: var(--accent-1);
        border: 1px solid rgba(168, 85, 247, 0.3);
      }

      .pill-pending {
        background: rgba(148, 163, 184, 0.1);
        color: var(--text-secondary);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .pill-failed {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
        border: 1px solid rgba(239, 68, 68, 0.3);
      }

      .item-topic {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--text-primary);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        line-height: 1.35;
        min-height: 2.3em;
      }

      .item-footer {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        margin-top: 4px;
        font-size: 0.72rem;
      }

      .live-indicator {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: var(--accent-1);
        font-weight: 700;
      }

      .inspect-hint {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        color: var(--text-muted);
        transition: color 0.2s;
      }

      .queue-item-card:hover .inspect-hint {
        color: var(--text-primary);
      }
    `,
  ],
})
export class BatchQueueComponent implements OnInit, OnChanges, OnDestroy {
  i18n = inject(I18nService);
  jobService = inject(JobService);

  @Input() jobs: Job[] = [];
  @Input() selectedJobId: string | null = null;

  @Output() selectJob = new EventEmitter<string>();
  @Output() goToGallery = new EventEmitter<void>();
  @Output() dismissQueue = new EventEmitter<void>();

  queueJobs = signal<Job[]>([]);

  readonly LayersIcon = Layers;
  readonly FilmIcon = Film;
  readonly CheckCircleIcon = CheckCircle2;
  readonly AlertCircleIcon = AlertCircle;
  readonly ClockIcon = Clock;
  readonly EyeIcon = Eye;
  readonly XIcon = X;
  readonly ChevronRightIcon = ChevronRight;

  private pollInterval: any = null;

  ngOnInit(): void {
    this.updateQueueJobs(this.jobs);
    this.startPolling();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['jobs'] && changes['jobs'].currentValue) {
      this.updateQueueJobs(changes['jobs'].currentValue);
    }
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  private updateQueueJobs(newJobs: Job[]): void {
    this.queueJobs.set([...newJobs]);
  }

  totalCount(): number {
    return this.queueJobs().length;
  }

  completedCount(): number {
    return this.queueJobs().filter((j) => this.isJobDone(j.status)).length;
  }

  inProgressCount(): number {
    return this.queueJobs().filter((j) => this.isJobInProgress(j.status)).length;
  }

  pendingCount(): number {
    return this.queueJobs().filter((j) => this.isJobPending(j.status)).length;
  }

  failedCount(): number {
    return this.queueJobs().filter((j) => this.isJobFailed(j.status)).length;
  }

  remainingCount(): number {
    return Math.max(0, this.totalCount() - this.completedCount() - this.failedCount());
  }

  progressPercent(): number {
    const total = this.totalCount();
    if (total === 0) return 0;

    return Math.min(100, Math.round((this.completedCount() / total) * 100));
  }

  isAllDone(): boolean {
    const total = this.totalCount();
    if (total === 0) return false;

    return this.completedCount() + this.failedCount() === total;
  }

  isJobDone(status: string): boolean {
    const s = (status || '').toLowerCase();

    return s === 'done' || s === 'completed';
  }

  isJobFailed(status: string): boolean {
    const s = (status || '').toLowerCase();

    return s === 'failed' || s === 'error';
  }

  isJobPending(status: string): boolean {
    const s = (status || '').toLowerCase();

    return s === 'pending';
  }

  isJobInProgress(status: string): boolean {
    return !this.isJobDone(status) && !this.isJobFailed(status) && !this.isJobPending(status);
  }

  formatStatusLabel(status: string): string {
    const s = (status || '').toLowerCase();

    if (s.startsWith('step1')) return 'Paso 1';
    if (s.startsWith('step2')) return 'Paso 2';
    if (s.startsWith('step3')) return 'Paso 3';
    if (s.startsWith('step4')) return 'Paso 4';
    if (s.startsWith('step5')) return 'Paso 5';
    if (s.startsWith('step6')) return 'Paso 6';
    if (s === 'processing') return this.i18n.t('batchQueue.inProgress');

    return status || this.i18n.t('batchQueue.inProgress');
  }

  onSelectJob(jobId: string): void {
    this.selectJob.emit(jobId);
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollInterval = setInterval(() => {
      if (this.queueJobs().length === 0) return;

      this.jobService.getJobs().subscribe({
        next: (res) => {
          if (!res?.jobs) return;

          const currentQueueIds = new Set(this.queueJobs().map((j) => j.id));

          const updatedList = this.queueJobs().map((oldJob) => {
            const found = res.jobs.find((j) => j.id === oldJob.id);
            return found || oldJob;
          });

          // Check if selected job finished and switch to next in-progress job
          const selectedJob = updatedList.find((j) => j.id === this.selectedJobId);
          if (selectedJob && this.isJobDone(selectedJob.status)) {
            const nextActiveJob = updatedList.find(
              (j) => this.isJobInProgress(j.status) || this.isJobPending(j.status),
            );

            if (nextActiveJob && nextActiveJob.id !== this.selectedJobId) {
              this.selectJob.emit(nextActiveJob.id);
            }
          }

          this.queueJobs.set(updatedList);

          if (this.isAllDone()) {
            this.stopPolling();
          }
        },
        error: () => {},
      });
    }, 2500);
  }

  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }
}
