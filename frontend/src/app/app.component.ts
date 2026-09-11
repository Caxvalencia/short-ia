import { CommonModule } from '@angular/common';
import { Component, inject, signal, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AppLanguage, AppTheme } from '@short-ia/shared';
import { CreateJobComponent } from './components/create-job/create-job.component';
import { GalleryComponent } from './components/gallery/gallery.component';
import { HeaderComponent } from './components/header/header.component';
import { ProgressPanelComponent } from './components/progress-panel/progress-panel.component';
import { ScriptEditorComponent } from './components/script-editor/script-editor.component';
import { YoutubeModalComponent } from './components/youtube-modal/youtube-modal.component';
import { Job } from './models/script.models';
import { I18nService } from './services/i18n.service';
import { JobService } from './services/job.service';
import { ThemeService } from './services/theme.service';
import { ToastService } from './services/toast.service';

import { HttpClient } from '@angular/common/http';
import { Download, Inbox, LucideAngularModule, RefreshCw, Trash2 } from 'lucide-angular';
import { BatchQueueComponent } from './components/batch-queue/batch-queue.component';
import { BrollSearchModalComponent } from './components/broll-search-modal/broll-search-modal.component';
import { ChangelogModalComponent } from './components/changelog-modal/changelog-modal.component';
import { ConfirmModalComponent } from './components/confirm-modal/confirm-modal.component';
import { IaBrollModalComponent } from './components/ia-broll-modal/ia-broll-modal.component';
import { OnboardingWizardComponent } from './components/onboarding-wizard/onboarding-wizard.component';
import { SettingsViewComponent } from './components/settings-view/settings-view.component';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';
import { VersionChangelogService } from './services/version-changelog.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    CreateJobComponent,
    BatchQueueComponent,
    ProgressPanelComponent,
    ScriptEditorComponent,
    GalleryComponent,
    YoutubeModalComponent,
    LucideAngularModule,
    BrollSearchModalComponent,
    IaBrollModalComponent,
    SettingsViewComponent,
    ToastContainerComponent,
    OnboardingWizardComponent,
    ConfirmModalComponent,
    ChangelogModalComponent,
  ],
  template: `
    <div class="bg-grid"></div>
    <div class="bg-glow bg-glow-1"></div>
    <div class="bg-glow bg-glow-2"></div>
    <div class="bg-glow bg-glow-3"></div>

    <app-header
      (tabChange)="onTabChange($event)"
      (openOnboarding)="isOnboardingOpen = true"
    ></app-header>

    <main
      class="main"
      [style.max-width]="activeTab() === 'gallery' ? '1080px' : '900px'"
      style="position: relative; margin: 0 auto; padding: 48px 24px 80px; transition: max-width 0.3s ease;"
    >
      @if (activeTab() === 'create') {
        <app-create-job #createJobComp (generate)="handleCreateJob($event)"></app-create-job>

        <!-- Cola de Generación en Lote (Batch Queue en tiempo real) -->
        @if (batchQueueJobs().length > 0) {
          <app-batch-queue
            [jobs]="batchQueueJobs()"
            [selectedJobId]="currentJobId()"
            (selectJob)="onSelectBatchJob($event)"
            (jobsChange)="batchQueueJobs.set($event)"
            (goToGallery)="navigateToTab('gallery')"
            (dismissQueue)="clearBatchQueue()"
          ></app-batch-queue>
        }

        <!-- Panel de Progreso en Tiempo Real -->
        @if (currentJobId()) {
          <app-progress-panel
            #progressPanel
            [jobId]="currentJobId()"
            [batchJobs]="batchQueueJobs()"
            (selectBatchJob)="onSelectBatchJob($event)"
            (statusChange)="onJobStatusChange($event)"
            (goToGallery)="navigateToTab('gallery')"
            (openYoutube)="openYoutubeModal($event)"
          ></app-progress-panel>
        }

        <!-- Editor de Guión (Paso 1 completado) -->
        @if (
          currentJob() && (currentJobStatus() === 'step1_done' || currentJobStatus() === 'done')
        ) {
          <app-script-editor
            [job]="currentJob()"
            (continue)="handleContinue($event)"
            (regenerateScript)="handleRegenerateScript($event)"
            (generateIaBroll)="handleGenerateIaBroll($event)"
            (openBrollSearch)="handleOpenBrollSearch($event)"
          ></app-script-editor>
        }
      }

      @if (activeTab() === 'gallery') {
        <app-gallery (jobSelected)="openJobFromGallery($event)"></app-gallery>
      }

      @if (activeTab() === 'jobs') {
        <div style="margin-top: 24px;">
          <!-- Header de Mis Jobs -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;"
          >
            <h2
              style="font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; margin: 0; color: var(--text-primary);"
            >
              {{ i18n.t('jobs.title') }}
            </h2>

            <button
              (click)="refreshJobs()"
              class="btn-primary"
              style="display: flex; align-items: center; gap: 8px; font-size: 0.88rem;"
            >
              <lucide-icon [img]="RefreshCwIcon" size="16"></lucide-icon>
              {{ i18n.t('jobs.refreshBtn') }}
            </button>
          </div>

          <!-- Lista de Jobs -->
          <div style="display: flex; flex-direction: column; gap: 12px;">
            @for (j of jobsList(); track j.id) {
              <div
                (click)="openJob(j.id)"
                class="card"
                style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; cursor: pointer; transition: all 0.2s;"
              >
                <!-- Lado Izquierdo: Badge y Detalles del Guión -->
                <div style="display: flex; align-items: center; gap: 16px; flex: 1; min-width: 0;">
                  <!-- Badge del Estado -->
                  <span
                    [style.color]="getStatusColor(j.status)"
                    [style.background]="getStatusBg(j.status)"
                    [style.border-color]="getStatusBorderColor(j.status)"
                    style="font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; border: 1px solid; min-width: 70px; text-align: center; text-transform: uppercase; letter-spacing: 0.05em;"
                  >
                    {{ j.status === 'step1_done' ? i18n.t('jobs.scriptReady') : j.status }}
                  </span>

                  <!-- Detalles: Título y Fecha -->
                  <div
                    style="display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1;"
                  >
                    <div
                      style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                      [title]="j.topic"
                    >
                      {{ j.topic }}
                    </div>
                    <div style="font-size: 0.78rem; color: var(--text-secondary);">
                      {{ formatDate(j.created_at) }}
                    </div>
                  </div>
                </div>

                <!-- Lado Derecho: ID, Botón de Descarga y Botón de Eliminar -->
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span
                    style="font-family: monospace; font-size: 0.85rem; color: var(--text-muted); margin-right: 4px;"
                  >
                    {{ j.id.substring(0, 8) }}
                  </span>

                  @if (j.output_path || j.status === 'done') {
                    <a
                      [href]="'/api/output/' + j.id"
                      target="_blank"
                      (click)="$event.stopPropagation()"
                      style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.25); color: #10b981; border-radius: 8px; transition: all 0.2s;"
                      [attr.data-tooltip]="i18n.t('jobs.downloadTooltip')"
                      class="tooltip-left"
                    >
                      <lucide-icon [img]="DownloadIcon" size="18"></lucide-icon>
                    </a>
                  } @else {
                    <div
                      style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.05); color: var(--text-muted); border-radius: 8px; cursor: not-allowed;"
                      [attr.data-tooltip]="i18n.t('jobs.unavailableTooltip')"
                      class="tooltip-left"
                    >
                      <lucide-icon [img]="DownloadIcon" size="18"></lucide-icon>
                    </div>
                  }

                  <button
                    type="button"
                    (click)="deleteJob(j.id, $event)"
                    style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.25); color: #ef4444; border-radius: 8px; cursor: pointer; transition: all 0.2s;"
                    [attr.data-tooltip]="i18n.t('jobs.deleteTooltip')"
                    class="tooltip-left"
                  >
                    <lucide-icon [img]="Trash2Icon" size="18"></lucide-icon>
                  </button>
                </div>
              </div>
            } @empty {
              <div
                style="padding: 48px 24px; text-align: center; color: var(--text-secondary); background: rgba(18, 18, 30, 0.25); border: 1px dashed var(--border); border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;"
              >
                <lucide-icon
                  [img]="InboxIcon"
                  size="32"
                  style="color: var(--text-muted); opacity: 0.6;"
                ></lucide-icon>
                <span style="font-size: 0.9rem; font-weight: 500;">
                  {{ i18n.t('jobs.empty') }}
                </span>
              </div>
            }
          </div>
        </div>
      }

      @if (activeTab() === 'settings') {
        <app-settings-view
          (openOnboarding)="openOnboardingWizard()"
          (openChangelog)="isChangelogOpen = true"
        ></app-settings-view>
      }
    </main>

    <!-- Modal Global de YouTube -->
    <app-youtube-modal
      [isOpen]="isYoutubeOpen"
      [jobId]="youtubeJobId"
      (closeEvent)="isYoutubeOpen = false"
    ></app-youtube-modal>

    <!-- Modal Global de Búsqueda de Stock y Biblioteca -->
    <app-broll-search-modal
      [isOpen]="isBrollSearchOpen"
      [jobId]="currentJobId()"
      [sceneId]="selectedSceneId"
      [defaultQuery]="selectedQuery"
      [brollIndex]="selectedBrollIndex"
      [defaultTab]="selectedBrollTab"
      (closeEvent)="isBrollSearchOpen = false"
      (selected)="onBrollSelected()"
    ></app-broll-search-modal>

    <!-- Modal Global de B-roll con IA -->
    <app-ia-broll-modal
      [isOpen]="isIaBrollOpen"
      [jobId]="currentJobId()"
      [sceneId]="selectedSceneId"
      [defaultPrompt]="selectedPrompt"
      [brollIndex]="selectedBrollIndex"
      (closeEvent)="isIaBrollOpen = false"
      (generated)="onIaBrollGenerated()"
    ></app-ia-broll-modal>

    <!-- Modal de Onboarding Asistente Inicial -->
    <app-onboarding-wizard
      [isOpen]="isOnboardingOpen"
      [config]="appConfig"
      (closeEvent)="isOnboardingOpen = false"
      (completed)="onOnboardingCompleted()"
    ></app-onboarding-wizard>

    <!-- Contenedor Global de Notificaciones Toast (Con pause-on-hover) -->
    <app-toast-container></app-toast-container>

    <!-- Modal de Confirmación de Eliminación -->
    <app-confirm-modal
      [isOpen]="isDeleteJobConfirmOpen"
      [title]="i18n.t('jobs.confirmDeleteTitle')"
      [message]="i18n.t('jobs.confirmDelete')"
      (confirm)="confirmDeleteJob()"
      (cancel)="isDeleteJobConfirmOpen = false"
    ></app-confirm-modal>

    <!-- Modal de Novedades y Changelog de Versión -->
    <app-changelog-modal
      [isOpen]="isChangelogOpen"
      (closeEvent)="isChangelogOpen = false"
    ></app-changelog-modal>
  `,
})
export class AppComponent {
  activeTab = signal<'create' | 'gallery' | 'jobs' | 'settings'>('create');
  jobService = inject(JobService);
  toastService = inject(ToastService);
  i18n = inject(I18nService);
  themeService = inject(ThemeService);
  versionService = inject(VersionChangelogService);
  router = inject(Router);
  http = inject(HttpClient);

