import { CommonModule } from '@angular/common';
import { Component, inject, signal, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { CreateJobComponent } from './components/create-job/create-job.component';
import { GalleryComponent } from './components/gallery/gallery.component';
import { HeaderComponent } from './components/header/header.component';
import { ProgressPanelComponent } from './components/progress-panel/progress-panel.component';
import { ScriptEditorComponent } from './components/script-editor/script-editor.component';
import { YoutubeModalComponent } from './components/youtube-modal/youtube-modal.component';
import { JobService } from './services/job.service';
import { ToastService } from './services/toast.service';

import { Download, LucideAngularModule, RefreshCw } from 'lucide-angular';
import { BrollSearchModalComponent } from './components/broll-search-modal/broll-search-modal.component';
import { IaBrollModalComponent } from './components/ia-broll-modal/ia-broll-modal.component';
import { SettingsViewComponent } from './components/settings-view/settings-view.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    CreateJobComponent,
    ProgressPanelComponent,
    ScriptEditorComponent,
    GalleryComponent,
    YoutubeModalComponent,
    LucideAngularModule,
    BrollSearchModalComponent,
    IaBrollModalComponent,
    SettingsViewComponent,
  ],
  template: `
    <div class="bg-grid"></div>
    <div class="bg-glow bg-glow-1"></div>
    <div class="bg-glow bg-glow-2"></div>
    <div class="bg-glow bg-glow-3"></div>

    <app-header (tabChange)="onTabChange($event)"></app-header>

    <main
      class="main"
      [style.max-width]="activeTab() === 'gallery' ? '1080px' : '900px'"
      style="position: relative; margin: 0 auto; padding: 48px 24px 80px; transition: max-width 0.3s ease;"
    >
      @if (activeTab() === 'create') {
        <app-create-job (generate)="handleCreateJob($event)"></app-create-job>

        <!-- Panel de Progreso en Tiempo Real -->
        @if (currentJobId()) {
          <app-progress-panel
            #progressPanel
            [jobId]="currentJobId()"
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
              Mis Jobs
            </h2>
            <button
              (click)="refreshJobs()"
              class="btn-secondary"
              style="display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 8px; font-size: 0.88rem;"
            >
              <lucide-icon [img]="RefreshCwIcon" size="16"></lucide-icon>
              Actualizar
            </button>
          </div>

          <!-- Lista de Jobs -->
          <div style="display: flex; flex-direction: column; gap: 12px;">
            @for (j of jobsList(); track j.id) {
              <div
                (click)="openJob(j.id)"
                style="background: rgba(18, 18, 30, 0.55); border: 1px solid var(--border); border-radius: 12px; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; cursor: pointer; transition: all 0.2s;"
                onmouseover="this.style.borderColor='rgba(168, 85, 247, 0.4)'; this.style.background='rgba(18, 18, 30, 0.85)';"
                onmouseout="this.style.borderColor='var(--border)'; this.style.background='rgba(18, 18, 30, 0.55)';"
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
                    {{ j.status === 'step1_done' ? 'Guión listo' : j.status }}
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

                <!-- Lado Derecho: ID y Botón de Descarga -->
                <div style="display: flex; align-items: center; gap: 16px;">
                  <span
                    style="font-family: monospace; font-size: 0.85rem; color: var(--text-muted);"
                  >
                    {{ j.id.substring(0, 8) }}
                  </span>

                  @if (j.output_path || j.status === 'done') {
                    <a
                      [href]="'/api/output/' + j.id"
                      target="_blank"
                      (click)="$event.stopPropagation()"
                      style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.25); color: #10b981; border-radius: 8px; transition: all 0.2s;"
                      onmouseover="this.style.background='rgba(16, 185, 129, 0.2)';"
                      onmouseout="this.style.background='rgba(16, 185, 129, 0.1)';"
                      title="Descargar Video"
                    >
                      <lucide-icon [img]="DownloadIcon" size="18"></lucide-icon>
                    </a>
                  } @else {
                    <div
                      style="display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.05); color: var(--text-muted); border-radius: 8px; cursor: not-allowed;"
                      title="Video no disponible"
                    >
                      <lucide-icon [img]="DownloadIcon" size="18"></lucide-icon>
                    </div>
                  }
                </div>
              </div>
            } @empty {
              <div
                style="padding: 40px; text-align: center; color: var(--text-secondary); background: rgba(18, 18, 30, 0.35); border: 1px dashed var(--border); border-radius: 12px;"
              >
                No hay trabajos registrados todavía.
              </div>
            }
          </div>
        </div>
      }

      @if (activeTab() === 'settings') {
        <app-settings-view></app-settings-view>
      }
    </main>

    <!-- Modal Global de YouTube -->
    <app-youtube-modal
      [isOpen]="isYoutubeOpen"
      [jobId]="youtubeJobId"
      (closeEvent)="isYoutubeOpen = false"
    ></app-youtube-modal>

    <!-- Modal Global de Búsqueda de Stock -->
    <app-broll-search-modal
      [isOpen]="isBrollSearchOpen"
      [jobId]="currentJobId()"
      [sceneId]="selectedSceneId"
      [defaultQuery]="selectedQuery"
      (closeEvent)="isBrollSearchOpen = false"
      (selected)="onBrollSelected()"
    ></app-broll-search-modal>

    <!-- Modal Global de B-roll con IA -->
    <app-ia-broll-modal
      [isOpen]="isIaBrollOpen"
      [jobId]="currentJobId()"
      [sceneId]="selectedSceneId"
      [defaultPrompt]="selectedPrompt"
      (closeEvent)="isIaBrollOpen = false"
      (generated)="onIaBrollGenerated()"
    ></app-ia-broll-modal>

    <!-- Toast Notifications global container -->
    <div
      style="position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 8px; max-width: 360px;"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [style.border-color]="getToastBorder(toast.type)"
          style="background: rgba(18, 18, 30, 0.95); backdrop-filter: blur(10px); border: 1px solid; border-radius: var(--radius-sm); padding: 12px 16px; color: var(--text-primary); font-size: 0.88rem; box-shadow: 0 4px 20px rgba(0,0,0,0.5); display: flex; justify-content: space-between; align-items: center; gap: 10px; animation: slideIn 0.2s ease-out;"
        >
          <span>{{ toast.message }}</span>
          <button
            (click)="toastService.remove(toast.id)"
            style="background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 0;"
          >
            &times;
          </button>
        </div>
      }
    </div>
  `,
})
export class AppComponent {
  activeTab = signal<'create' | 'gallery' | 'jobs' | 'settings'>('create');
  jobService = inject(JobService);
  toastService = inject(ToastService);
  router = inject(Router);

