import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { CreateJobComponent } from './components/create-job/create-job.component';
import { GalleryComponent } from './components/gallery/gallery.component';
import { HeaderComponent } from './components/header/header.component';
import { ProgressPanelComponent } from './components/progress-panel/progress-panel.component';
import { ScriptEditorComponent } from './components/script-editor/script-editor.component';
import { YoutubeModalComponent } from './components/youtube-modal/youtube-modal.component';
import { JobService } from './services/job.service';
import { ToastService } from './services/toast.service';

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
      style="position: relative; z-index: 1; margin: 0 auto; padding: 48px 24px 80px; transition: max-width 0.3s ease;"
    >
      @if (activeTab() === 'create') {
        <app-create-job (generate)="handleCreateJob($event)"></app-create-job>

        <!-- Panel de Progreso en Tiempo Real -->
        @if (currentJobId()) {
          <app-progress-panel
            [jobId]="currentJobId()"
            (statusChange)="onJobStatusChange($event)"
            (goToGallery)="activeTab.set('gallery')"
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
          ></app-script-editor>
        }
      }

      @if (activeTab() === 'gallery') {
        <app-gallery (jobSelected)="openJobFromGallery($event)"></app-gallery>
      }

      @if (activeTab() === 'jobs') {
        <div style="margin-top: 24px;">
          <h2 style="font-family: var(--font-display); font-size: 1.5rem; margin-bottom: 20px;">
            📋 Historial de Trabajos
          </h2>
          <div class="card">
            <table
              style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;"
            >
              <thead>
                <tr style="border-bottom: 1px solid var(--border); color: var(--text-secondary);">
                  <th style="padding: 12px;">ID</th>
                  <th style="padding: 12px;">Tema</th>
                  <th style="padding: 12px;">Estado</th>
                  <th style="padding: 12px;">Acción</th>
                </tr>
              </thead>
              <tbody>
                @for (j of jobsList(); track j.id) {
                  <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <td style="padding: 12px; font-family: monospace;">
                      {{ j.id.substring(0, 8) }}
                    </td>
                    <td style="padding: 12px;">{{ j.topic }}</td>
                    <td style="padding: 12px;">
                      <span class="badge">{{ j.status }}</span>
                    </td>
                    <td style="padding: 12px;">
                      <button class="btn-copy" (click)="openJob(j.id)">Abrir</button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td
                      colspan="4"
                      style="padding: 24px; text-align: center; color: var(--text-secondary);"
                    >
                      No hay trabajos registrados todavía.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </main>

    <!-- Modal Global de YouTube -->
    <app-youtube-modal
      [isOpen]="isYoutubeOpen"
      [jobId]="youtubeJobId"
      (closeEvent)="isYoutubeOpen = false"
    ></app-youtube-modal>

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
  activeTab = signal<'create' | 'gallery' | 'jobs'>('create');
  jobService = inject(JobService);
  toastService = inject(ToastService);

  currentJobId = signal<string | null>(null);
  currentJobStatus = signal<string>('');

  currentJob = this.jobService.currentJob;
  jobsList = this.jobService.jobsList;

  isYoutubeOpen = false;
  youtubeJobId: string | null = null;

  onTabChange(tab: 'create' | 'gallery' | 'jobs') {
    this.activeTab.set(tab);
    if (tab === 'jobs') {
      this.jobService.getJobs().subscribe();
    }
  }

  handleCreateJob(evt: { payload: any; isBatch: boolean }) {
    if (evt.isBatch) {
      this.jobService.createBatchJob(evt.payload).subscribe({
        next: (res) => {
          this.toastService.success(`Batch creado: ${res.total} jobs en cola secuencial`);
          this.activeTab.set('jobs');
          this.jobService.getJobs().subscribe();
        },
        error: (err) => this.toastService.error(err.error?.error || 'Error al crear el lote'),
      });
    } else {
      this.jobService.createJob(evt.payload).subscribe({
        next: (res) => {
          this.currentJobId.set(res.job_id);
          this.toastService.success(`Job creado: ${res.job_id.slice(0, 8)}...`);
        },
        error: (err) => this.toastService.error(err.error?.error || 'Error al crear el video'),
      });
    }
  }

  handleContinue(job: any) {
    this.jobService.continuePipeline(job.id, { script: job.script_json }).subscribe({
      next: () => {
        this.toastService.success('¡Generación de video continuada!');
        this.currentJobId.set(job.id);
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
    const job = this.currentJob();
    if (!job) return;
    this.jobService.regenerateBrollIa(job.id, evt.sceneId, evt.prompt).subscribe({
      next: () => {
        this.toastService.success('Generando B-Roll con IA...');
        this.currentJobId.set(job.id);
      },
      error: (err) => this.toastService.error(err.error?.error || 'Error al generar B-Roll'),
    });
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
      this.activeTab.set('create');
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
