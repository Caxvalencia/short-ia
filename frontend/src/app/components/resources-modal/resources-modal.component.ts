import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  Clapperboard,
  Folder,
  ImageOff,
  LucideAngularModule,
  Mic,
  RotateCw,
  Smartphone,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-resources-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 900px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.2rem; background: linear-gradient(135deg, #06b6d4, #3b82f6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0; display: flex; align-items: center; gap: 8px;"
            >
              <lucide-icon [img]="FolderIcon" size="20" style="color: #06b6d4;"></lucide-icon>
              {{ i18n.t('resourcesModal.title') }}
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Body -->
          <div
            style="flex: 1; overflow-x: hidden; overflow-y: auto; display: flex; flex-direction: column; gap: 16px;"
          >
            @if (loading) {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                ⏳ {{ i18n.t('resourcesModal.loading') }}
              </div>
            } @else if (job && escenas.length > 0) {
              <!-- BGM General Header -->
              <div
                style="background: rgba(255,255,255,0.02); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px 16px;"
              >
                <h4
                  style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin: 0 0 6px;"
                >
                  {{ i18n.t('resourcesModal.bgmHeader') }}
                </h4>
                <div style="font-family: monospace; font-size: 0.85rem; color: var(--accent-2);">
                  {{ getBgmTitle() }}
                </div>
                <div style="color: var(--text-muted); font-size: 0.75rem; margin-top: 4px;">
                  {{ getBgmDetail() }}
                </div>
              </div>

              <!-- Lista de Escenas -->
              @for (escena of escenas; track escena.id) {
                <div
                  style="border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; background: var(--bg-card); box-shadow: var(--shadow);"
                >
                  <div
                    style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 8px; margin-bottom: 12px;"
                  >
                    <span
                      style="font-size: 0.78rem; font-weight: 700; color: var(--accent-1); background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 999px; padding: 2px 10px; text-transform: uppercase;"
                    >
                      {{ i18n.t('resourcesModal.sceneBadge', { id: escena.id }) }}
                    </span>

                    <span style="font-size: 0.8rem; color: var(--text-secondary);">
                      {{ escena.duracion_escena_segundos }}s {{ i18n.t('resourcesModal.planned') }}
                      {{
                        escena.duracion_audio_real_ms
                          ? '(' +
                            (escena.duracion_audio_real_ms / 1000).toFixed(2) +
                            's ' +
                            i18n.t('resourcesModal.real') +
                            ')'
                          : ''
                      }}
                    </span>
                  </div>

                  <div
                    style="display: grid; grid-template-columns: 1fr 220px; gap: 16px; align-items: start;"
                  >
                    <!-- Columna Izquierda: Información de textos y audios -->
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                      <div>
                        <strong
                          style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                        >
                          <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                          {{ i18n.t('resourcesModal.voiceTextLabel') }}
                        </strong>

                        <div
                          style="font-size: 0.88rem; color: var(--text-primary); background: rgba(0,0,0,0.3); padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05);"
                        >
                          "{{ escena.texto_voz }}"
                        </div>

                        <audio
                          controls
                          [src]="getAudioUrl(escena.id)"
                          style="width: 100%; height: 36px; margin-top: 6px;"
                          preload="metadata"
                        ></audio>

                        <button
                          class="btn-copy"
                          (click)="regenerateAudio(escena)"
                          [disabled]="regeneratingAudio.has(escena.id)"
                          style="width: 100%; justify-content: center; font-size: 0.72rem; padding: 5px 10px; margin-top: 4px; gap: 5px; background: rgba(99,102,241,0.12); border-color: rgba(99,102,241,0.35); color: #818cf8; font-weight: 600;"
                        >
                          @if (regeneratingAudio.has(escena.id)) {
                            <span
                              style="display:inline-block;animation:spin 1s linear infinite;font-size:12px;"
                              >↻</span
                            >
                            {{ i18n.t('resourcesModal.regeneratingAudio') }}
                          } @else {
                            <lucide-icon [img]="RotateCwIcon" size="12"></lucide-icon>
                            {{ i18n.t('resourcesModal.regenerateAudioBtn') }}
                          }
                        </button>
                      </div>

                      <div>
                        <strong
                          style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                        >
                          <lucide-icon [img]="SmartphoneIcon" size="14"></lucide-icon>
                          {{ i18n.t('resourcesModal.screenTextLabel') }}
                        </strong>

                        <div
                          style="font-size: 0.82rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(245, 158, 11, 0.2);"
                        >
                          "{{ escena.texto_pantalla }}"
                        </div>
                      </div>

                      <div>
                        <strong
                          style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                        >
                          <lucide-icon [img]="ClapperboardIcon" size="14"></lucide-icon>
                          {{ i18n.t('resourcesModal.brollPromptLabel') }}
                        </strong>

                        <div
                          style="font-size: 0.8rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(6, 182, 212, 0.2);"
                        >
                          "{{ escena.descripcion_visual_broll }}"
                        </div>
                      </div>

                      <div
                        style="font-family: monospace; font-size: 0.72rem; color: var(--text-muted); word-break: break-all;"
                      >
                        <strong>{{ i18n.t('resourcesModal.original') }}:</strong>
                        {{ escena.broll_path || 'N/A' }}<br />
                        <strong>{{ i18n.t('resourcesModal.processed') }}:</strong>
                        {{ escena.broll_preprocessed_path || 'N/A' }}
                      </div>
                    </div>

                    <!-- Columna Derecha: Preview multimedia y Acciones -->
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                      <div
                        style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15);"
                      >
                        @if (escena.broll_preprocessed_path || escena.broll_path) {
                          @if (isImagePreview(escena)) {
                            <img
                              [src]="getMediaUrl(escena.id)"
                              style="width: 100%; height: 100%; object-fit: cover;"
                            />
                          } @else {
                            <video
                              [src]="getMediaUrl(escena.id)"
                              style="width: 100%; height: 100%; object-fit: cover;"
                              controls
                              playsinline
                              preload="metadata"
                            ></video>
                          }
                        } @else {
                          <div
                            style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.75rem;"
                          >
                            <lucide-icon [img]="ImageOffIcon" size="20"></lucide-icon>
                            {{ i18n.t('resourcesModal.noAsset') }}
                          </div>
                        }
                      </div>

                      <!-- Acciones de B-Roll por Escena -->
                      <div style="display: flex; flex-direction: column; gap: 6px;">
                        <button
                          class="btn-copy"
                          (click)="triggerIaBroll(escena)"
                          style="justify-content: center; font-size: 0.75rem; padding: 6px 10px; background: rgba(168, 85, 247, 0.15); border-color: rgba(168, 85, 247, 0.4); color: #a855f7; font-weight: 600; gap: 4px;"
                        >
                          <lucide-icon [img]="SparklesIcon" size="12"></lucide-icon>
                          {{ i18n.t('resourcesModal.generateIaBtn') }}
                        </button>

                        <div style="display: flex; gap: 6px;">
                          <button
                            class="btn-copy"
                            (click)="triggerStockSearch(escena)"
                            style="flex: 1; justify-content: center; font-size: 0.72rem; padding: 5px; background: rgba(6, 182, 212, 0.1); border-color: rgba(6, 182, 212, 0.3); color: #06b6d4; gap: 4px;"
                          >
                            <lucide-icon [img]="VideoIcon" size="12"></lucide-icon>
                            {{ i18n.t('resourcesModal.stockBtn') }}
                          </button>

                          <button
                            class="btn-copy"
                            (click)="fileInput.click()"
                            style="flex: 1; justify-content: center; font-size: 0.72rem; padding: 5px; gap: 4px;"
                          >
                            <lucide-icon [img]="UploadIcon" size="12"></lucide-icon>
                            {{ i18n.t('resourcesModal.localBtn') }}
                          </button>

                          <input
                            #fileInput
                            type="file"
                            accept="video/*,image/*"
                            style="display: none;"
                            (change)="onLocalFileUpload($event, escena.id)"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              }
            } @else {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                {{ i18n.t('resourcesModal.noScenes') }}
              </div>
            }
          </div>

          <!-- Footer -->
          <div
            style="display: flex; justify-content: flex-end; margin-top: 16px; border-top: 1px solid var(--border); padding-top: 12px;"
          >
            <button class="btn-secondary" (click)="close()">
              {{ i18n.t('resourcesModal.closeBtn') }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ResourcesModalComponent {
  FolderIcon = Folder;
  XIcon = X;
  SparklesIcon = Sparkles;
  VideoIcon = Video;
  UploadIcon = Upload;
  ImageOffIcon = ImageOff;
  MicIcon = Mic;
  SmartphoneIcon = Smartphone;
  ClapperboardIcon = Clapperboard;
  RotateCwIcon = RotateCw;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() reloadTrigger = 0;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() openIaBroll = new EventEmitter<{ sceneId: number; prompt: string }>();
  @Output() openBrollSearch = new EventEmitter<{ sceneId: number; query: string }>();
  @Output() resourceUpdated = new EventEmitter<void>();

  job: any = null;
  loading = false;
  regeneratingAudio = new Set<number>();
  /** Cache de URLs con timestamp para evitar que el browser reutilice audio cacheado */
  audioCacheKey: Record<number, number> = {};

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    public i18n: I18nService,
  ) {}

  get escenas(): any[] {
    if (!this.job) return [];

    return this.job.script?.escenas || this.job.script_json?.escenas || [];
  }

  ngOnChanges() {
    // Recargar siempre que la modal esté abierta y tengamos jobId
    // (cubre apertura inicial y cuando reloadTrigger cambia tras asignar B-roll)
    if (this.isOpen && this.jobId) {
      this.loadJobDetails();
    }
  }

  loadJobDetails() {
    if (!this.jobId) return;
    this.loading = true;
    this.jobService.getJob(this.jobId).subscribe({
      next: (j) => {
        this.job = j;
        this.loading = false;
      },
      error: () => {
        this.toast.error(this.i18n.t('resourcesModal.loadError'));
        this.loading = false;
      },
    });
  }

  close() {
    this.closeEvent.emit();
  }

  isImageFile(path?: string): boolean {
    if (!path) return false;
    return /\.(jpg|jpeg|png|webp)$/i.test(path);
  }

  getBgmTitle(): string {
    if (!this.job) return '';
    const opts =
      this.job.options ||
      this.job.options_json ||
      this.job.script?.options ||
      this.job.script_json?.options ||
      {};
    const bgm = opts.bgm || { mode: 'tone' };

    switch (bgm.mode) {
      case 'none':
        return this.i18n.t('resourcesModal.bgmNoMusic');
      case 'freesound':
        return this.i18n.t('resourcesModal.bgmFreesound');
      case 'specific':
        return this.i18n.t('resourcesModal.bgmSpecific');
      case 'random':
        return this.i18n.t('resourcesModal.bgmRandom');
      default:
        return this.i18n.t('resourcesModal.bgmTone');
    }
  }

  getBgmDetail(): string {
    if (!this.job) return '';
    const opts =
      this.job.options ||
      this.job.options_json ||
      this.job.script?.options ||
      this.job.script_json?.options ||
      {};
    const bgm = opts.bgm || { mode: 'tone', volume: 0.2 };
    const tono = this.job.script?.meta?.tono || this.job.script_json?.meta?.tono || 'N/A';

    if (bgm.mode === 'none') {
      return this.i18n.t('resourcesModal.bgmDetailNone');
    }

    if (bgm.mode === 'freesound') {
      return this.i18n.t('resourcesModal.bgmDetailFreesound', {
        query: bgm.filename || 'auto',
        volume: bgm.volume,
      });
    }

    if (bgm.mode === 'specific') {
      return this.i18n.t('resourcesModal.bgmDetailSpecific', {
        file: bgm.filename,
        volume: bgm.volume,
      });
    }

    return this.i18n.t('resourcesModal.bgmDetailTone', {
      tone: tono,
      volume: bgm.volume,
    });
  }

  triggerIaBroll(escena: any) {
    this.openIaBroll.emit({
      sceneId: escena.id,
      prompt: escena.descripcion_visual_broll || '',
    });
  }

  triggerStockSearch(escena: any) {
    this.openBrollSearch.emit({
      sceneId: escena.id,
      query: escena.descripcion_visual_broll || '',
    });
  }

  onLocalFileUpload(event: Event, sceneId: number) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.jobId) return;

    const file = input.files[0];
    this.jobService.uploadBrollLocal(this.jobId, sceneId, file).subscribe({
      next: () => {
        this.toast.success(
          this.i18n.t('resourcesModal.fileAssignedSuccess', {
            filename: file.name,
            sceneId,
          }),
        );
        this.loadJobDetails();
        this.resourceUpdated.emit();
      },
      error: (err) => {
        this.toast.error(err.error?.error || this.i18n.t('resourcesModal.uploadError'));
      },
    });
  }

  getMediaUrl(escenaId: number): string {
    if (!this.job) {
      return '';
    }

    return this.jobService.getMediaUrl(this.job.id, escenaId, this.job.updated_at);
  }

  getAudioUrl(escenaId: number): string {
    if (!this.job) return '';

    const ts = this.audioCacheKey[escenaId] ?? 0;

    return `/api/jobs/${this.job.id}/scenes/${escenaId}/audio${ts ? '?v=' + ts : ''}`;
  }

  isImagePreview(escena: any): boolean {
    return this.jobService.isImagePreview(escena);
  }

  regenerateAudio(escena: any) {
    if (!this.jobId || this.regeneratingAudio.has(escena.id)) return;

    this.regeneratingAudio.add(escena.id);
    this.jobService
      .regenerateSceneAudio(this.jobId, escena.id, {
        texto_voz: escena.texto_voz,
        texto_subtitulo: escena.texto_subtitulo,
      })
      .subscribe({
        next: (res: any) => {
          this.toast.success(
            this.i18n.t('resourcesModal.audioRegeneratedSuccess', {
              sceneId: escena.id,
              duration: (res.duration_ms / 1000).toFixed(1),
            }),
          );
          // Actualizar cache key para forzar que el browser cargue el nuevo audio
          this.audioCacheKey[escena.id] = Date.now();
          this.regeneratingAudio.delete(escena.id);
          this.loadJobDetails();
          this.resourceUpdated.emit();
        },
        error: (err: any) => {
          this.toast.error(
            err.error?.error ||
              this.i18n.t('resourcesModal.audioRegeneratedError', {
                sceneId: escena.id,
              }),
          );
          this.regeneratingAudio.delete(escena.id);
        },
      });
  }
}
