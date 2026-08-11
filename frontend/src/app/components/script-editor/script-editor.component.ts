import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Bot,
  Clapperboard,
  FileText,
  LucideAngularModule,
  Mic,
  RotateCw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Upload,
  Video,
} from 'lucide-angular';
import { Guion, Job } from '../../models/script.models';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-script-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (job) {
      <div class="card" style="margin-top: 24px;">
        <div
          style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <h2
            style="font-family: var(--font-display); font-size: 1.25rem; display: flex; align-items: center; gap: 8px;"
          >
            <lucide-icon
              [img]="FileTextIcon"
              size="20"
              style="color: var(--accent-1);"
            ></lucide-icon>
            {{ i18n.t('scriptEditor.headerTitle') }}
          </h2>
          <span style="font-size: 0.85rem; color: var(--text-secondary);">
            {{ script?.escenas?.length || 0 }} {{ i18n.t('scriptEditor.scenes') }} · ~{{
              script?.meta?.duracion_estimada_segundos
            }}s
          </span>
        </div>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          @for (escena of script?.escenas; track escena.id) {
            <div
              class="scene-card"
              style="background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px; box-shadow: var(--shadow);"
            >
              <div
                style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 14px;"
              >
                <span
                  class="scene-id"
                  style="font-size: 0.85rem; font-weight: 700; color: var(--accent-1);"
                  >{{ i18n.t('scriptEditor.sceneLabel', { id: escena.id }) }}</span
                >

                <div style="display: flex; align-items: center; gap: 12px;">
                  <button
                    class="btn-copy"
                    (click)="saveScene(escena)"
                    [disabled]="savingScene.has(escena.id)"
                    style="font-size: 0.78rem; padding: 6px 14px; gap: 5px; background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: white !important; border: none; border-radius: 999px; font-weight: 700; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.35);"
                  >
                    <lucide-icon [img]="SaveIcon" size="13"></lucide-icon>
                    {{
                      savingScene.has(escena.id)
                        ? i18n.t('scriptEditor.savingScene')
                        : i18n.t('scriptEditor.saveSceneBtn')
                    }}
                  </button>

                  <span style="font-size: 0.8rem; color: var(--text-secondary);">
                    {{ escena.duracion_escena_segundos }}s {{ i18n.t('scriptEditor.planned') }}
                    {{
                      escena.duracion_audio_real_ms
                        ? '(' +
                          (escena.duracion_audio_real_ms / 1000).toFixed(2) +
                          's ' +
                          i18n.t('scriptEditor.real') +
                          ')'
                        : ''
                    }}
                  </span>
                </div>
              </div>

              <div
                class="scene-resource-grid"
                style="display: grid; grid-template-columns: 1fr 240px; gap: 16px; align-items: start;"
              >
                <!-- Columna Izquierda: Textos y Locución -->
                <div style="display: flex; flex-direction: column; gap: 12px;">
                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                      {{ i18n.t('scriptEditor.voiceTextLabel') }}
                    </label>
                    <textarea
                      class="form-textarea"
                      rows="3"
                      [(ngModel)]="escena.texto_voz"
                      style="font-size: 0.9rem; background: var(--bg-input); border: 1px solid var(--border); color: var(--text-primary);"
                    ></textarea>
                    @if (escena.audio_path) {
                      <audio
                        controls
                        [src]="getAudioUrl(escena.id)"
                        style="width: 100%; height: 32px; margin-top: 6px;"
                      ></audio>

                      <button
                        class="btn-copy"
                        (click)="regenerateAudio(escena)"
                        [disabled]="regeneratingAudio.has(escena.id)"
                        style="width: 100%; justify-content: center; font-size: 0.75rem; padding: 6px 12px; margin-top: 6px; gap: 5px; background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); color: white !important; border: none; border-radius: 999px; font-weight: 700; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35);"
                      >
                        @if (regeneratingAudio.has(escena.id)) {
                          <span
                            style="display:inline-block;animation:spin 1s linear infinite;font-size:12px;"
                            >↻</span
                          >
                          {{ i18n.t('scriptEditor.regeneratingAudio') }}
                        } @else {
                          <lucide-icon [img]="RotateCwIcon" size="12"></lucide-icon>
                          {{ i18n.t('scriptEditor.regenerateAudioBtn') }}
                        }
                      </button>
                    }
                  </div>

                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="FileTextIcon" size="14"></lucide-icon>
                      {{ i18n.t('scriptEditor.subtitlesTextLabel') }}
                    </label>

                    <textarea
                      class="form-textarea"
                      rows="2"
                      [(ngModel)]="escena.texto_subtitulo"
                      [placeholder]="i18n.t('scriptEditor.subtitlesPlaceholder')"
                      style="font-size: 0.85rem; background: var(--bg-input); border: 1px solid var(--border); color: var(--text-primary);"
                    ></textarea>
                  </div>

                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="SmartphoneIcon" size="14"></lucide-icon>
                      {{ i18n.t('scriptEditor.screenTextLabel') }}
                    </label>

                    <input
                      class="form-input"
                      [(ngModel)]="escena.texto_pantalla"
                      style="font-size: 0.85rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25);"
                    />
                  </div>

                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="ClapperboardIcon" size="14"></lucide-icon>
                      {{ i18n.t('scriptEditor.brollPromptLabel') }}
                    </label>
                    <textarea
                      class="form-textarea"
                      rows="2"
                      [(ngModel)]="escena.descripcion_visual_broll"
                      style="font-size: 0.82rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); border: 1px solid rgba(6, 182, 212, 0.25); margin-bottom: 8px;"
                    ></textarea>

                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="SearchIcon" size="14"></lucide-icon>
                      {{ i18n.t('scriptEditor.keywordsLabel') }}
                    </label>
                    <input
                      class="form-input"
                      [(ngModel)]="escena.broll_keywords"
                      [placeholder]="i18n.t('scriptEditor.keywordsPlaceholder')"
                      style="font-size: 0.85rem; color: var(--accent-1); font-weight: 600; background: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.25);"
                    />
                  </div>
                </div>

                <!-- Columna Derecha: Preview Asset y Acciones -->
                <div style="display: flex; flex-direction: column; gap: 10px;">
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
                        ></video>
                      }
                    } @else {
                      <div
                        style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.8rem;"
                      >
                        {{ i18n.t('scriptEditor.noPreview') }}
                      </div>
                    }
                  </div>

                  <button
                    class="btn-copy"
                    (click)="onIaGenerate(escena)"
                    style="width: 100%; justify-content: center; background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%); color: white !important; border: none; border-radius: 999px; font-weight: 700; gap: 6px; margin-bottom: 6px; padding: 7px 12px; box-shadow: 0 4px 12px rgba(168, 85, 247, 0.35);"
                  >
                    <lucide-icon [img]="SparklesIcon" size="14"></lucide-icon>
                    {{ i18n.t('scriptEditor.generateIaBtn') }}
                  </button>
                  <div style="display: flex; gap: 6px;">
                    <button
                      class="btn-copy"
                      (click)="onStockSearch(escena)"
                      style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 6px 10px; background: linear-gradient(135deg, #06b6d4 0%, #0284c7 100%); color: white !important; border: none; border-radius: 999px; font-weight: 700; gap: 4px; box-shadow: 0 4px 12px rgba(6, 182, 212, 0.35);"
                    >
                      <lucide-icon [img]="VideoIcon" size="12"></lucide-icon>
                      {{ i18n.t('scriptEditor.stockBtn') }}
                    </button>

                    <button
                      class="btn-copy"
                      (click)="fileInput.click()"
                      style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 6px 10px; gap: 4px; border-radius: 999px; background: var(--bg-btn-secondary); border: 1px solid var(--border); color: var(--text-primary);"
                    >
                      <lucide-icon [img]="UploadIcon" size="12"></lucide-icon>
                      {{ i18n.t('scriptEditor.localBtn') }}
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
          }
        </div>

        <!-- Feedback de Ajustes IA -->
        <div style="margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--border);">
          <label
            style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 600; display: flex; align-items: center; gap: 6px; margin-bottom: 8px;"
          >
            <lucide-icon [img]="BotIcon" size="16" style="color: var(--accent-1);"></lucide-icon>
            {{ i18n.t('scriptEditor.feedbackLabel') }}
          </label>
          <textarea
            class="form-textarea"
            rows="2"
            [(ngModel)]="feedback"
            [placeholder]="i18n.t('scriptEditor.feedbackPlaceholder')"
          ></textarea>
        </div>

        <div style="display: flex; gap: 12px; margin-top: 16px;">
          <button
            class="btn-primary"
            (click)="onContinue()"
            style="flex: 1; padding: 14px; gap: 8px;"
          >
            <lucide-icon [img]="SaveIcon" size="16"></lucide-icon>
            {{ i18n.t('scriptEditor.saveAndGenerateBtn') }}
          </button>

          <button
            class="btn-secondary"
            (click)="onRegenerateScript()"
            style="padding: 14px 24px; gap: 8px;"
          >
            <lucide-icon [img]="RotateCwIcon" size="16"></lucide-icon>
            {{ i18n.t('scriptEditor.regenerateScriptBtn') }}
          </button>
        </div>
      </div>
    }
  `,
})
export class ScriptEditorComponent {
  i18n = inject(I18nService);
  FileTextIcon = FileText;
  MicIcon = Mic;
  SmartphoneIcon = Smartphone;
  ClapperboardIcon = Clapperboard;
  SparklesIcon = Sparkles;
  SaveIcon = Save;
  RotateCwIcon = RotateCw;
  BotIcon = Bot;
  VideoIcon = Video;
  UploadIcon = Upload;
  SearchIcon = Search;

  @Input() job: Job | null = null;
  @Output() continue = new EventEmitter<any>();
  @Output() regenerateScript = new EventEmitter<string>();
  @Output() generateIaBroll = new EventEmitter<{ sceneId: number; prompt: string }>();
  @Output() openBrollSearch = new EventEmitter<{ sceneId: number; query: string }>();

  get script(): Guion | null {
    return this.job?.script || this.job?.script_json || null;
  }

  feedback = '';
  regeneratingAudio = new Set<number>();
  savingScene = new Set<number>();
  audioCacheKey: Record<number, number> = {};

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  saveScene(escena: any) {
    if (!this.job || this.savingScene.has(escena.id)) return;

    this.savingScene.add(escena.id);
    this.jobService.updateScene(this.job.id, escena.id, escena).subscribe({
      next: () => {
        this.toast.success(`Escena ${escena.id} guardada con éxito`);
        this.savingScene.delete(escena.id);
      },
      error: (err: any) => {
        this.toast.error(err.error?.error || `Error al guardar la escena ${escena.id}`);
        this.savingScene.delete(escena.id);
      },
    });
  }

  isImageFile(path?: string): boolean {
    if (!path) return false;
    return /\.(jpg|jpeg|png|webp)$/i.test(path);
  }

  onContinue() {
    this.continue.emit(this.job);
  }

  onRegenerateScript() {
    if (this.feedback.trim()) {
      this.regenerateScript.emit(this.feedback.trim());
    }
  }

  onIaGenerate(escena: any) {
    this.generateIaBroll.emit({
      sceneId: escena.id,
      prompt: escena.descripcion_visual_broll,
    });
  }

  onStockSearch(escena: any) {
    this.openBrollSearch.emit({
      sceneId: escena.id,
      query: escena.broll_keywords || escena.descripcion_visual_broll || '',
    });
  }

  onLocalFileUpload(event: Event, sceneId: number) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.job) return;

    const file = input.files[0];
    this.jobService.uploadBrollLocal(this.job.id, sceneId, file).subscribe({
      next: () => {
        this.toast.success(`Archivo "${file.name}" asignado a la escena ${sceneId}`);
        // Recargar el job en el servicio
        this.jobService.getJob(this.job!.id).subscribe();
      },
      error: (err) => {
        this.toast.error(err.error?.error || 'Error al subir el archivo local');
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
    if (!this.job || this.regeneratingAudio.has(escena.id)) return;

    this.regeneratingAudio.add(escena.id);
    this.jobService
      .regenerateSceneAudio(this.job.id, escena.id, {
        texto_voz: escena.texto_voz,
        texto_subtitulo: escena.texto_subtitulo,
      })
      .subscribe({
        next: (res: any) => {
          this.toast.success(
            `Audio de escena ${escena.id} regenerado (${(res.duration_ms / 1000).toFixed(1)}s)`,
          );
          // Actualizar el cache key para forzar recarga del audio en el browser
          this.audioCacheKey[escena.id] = Date.now();
          this.regeneratingAudio.delete(escena.id);
          // Refrescar duración real en la escena local
          if (this.job?.script?.escenas) {
            const esc = this.job.script.escenas.find((e: any) => e.id === escena.id);

            if (esc) esc.duracion_audio_real_ms = res.duration_ms;
          }
        },
        error: (err: any) => {
          this.toast.error(err.error?.error || `Error al regenerar audio de escena ${escena.id}`);
          this.regeneratingAudio.delete(escena.id);
        },
      });
  }
}
