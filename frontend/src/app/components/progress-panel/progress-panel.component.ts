import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Check,
  Download,
  Film,
  LucideAngularModule,
  RefreshCw,
  Terminal,
  Trash2,
  Youtube,
  Zap,
} from 'lucide-angular';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-progress-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (jobId) {
      <div class="card" style="margin-top: 24px;">
        <!-- Header: ID + Status -->
        <div
          style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;"
        >
          <div
            style="font-family: monospace; font-size: 0.8rem; font-weight: 700; background: rgba(168,85,247,0.15); border: 1px solid rgba(168,85,247,0.3); color: var(--accent-1); padding: 4px 10px; border-radius: 999px;"
          >
            JOB · {{ jobId.slice(0, 8).toUpperCase() }}
          </div>
          <div style="font-size: 0.88rem; color: var(--text-secondary);">{{ statusText }}</div>
        </div>

        <!-- Steps Track -->
        <div
          style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px;"
        >
          @for (step of steps; track step.key; let last = $last) {
            <div style="display: flex; align-items: center; flex: 1; min-width: 0;">
              <div
                style="display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0; min-width: 70px;"
              >
                <div
                  [style.background]="getStepBg(step.key)"
                  [style.border-color]="getStepBorder(step.key)"
                  style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid; display: flex; align-items: center; justify-content: center; transition: all 0.3s; font-size: 0.8rem; font-weight: 700; box-shadow: 0 0 10px rgba(0,0,0,0.2);"
                >
                  @if (getStepStatus(step.key) === 'done') {
                    <lucide-icon
                      [img]="CheckIcon"
                      size="14"
                      style="color: #22c55e; stroke-width: 3;"
                    ></lucide-icon>
                  } @else if (getStepStatus(step.key) === 'active') {
                    <div
                      style="width: 12px; height: 12px; border-radius: 50%; background: var(--accent-1); animation: pulse 1.5s infinite;"
                    ></div>
                  } @else {
                    <span style="color: var(--text-muted);">{{ step.num }}</span>
                  }
                </div>

                <div style="text-align: center;">
                  <div
                    style="font-size: 0.65rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;"
                  >
                    PASO {{ step.num }}
                  </div>
                  <div
                    [style.color]="getStepTextColor(step.key)"
                    [style.font-weight]="getStepTextWeight(step.key)"
                    style="font-size: 0.78rem; white-space: nowrap; margin-top: 1px; transition: color 0.3s;"
                  >
                    {{ step.name }}
                  </div>
                </div>
              </div>

              @if (!last) {
                <div
                  [style.background]="getConnectorBg(step.key)"
                  style="flex: 1; height: 3px; margin: 0 6px; transition: background 0.3s; margin-bottom: 26px; border-radius: 99px;"
                ></div>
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
              Consola de Proceso en Tiempo Real
            </span>
            <button
              (click)="clearLogs()"
              style="background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; padding: 2px;"
              data-tooltip="Limpiar consola"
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
                Consola lista. Esperando eventos del pipeline...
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
              ¡Guión listo! Revisa y edita las escenas antes de generar el video.
            </div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 14px;">
              Haz clic en "Guardar Cambios y Generar Video" en el editor de abajo, o usa la IA para
              ajustar el guión.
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
              ¡Video generado con éxito!
            </div>

            <!-- Reproductor de Video -->
            <div
              style="position: relative; width: 220px; aspect-ratio: 9/16; margin: 0 auto; border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border); background: #000; box-shadow: 0 10px 25px rgba(0,0,0,0.4);"
            >
              <video
                [src]="'/api/output/' + jobId + '/stream'"
                style="width: 100%; height: 100%; object-fit: cover;"
                controls
                playsinline
              ></video>
            </div>

            <!-- Acciones -->
            <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
              <a
                [href]="'/api/output/' + jobId"
                download
                class="btn-primary"
                style="text-decoration: none; display: inline-flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="DownloadIcon" size="16"></lucide-icon>
                Descargar Video
              </a>

              <button
                class="btn-primary"
                (click)="onPublishYoutube()"
                style="background: #e50914; border: none; box-shadow: 0 4px 12px rgba(229,9,20,0.3); display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="YoutubeIcon" size="16"></lucide-icon>
                Publicar en YouTube
              </button>

              <button
                class="btn-secondary"
                (click)="navigateToGallery()"
                style="display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="FilmIcon" size="16"></lucide-icon>
                Ver Galería
              </button>
            </div>
          </div>
        }

        <!-- Error -->
        @if (status === 'failed' && errorMsg) {
          <div
            style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: var(--radius-sm); padding: 14px; color: #ef4444;"
          >
            <strong>Error:</strong> {{ errorMsg }}
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      @keyframes pulse {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.5;
          transform: scale(0.8);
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

  @Input() jobId: string | null = null;
  @Output() statusChange = new EventEmitter<string>();
  @Output() goToGallery = new EventEmitter<void>();
  @Output() openYoutube = new EventEmitter<string>();

  status = '';
  statusText = 'Iniciando...';
  errorMsg = '';
  logs: any[] = [];

  steps = [
    { key: 'step1', num: 1, name: 'Guión IA' },
    { key: 'step2', num: 2, name: 'Audio TTS' },
    { key: 'step3', num: 3, name: 'B-Roll' },
    { key: 'step4', num: 4, name: 'Subtítulos' },
    { key: 'step5', num: 5, name: 'Procesar' },
    { key: 'step6', num: 6, name: 'Renderizar' },
  ];

  private pollInterval: any = null;
  private logInterval: any = null;

  constructor(private jobService: JobService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['jobId'] && this.jobId) {
      this.status = '';
      this.logs = [];
      this.errorMsg = '';
      this.statusText = 'Iniciando...';
      this.startPolling();
    }
  }

  ngOnDestroy() {
    this.stopAll();
  }

  startPolling() {
    this.stopAll();
    this.pollLogs();
    this.pollInterval = setInterval(() => this.fetchStatus(), 2000);
    this.logInterval = setInterval(() => this.pollLogs(), 3000);
    this.fetchStatus();
  }

  fetchStatus() {
    if (!this.jobId) return;
    this.jobService.getJob(this.jobId).subscribe({
      next: (job) => {
        this.status = job.status;
        this.statusText = this.getStatusText(job.status);
        this.errorMsg = job.error || '';
        this.statusChange.emit(job.status);

        if (job.status === 'done' || job.status === 'failed' || job.status === 'step1_done') {
          clearInterval(this.pollInterval);
          this.pollInterval = null;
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
        }
      },
    });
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
    const statusMap: Record<string, number> = {
      pending: 0,
      step1_done: 1,
      step2_done: 2,
      step3_done: 3,
      step4_done: 4,
      step5_done: 5,
      done: 6,
      failed: 0,
    };
    const processingMap: Record<string, number> = {
      processing_step1: 1,
      generating_audio: 2,
      processing_broll: 3,
      generating_subtitles: 4,
      preprocessing: 5,
      rendering: 6,
    };

    const currentStep = statusMap[this.status] ?? processingMap[this.status] ?? 0;
    const isProcessing = this.status in processingMap;

    if (isProcessing && processingMap[this.status] === stepNum) return 'active';
    if (currentStep >= stepNum) return 'done';
    return 'pending';
  }

  getStepBg(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    if (s === 'done') return 'rgba(34,197,94,0.1)';
    if (s === 'active') return 'rgba(168,85,247,0.15)';
    return 'rgba(255,255,255,0.03)';
  }

  getStepBorder(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    if (s === 'done') return '#22c55e';
    if (s === 'active') return 'var(--accent-1)';
    return 'rgba(255,255,255,0.1)';
  }

  getConnectorBg(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    if (s === 'done') {
      return 'linear-gradient(90deg, #22c55e 0%, var(--accent-1) 100%)';
    }
    return 'rgba(255,255,255,0.08)';
  }

  getStepTextColor(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    if (s === 'done') return '#22c55e';
    if (s === 'active') return 'var(--accent-1)';
    return 'var(--text-secondary)';
  }

  getStepTextWeight(stepKey: string): string {
    const s = this.getStepStatus(stepKey);
    return s === 'pending' ? '500' : '700';
  }

  getStatusText(status: string): string {
    const map: Record<string, string> = {
      pending: 'En cola...',
      processing_step1: 'Generando guión con IA...',
      step1_done: '¡Guión listo! Esperando confirmación',
      generating_audio: 'Generando audio TTS...',
      step2_done: 'Audio generado',
      processing_broll: 'Buscando y procesando B-Roll...',
      step3_done: 'B-Roll listo',
      generating_subtitles: 'Generando subtítulos...',
      step4_done: 'Subtítulos listos',
      preprocessing: 'Preprocesando clips...',
      step5_done: 'Clips procesados',
      rendering: 'Renderizando video final...',
      done: '¡Video listo!',
      failed: 'Error en el proceso',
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