  isOnboardingOpen = false;
  isChangelogOpen = false;
  appConfig: any = {};

  constructor() {
    this.checkOnboardingStatus();

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const rawUrl = event.urlAfterRedirects.split('?')[0].replace('#', '');
        const url = rawUrl.replace(/^\/+/, '').split('/')[0];

        if (['create', 'gallery', 'jobs', 'settings'].includes(url)) {
          this.activeTab.set(url as any);

          if (url === 'jobs') {
            this.refreshJobs();
          }
        }
      }
    });
  }

  checkOnboardingStatus() {
    this.http.get<any>('/api/settings').subscribe({
      next: (config) => {
        this.appConfig = config || {};

        if (config?.APP_THEME) {
          this.themeService.setTheme(config.APP_THEME as AppTheme);
        }

        const lang = config?.APP_LANGUAGE || AppLanguage.ENGLISH;
        this.i18n.setLanguage(lang);

        if (!config?.ONBOARDING_COMPLETED) {
          this.isOnboardingOpen = true;
        } else {
          // Si el onboarding ya fue completado, verificar si hay novedades de versión tras una actualización
          if (this.versionService.shouldShowOnStartup(true)) {
            this.isChangelogOpen = true;
          }
        }
      },
      error: () => {},
    });
  }

  openOnboardingWizard() {
    this.http.get<any>('/api/settings').subscribe({
      next: (config) => {
        this.appConfig = config || {};
        this.isOnboardingOpen = true;
      },
      error: () => {
        this.isOnboardingOpen = true;
      },
    });
  }

  @ViewChild('createJobComp') createJobComp?: CreateJobComponent;
  @ViewChild('progressPanel') progressPanel?: ProgressPanelComponent;

  onOnboardingCompleted() {
    this.versionService.markVersionAsSeen();
    this.checkOnboardingStatus();
    this.createJobComp?.loadSettings();
    this.navigateToTab('create');
  }

  navigateToTab(tab: 'create' | 'gallery' | 'jobs' | 'settings') {
    this.activeTab.set(tab);
    this.router.navigate(['/' + tab]);

    if (tab === 'jobs') {
      this.refreshJobs();
    }
  }

  currentJobId = signal<string | null>(null);
  currentJobStatus = signal<string>('');
  batchQueueJobs = signal<Job[]>([]);

  currentJob = this.jobService.currentJob;
  jobsList = this.jobService.jobsList;

  isYoutubeOpen = false;
  youtubeJobId: string | null = null;

  isBrollSearchOpen = false;
  isIaBrollOpen = false;
  isDeleteJobConfirmOpen = false;
  jobToDeleteId: string | null = null;
  selectedSceneId = 0;
  selectedQuery = '';
  selectedPrompt = '';
  selectedBrollIndex: number | null = null;
  selectedBrollTab: 'stock' | 'library' = 'stock';

  handleOpenBrollSearch(evt: {
    sceneId: number;
    query: string;
    brollIndex?: number;
    defaultTab?: 'stock' | 'library';
  }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedQuery = evt.query;
    this.selectedBrollIndex = evt.brollIndex ?? null;
    this.selectedBrollTab = evt.defaultTab || 'stock';
    this.isBrollSearchOpen = true;
  }

  onBrollSelected() {
    this.isBrollSearchOpen = false;

    if (this.currentJobId()) {
      this.jobService.getJob(this.currentJobId()!).subscribe();
    }
  }

  RefreshCwIcon = RefreshCw;
  DownloadIcon = Download;
  Trash2Icon = Trash2;
  InboxIcon = Inbox;

  deleteJob(id: string, event: Event) {
    event.stopPropagation();
    this.jobToDeleteId = id;
    this.isDeleteJobConfirmOpen = true;
  }

  confirmDeleteJob() {
    if (!this.jobToDeleteId) {
      return;
    }

    const id = this.jobToDeleteId;
    this.isDeleteJobConfirmOpen = false;
    this.jobToDeleteId = null;

    this.jobService.deleteJob(id).subscribe({
      next: () => {
        this.toastService.success(this.i18n.t('jobs.deleteSuccess'));
        this.refreshJobs();
      },
      error: (err) => this.toastService.error(err.error?.error || this.i18n.t('jobs.deleteError')),
    });
  }

  refreshJobs() {
    this.jobService.getJobs().subscribe({
      next: () => this.toastService.success(this.i18n.t('jobs.refreshSuccess')),
      error: () => this.toastService.error(this.i18n.t('jobs.refreshError')),
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const months = [
        'ene',
        'feb',
        'mar',
        'abr',
        'may',
        'jun',
        'jul',
        'ago',
        'sep',
        'oct',
        'nov',
        'dic',
      ];
      const day = date.getDate();
      const month = months[date.getMonth()];
      let hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'p.m.' : 'a.m.';
      hours = hours % 12;
      hours = hours ? hours : 12;

      return `${day}-${month}, ${hours.toString().padStart(2, '0')}:${minutes} ${ampm}`;
    } catch (e) {
      return dateStr;
    }
  }

  getStatusColor(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'done' || s === 'completed') return '#10b981';
    if (s === 'failed' || s === 'error') return '#ef4444';
    if (s === 'processing' || s === 'step1_done' || s === 'generating') return '#3b82f6';

    return '#9ca3af';
  }

  getStatusBg(status: string): string {
    const s = (status || '').toLowerCase();

    if (s === 'done' || s === 'completed') return 'rgba(16, 185, 129, 0.1)';
    if (s === 'failed' || s === 'error') return 'rgba(239, 68, 68, 0.1)';

    if (s === 'processing' || s === 'step1_done' || s === 'generating') {
      return 'rgba(59, 130, 246, 0.1)';
    }

    return 'rgba(156, 163, 175, 0.1)';
  }

  getStatusBorderColor(status: string): string {
    const s = (status || '').toLowerCase();

    if (s === 'done' || s === 'completed') return 'rgba(16, 185, 129, 0.25)';
    if (s === 'failed' || s === 'error') return 'rgba(239, 68, 68, 0.25)';

    if (s === 'processing' || s === 'step1_done' || s === 'generating') {
      return 'rgba(59, 130, 246, 0.25)';
    }

    return 'rgba(156, 163, 175, 0.25)';
  }

  onTabChange(tab: 'create' | 'gallery' | 'jobs' | 'settings') {
    this.navigateToTab(tab);
  }

  scrollToProgressPanel() {
    setTimeout(() => {
      const target =
        document.querySelector('app-progress-panel') || document.querySelector('app-script-editor');

      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }
    }, 150);
  }

  handleCreateJob(evt: { payload: any; isBatch: boolean; onComplete?: () => void }) {
    if (evt.isBatch) {
      this.jobService.createBatchJob(evt.payload).subscribe({
        next: (res) => {
          this.toastService.success(this.i18n.t('jobs.batchCreated', { total: res.total }));

          if (res.jobs && res.jobs.length > 0) {
            this.batchQueueJobs.set(res.jobs);
            this.currentJobId.set(res.jobs[0].id);
            this.currentJobStatus.set(res.jobs[0].status || 'pending');
            this.jobService.getJob(res.jobs[0].id).subscribe();
            this.scrollToProgressPanel();
          }

          this.jobService.getJobs().subscribe();
          evt.onComplete?.();
        },
        error: (err) => {
          this.toastService.error(err.error?.error || this.i18n.t('jobs.batchError'));
          evt.onComplete?.();
        },
      });
    } else {
      this.jobService.createJob(evt.payload).subscribe({
        next: (res) => {
          this.currentJobId.set(res.job_id);
          this.toastService.success(this.i18n.t('jobs.created', { id: res.job_id.slice(0, 8) }));
          evt.onComplete?.();
          this.scrollToProgressPanel();
        },
        error: (err) => {
          this.toastService.error(err.error?.error || this.i18n.t('jobs.createError'));
          evt.onComplete?.();
        },
      });
    }
  }

  onSelectBatchJob(jobId: string) {
    this.currentJobId.set(jobId);
    this.jobService.getJob(jobId).subscribe();
    this.scrollToProgressPanel();
  }

  clearBatchQueue() {
    this.batchQueueJobs.set([]);
  }

  handleContinue(job: any) {
    const scriptObj = job.script || job.script_json;
    const optionsObj = job.options || job.options_json;

    const payload = {
      ...(scriptObj ? { script: scriptObj } : {}),
      ...(optionsObj?.subtitle_style ? { subtitle_style: optionsObj.subtitle_style } : {}),
      ...(optionsObj?.bgm ? { bgm: optionsObj.bgm } : {}),
      ...(optionsObj?.tts_provider ? { tts_provider: optionsObj.tts_provider } : {}),
      ...(optionsObj?.llm_provider ? { llm_provider: optionsObj.llm_provider } : {}),
      ...(optionsObj?.image_provider ? { image_provider: optionsObj.image_provider } : {}),
      ...(optionsObj?.video ? { ...optionsObj.video } : {}),
    };

    this.jobService.continuePipeline(job.id, payload).subscribe({
      next: () => {
        this.toastService.success(this.i18n.t('jobs.continueSuccess'));
        this.currentJobStatus.set('step2_audio');

        if (this.progressPanel) {
          this.progressPanel.startPolling();
        }
      },
      error: (err) =>
        this.toastService.error(err.error?.error || this.i18n.t('jobs.continueError')),
    });
  }

  handleRegenerateScript(feedback: string) {
    const job = this.currentJob();

    if (!job) return;

    this.jobService.regenerateScript(job.id, feedback).subscribe({
      next: () => {
        this.toastService.success(this.i18n.t('jobs.regenerateScript'));
        this.currentJobId.set(job.id);
        this.currentJobStatus.set('step1_script');

        if (this.progressPanel) {
          this.progressPanel.startPolling();
        }
      },
      error: (err) =>
        this.toastService.error(err.error?.error || this.i18n.t('jobs.regenerateError')),
    });
  }

  handleGenerateIaBroll(evt: { sceneId: number; prompt: string; brollIndex?: number }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedPrompt = evt.prompt;
    this.selectedBrollIndex = evt.brollIndex ?? null;
    this.isIaBrollOpen = true;
  }

  onIaBrollGenerated() {
    this.isIaBrollOpen = false;

    if (this.currentJobId()) {
      this.jobService.getJob(this.currentJobId()!).subscribe({
        next: () => this.toastService.success(this.i18n.t('jobs.brollSuccess')),
      });
    }
  }

  onJobStatusChange(status: string) {
    this.currentJobStatus.set(status);

    if (this.currentJobId()) {
      this.jobService.getJob(this.currentJobId()!).subscribe();

      // Sincronizar el estado dentro de batchQueueJobs si pertenece al lote
      const queue = this.batchQueueJobs();

      if (queue.some((job: Job) => job.id === this.currentJobId())) {
        this.batchQueueJobs.set(
          queue.map((job: Job) => (job.id === this.currentJobId() ? { ...job, status } : job)),
        );
      }
    }
  }

  openJob(id: string) {
    this.currentJobId.set(id);

    this.jobService.getJob(id).subscribe(() => {
      this.navigateToTab('create');
    });
  }

  openJobFromGallery(jobId: string) {
    this.openJob(jobId);
  }

  openYoutubeModal(jobId: string) {
    this.youtubeJobId = jobId;
    this.isYoutubeOpen = true;
  }

  getToastBorder(type: string): string {
    const map: Record<string, string> = {
      success: 'rgba(34, 197, 94, 0.4)',
      error: 'rgba(239, 68, 68, 0.4)',
      warn: 'rgba(245, 158, 11, 0.4)',
      info: 'rgba(168, 85, 247, 0.4)',
    };

    return map[type] || 'var(--border)';
  }
}
