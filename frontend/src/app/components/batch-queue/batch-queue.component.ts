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
  Zap,
} from 'lucide-angular';
import { Job } from '../../models/script.models';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-batch-queue',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './batch-queue.component.html',
  styleUrl: './batch-queue.component.scss',
})
export class BatchQueueComponent implements OnInit, OnChanges, OnDestroy {
  i18n = inject(I18nService);
  jobService = inject(JobService);

  @Input() jobs: Job[] = [];
  @Input() selectedJobId: string | null = null;

  @Output() selectJob = new EventEmitter<string>();
  @Output() jobsChange = new EventEmitter<Job[]>();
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
  readonly ZapIcon = Zap;

  private pollInterval: any = null;

  activeJob(): Job | undefined {
    return this.queueJobs().find((j) => this.isJobInProgress(j.status));
  }

  activeJobIndex(): number {
    return this.queueJobs().findIndex((j) => this.isJobInProgress(j.status));
  }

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
    const current = this.queueJobs();

    if (current.length === 0) {
      this.queueJobs.set([...newJobs]);

      return;
    }

    const merged = newJobs.map((newJob) => {
      const existing = current.find((c) => c.id === newJob.id);

      if (!existing) {
        return newJob;
      }

      // No sobreescribir estados avanzados con 'pending'
      if (this.isJobPending(newJob.status) && !this.isJobPending(existing.status)) {
        return { ...newJob, ...existing };
      }

      return { ...existing, ...newJob };
    });

    this.queueJobs.set(merged);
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
    const prefix = this.i18n.t('batchQueue.stepPrefix') || 'STEP';

    if (s.startsWith('step1')) return `${prefix} 1`;
    if (s.startsWith('step2')) return `${prefix} 2`;
    if (s.startsWith('step3')) return `${prefix} 3`;
    if (s.startsWith('step4')) return `${prefix} 4`;
    if (s.startsWith('step5')) return `${prefix} 5`;
    if (s.startsWith('step6')) return `${prefix} 6`;
    if (s === 'processing') return this.i18n.t('batchQueue.inProgress');

    return status || this.i18n.t('batchQueue.inProgress');
  }

  onSelectJob(jobId: string): void {
    this.selectJob.emit(jobId);
  }

  private startPolling(): void {
    this.stopPolling();

    this.pollInterval = setInterval(() => {
      if (this.queueJobs().length === 0) {
        return;
      }

      this.jobService.getJobs().subscribe({
        next: (res) => {
          if (!res?.jobs) {
            return;
          }

          const updatedList = this.queueJobs().map((oldJob) => {
            const found = res.jobs.find((job) => job.id === oldJob.id);

            if (found) {
              return {
                ...oldJob,
                ...found,
                status: found.status,
              };
            }

            return oldJob;
          });

          this.queueJobs.set(updatedList);
          this.jobsChange.emit(updatedList);

          if (this.isAllDone()) {
            this.stopPolling();
          }
        },
        error: () => {},
      });
    }, 2000);
  }

  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }
}
