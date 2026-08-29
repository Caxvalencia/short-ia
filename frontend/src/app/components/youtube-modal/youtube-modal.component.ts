import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { ExternalLink, LucideAngularModule, X, Youtube } from 'lucide-angular';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-youtube-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 500px; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.2rem; display: flex; align-items: center; gap: 8px; color: #ef4444; margin: 0;"
            >
              <lucide-icon [img]="YoutubeIcon" size="20"></lucide-icon>
              Publicar Video en YouTube
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              [disabled]="status === 'uploading'"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Body -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="font-size: 0.9rem; color: var(--text-secondary);">
              Estado actual:
              <strong style="color: var(--text-primary);">{{ statusMessage }}</strong>
            </div>

            <!-- Barra de Progreso -->
            <div
              style="width: 100%; height: 8px; background: rgba(255,255,255,0.1); border-radius: 4px; overflow: hidden;"
            >
              <div
                [style.width.%]="progress"
                [style.background]="status === 'failed' ? '#ef4444' : '#e50914'"
                style="height: 100%; transition: width 0.3s ease;"
              ></div>
            </div>

            <div
              style="text-align: right; font-size: 0.8rem; font-weight: 700; color: var(--text-muted);"
            >
              {{ progress }}%
            </div>

            <!-- Resultado final -->
            @if (status === 'success') {
              <div
                style="background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.3); border-radius: var(--radius-sm); padding: 14px; color: #22c55e;"
              >
                <div style="font-weight: 700; margin-bottom: 4px;">
                  ¡Video publicado exitosamente!
                </div>
                <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 10px;">
                  Tu Short ya está disponible públicamente en YouTube.
                </div>
                <a
                  [href]="'https://youtu.be/' + videoId"
                  target="_blank"
                  class="btn-primary"
                  style="text-decoration: none; display: inline-flex; align-items: center; gap: 6px; background: #e50914; border: none; padding: 8px 14px; font-size: 0.85rem;"
                >
                  <lucide-icon [img]="ExternalLinkIcon" size="14"></lucide-icon>
                  Ver en YouTube
                </a>
              </div>
            }

            @if (status === 'failed') {
              <div
                style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: var(--radius-sm); padding: 14px; color: #ef4444;"
              >
                <div style="font-weight: 700; margin-bottom: 4px;">Error en la publicación</div>
                <div style="font-size: 0.85rem;">
                  {{ errorMessage || 'No se pudo subir el video a YouTube.' }}
                </div>
              </div>
            }
          </div>

          <!-- Footer -->
          <div style="margin-top: 24px; display: flex; justify-content: flex-end;">
            <button class="btn-secondary" (click)="close()" [disabled]="status === 'uploading'">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class YoutubeModalComponent implements OnInit, OnChanges, OnDestroy {
  YoutubeIcon = Youtube;
  XIcon = X;
  ExternalLinkIcon = ExternalLink;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Output() closeEvent = new EventEmitter<void>();

  status: 'idle' | 'uploading' | 'success' | 'failed' = 'idle';
  statusMessage = 'Iniciando subida...';
  progress = 0;
  videoId: string | null = null;
  errorMessage: string | null = null;

  private pollInterval: any = null;

  constructor(private jobService: JobService) {}

  ngOnInit() {
    if (this.isOpen && this.jobId) {
      this.startUpload();
    }
  }

  ngOnChanges(changes: any) {
    if (changes.isOpen) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }

    if (changes.isOpen && this.isOpen && this.jobId) {
      // Reiniciar estado antes de iniciar una nueva subida
      this.status = 'idle';
      this.statusMessage = 'Iniciando subida...';
      this.progress = 0;
      this.videoId = null;
      this.errorMessage = null;
      this.startUpload();
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
    this.stopPolling();
  }

  startUpload() {
    if (!this.jobId) return;

    this.status = 'uploading';
    this.statusMessage = 'Conectando con la API de YouTube...';
    this.progress = 5;

    this.jobService.publishYoutube(this.jobId).subscribe({
      next: () => {
        this.startPolling();
      },
      error: (err) => {
        this.status = 'failed';
        this.errorMessage = err.error?.error || 'Debes autenticar la cuenta de YouTube primero.';
      },
    });
  }

  startPolling() {
    this.stopPolling();
    this.pollInterval = setInterval(() => {
      if (!this.jobId) return;
      this.jobService.getYoutubeUploadStatus(this.jobId).subscribe({
        next: (data) => {
          if (data.status === 'uploading') {
            this.status = 'uploading';
            this.progress = data.progress || 10;
            this.statusMessage = 'Subiendo paquete de video y metadatos...';
          } else if (data.status === 'success') {
            this.status = 'success';
            this.progress = 100;
            this.statusMessage = '¡Completado!';
            this.videoId = data.videoId;
            this.stopPolling();
          } else if (data.status === 'failed') {
            this.status = 'failed';
            this.errorMessage = data.error || 'Subida fallida';
            this.stopPolling();
          }
        },
        error: () => {
          this.status = 'failed';
          this.errorMessage = 'No se pudo consultar el estado de la subida.';
          this.stopPolling();
        },
      });
    }, 1500);
  }

  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  close() {
    document.body.style.overflow = '';
    this.stopPolling();
    this.closeEvent.emit();
  }
}