  constructor() {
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

  navigateToTab(tab: 'create' | 'gallery' | 'jobs' | 'settings') {
    this.activeTab.set(tab);
    this.router.navigate(['/' + tab]);

    if (tab === 'jobs') {
      this.refreshJobs();
    }
  }

  currentJobId = signal<string | null>(null);
  currentJobStatus = signal<string>('');

  @ViewChild('progressPanel') progressPanel?: ProgressPanelComponent;

  currentJob = this.jobService.currentJob;
  jobsList = this.jobService.jobsList;

  isYoutubeOpen = false;
  youtubeJobId: string | null = null;

  isBrollSearchOpen = false;
  isIaBrollOpen = false;
  selectedSceneId = 0;
  selectedQuery = '';
  selectedPrompt = '';

  handleOpenBrollSearch(evt: { sceneId: number; query: string }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedQuery = evt.query;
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

  refreshJobs() {
    this.jobService.getJobs().subscribe({
      next: () => this.toastService.success('Historial de trabajos actualizado'),
      error: () => this.toastService.error('Error al actualizar el historial'),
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
    if (s === 'processing' || s === 'step1_done' || s === 'generating')
      return 'rgba(59, 130, 246, 0.1)';
    return 'rgba(156, 163, 175, 0.1)';
  }

  getStatusBorderColor(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'done' || s === 'completed') return 'rgba(16, 185, 129, 0.25)';
    if (s === 'failed' || s === 'error') return 'rgba(239, 68, 68, 0.25)';
    if (s === 'processing' || s === 'step1_done' || s === 'generating')
      return 'rgba(59, 130, 246, 0.25)';
    return 'rgba(156, 163, 175, 0.25)';
  }

  onTabChange(tab: 'create' | 'gallery' | 'jobs' | 'settings') {
    this.navigateToTab(tab);
  }

  handleCreateJob(evt: { payload: any; isBatch: boolean; onComplete?: () => void }) {
    if (evt.isBatch) {
      this.jobService.createBatchJob(evt.payload).subscribe({
        next: (res) => {
          this.toastService.success(`Batch creado: ${res.total} jobs en cola secuencial`);
          this.navigateToTab('jobs');
          this.jobService.getJobs().subscribe();
          evt.onComplete?.();
        },
        error: (err) => {
          this.toastService.error(err.error?.error || 'Error al crear el lote');
          evt.onComplete?.();
        },
      });
    } else {
      this.jobService.createJob(evt.payload).subscribe({
        next: (res) => {
          this.currentJobId.set(res.job_id);
          this.toastService.success(`Job creado: ${res.job_id.slice(0, 8)}...`);
          evt.onComplete?.();
        },
        error: (err) => {
          this.toastService.error(err.error?.error || 'Error al crear el video');
          evt.onComplete?.();
        },
      });
    }
  }

  handleContinue(job: any) {
    const scriptObj = job.script || job.script_json;

    let settingsPayload: any = {};
    try {
      const raw = localStorage.getItem('short_ia_create_job_settings');

      if (raw) {
        const s = JSON.parse(raw);
        settingsPayload = {
          tts_provider: s.ttsProvider || undefined,
          llm_provider: s.llmProvider || undefined,
          image_provider: s.imageProvider || undefined,
          tone: s.tone || undefined,
          language: s.language || undefined,
          subtitle_style: {
            font_name: s.subFont || undefined,
            font_size: s.subSize ? Number(s.subSize) : undefined,
            position: s.subPosition || undefined,
            primary_color: s.subPrimaryColor || undefined,
            active_color: s.subActiveColor || undefined,
            words_per_block: s.subWords ? Number(s.subWords) : undefined,
            uppercase: s.subUppercase !== undefined ? Boolean(s.subUppercase) : undefined,
          },
          bgm: {
            mode: s.bgmMode || undefined,
            filename: s.bgmTrack || undefined,
            volume: s.bgmVolume !== undefined ? Number(s.bgmVolume) : undefined,
          },
        };
      }
    } catch {
      // Ignorar error si localStorage no existe
    }

    const payload = {
      ...(scriptObj ? { script: scriptObj } : {}),
      ...settingsPayload,
    };

    this.jobService.continuePipeline(job.id, payload).subscribe({
      next: () => {
        this.toastService.success('¡Generación de video continuada!');
        this.currentJobStatus.set('step2_audio');

        if (this.progressPanel) {
          this.progressPanel.startPolling();
        }
      },
      error: (err) => this.toastService.error(err.error?.error || 'Error al continuar'),
    });
  }

  handleRegenerateScript(feedback: string) {
    const job = this.currentJob();
    if (!job) return;
    this.jobService.regenerateScript(job.id, feedback).subscribe({
      next: () => {
        this.toastService.success('Regenerando guión con IA...');
        this.currentJobId.set(job.id);
      },
      error: (err) => this.toastService.error(err.error?.error || 'Error al regenerar guión'),
    });
  }

  handleGenerateIaBroll(evt: { sceneId: number; prompt: string }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedPrompt = evt.prompt;
    this.isIaBrollOpen = true;
  }

  onIaBrollGenerated() {
    this.isIaBrollOpen = false;
    if (this.currentJobId()) {
      this.jobService.getJob(this.currentJobId()!).subscribe({
        next: () => this.toastService.success('B-Roll generado correctamente'),
      });
    }
  }

  onJobStatusChange(status: string) {
    this.currentJobStatus.set(status);
    if (this.currentJobId()) {
      this.jobService.getJob(this.currentJobId()!).subscribe();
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
