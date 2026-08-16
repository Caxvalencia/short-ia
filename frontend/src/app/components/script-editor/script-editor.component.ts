import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Bot,
  Clapperboard,
  FileText,
  Film,
  LucideAngularModule,
  Mic,
  Plus,
  RotateCw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-angular';
import { Escena, EscenaBrollItem, Guion, Job } from '../../models/script.models';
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
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span
                    class="scene-id"
                    style="font-size: 0.85rem; font-weight: 700; color: var(--accent-1);"
                    >{{ i18n.t('scriptEditor.sceneLabel', { id: escena.id }) }}</span
                  >

                  @if (ensureBrolls(escena).length > 1) {
                    <span
                      style="font-size: 0.72rem; padding: 2px 8px; border-radius: 999px; background: rgba(6,182,212,0.15); color: #06b6d4; font-weight: 600; border: 1px solid rgba(6,182,212,0.3);"
                    >
                      {{
                        i18n.t('scriptEditor.visualTakesCount', {
                          count: ensureBrolls(escena).length,
                        })
                      }}
                    </span>
                  }
                </div>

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
                style="display: grid; grid-template-columns: 1fr 260px; gap: 16px; align-items: start;"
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

                  <!-- Prompt y Keywords B-Roll (Vinculado a la toma activa) -->
                  <div
                    style="background: rgba(255,255,255,0.02); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px;"
                  >
                    <div
                      style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;"
                    >
                      <label
                        style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin: 0;"
                      >
                        <lucide-icon [img]="ClapperboardIcon" size="14"></lucide-icon>
                        {{ i18n.t('scriptEditor.brollPromptLabel') }}
                      </label>

                      <span style="font-size: 0.72rem; color: var(--accent-2); font-weight: 600;">
                        {{
                          i18n.t('scriptEditor.takeOfLabel', {
                            index: getActiveTakeIndex(escena.id, ensureBrolls(escena).length) + 1,
                            total: ensureBrolls(escena).length,
                          })
                        }}
                      </span>
                    </div>

                    <textarea
                      class="form-textarea"
                      rows="2"
                      [ngModel]="getActiveBrollItem(escena).descripcion_visual_broll"
                      (ngModelChange)="onBrollPromptChange(escena, $event)"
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
                      [ngModel]="getActiveBrollItem(escena).broll_keywords"
                      (ngModelChange)="onBrollKeywordsChange(escena, $event)"
                      [placeholder]="i18n.t('scriptEditor.keywordsPlaceholder')"
                      style="font-size: 0.85rem; color: var(--accent-1); font-weight: 600; background: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.25);"
                    />
                  </div>
                </div>

                <!-- Columna Derecha: Selector de Tomas, Preview y Acciones -->
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <!-- Barra de Tomas / Sub-clips -->
                  <div
                    style="display: flex; flex-direction: column; gap: 6px; background: rgba(0,0,0,0.25); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 8px;"
                  >
                    <div
                      style="display: flex; justify-content: space-between; align-items: center;"
                    >
                      <span
                        style="font-size: 0.7rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px;"
                      >
                        <lucide-icon [img]="FilmIcon" size="12"></lucide-icon>
                        {{ i18n.t('scriptEditor.takeHeader') }}
                      </span>

                      <button
                        (click)="addTake(escena)"
                        [title]="i18n.t('scriptEditor.addTakeTitle')"
                        style="background: rgba(168, 85, 247, 0.2); border: 1px solid rgba(168, 85, 247, 0.4); color: #c084fc; border-radius: 999px; padding: 2px 8px; font-size: 0.7rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 3px;"
                      >
                        <lucide-icon [img]="PlusIcon" size="11"></lucide-icon>
                        {{ i18n.t('scriptEditor.addTakeBtn') }}
                      </button>
                    </div>

                    <!-- Chips de Tomas -->
                    <div style="display: flex; gap: 4px; overflow-x: auto; padding-bottom: 2px;">
                      @for (take of ensureBrolls(escena); track $index) {
                        <div
                          (click)="setActiveTake(escena.id, $index)"
                          [style.background]="
                            getActiveTakeIndex(escena.id, ensureBrolls(escena).length) === $index
                              ? 'linear-gradient(135deg, rgba(168,85,247,0.3) 0%, rgba(99,102,241,0.3) 100%)'
                              : 'rgba(255,255,255,0.04)'
                          "
                          [style.border]="
                            getActiveTakeIndex(escena.id, ensureBrolls(escena).length) === $index
                              ? '1px solid #a855f7'
                              : '1px solid rgba(255,255,255,0.1)'
                          "
                          style="display: flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 6px; cursor: pointer; font-size: 0.72rem; font-weight: 600; color: var(--text-primary); white-space: nowrap; transition: all 0.2s;"
                        >
                          <span>{{ i18n.t('scriptEditor.takeLabel', { index: $index + 1 }) }}</span>

                          @if (ensureBrolls(escena).length > 1) {
                            <button
                              (click)="removeTake(escena, $index, $event)"
                              [title]="i18n.t('scriptEditor.deleteTakeTitle')"
                              style="background: transparent; border: none; color: rgba(239,68,68,0.7); cursor: pointer; padding: 0; display: flex; align-items: center; margin-left: 2px;"
                            >
                              <lucide-icon [img]="Trash2Icon" size="11"></lucide-icon>
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Preview de la Toma Activa -->
                  <div
                    style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15);"
                  >
                    @if (
                      getActiveBrollItem(escena).broll_path ||
                      getActiveBrollItem(escena).broll_preprocessed_path ||
                      escena.broll_path
                    ) {
                      @if (
                        isImagePreview(
                          escena,
                          getActiveTakeIndex(escena.id, ensureBrolls(escena).length)
                        )
                      ) {
                        <img
                          [src]="
                            getMediaUrl(
                              escena.id,
                              getActiveTakeIndex(escena.id, ensureBrolls(escena).length)
                            )
                          "
                          style="width: 100%; height: 100%; object-fit: cover;"
                        />
                      } @else {
                        <video
                          [src]="
                            getMediaUrl(
                              escena.id,
                              getActiveTakeIndex(escena.id, ensureBrolls(escena).length)
                            )
                          "
                          style="width: 100%; height: 100%; object-fit: cover;"
                          controls
                          playsinline
                        ></video>
                      }
                    } @else {
                      <div
                        style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.8rem; padding: 12px; text-align: center;"
                      >
                        {{ i18n.t('scriptEditor.noPreview') }}
                      </div>
                    }

                    <!-- Badge flotante de Toma actual -->
                    <div
                      style="position: absolute; top: 6px; left: 6px; background: rgba(0,0,0,0.75); color: #fff; padding: 2px 7px; border-radius: 4px; font-size: 0.65rem; font-weight: 700; backdrop-filter: blur(4px);"
                    >
                      {{
                        i18n.t('scriptEditor.takeLabel', {
                          index: getActiveTakeIndex(escena.id, ensureBrolls(escena).length) + 1,
                        })
                      }}
                    </div>
                  </div>

                  <!-- Botón Generar IA para la Toma Activa -->
                  <button
                    class="btn-copy"
                    (click)="onIaGenerate(escena)"
                    style="width: 100%; justify-content: center; background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%); color: white !important; border: none; border-radius: 999px; font-weight: 700; gap: 6px; margin-bottom: 2px; padding: 7px 12px; box-shadow: 0 4px 12px rgba(168, 85, 247, 0.35);"
                  >
                    <lucide-icon [img]="SparklesIcon" size="14"></lucide-icon>
                    {{
                      i18n.t('scriptEditor.generateIaTakeBtn', {
                        index: getActiveTakeIndex(escena.id, ensureBrolls(escena).length) + 1,
                      })
                    }}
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
  PlusIcon = Plus;
  Trash2Icon = Trash2;
  FilmIcon = Film;

  @Input() job: Job | null = null;
  @Output() continue = new EventEmitter<any>();
  @Output() regenerateScript = new EventEmitter<string>();
  @Output() generateIaBroll = new EventEmitter<{
    sceneId: number;
    prompt: string;
    brollIndex?: number;
  }>();
  @Output() openBrollSearch = new EventEmitter<{
    sceneId: number;
    query: string;
    brollIndex?: number;
  }>();

  get script(): Guion | null {
    return this.job?.script || this.job?.script_json || null;
  }

  feedback = '';
  regeneratingAudio = new Set<number>();
  savingScene = new Set<number>();
  audioCacheKey: Record<number, number> = {};
  activeTakeIndex: Record<number, number> = {};

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ensureBrolls(escena: Escena): EscenaBrollItem[] {
    if (!escena.brolls || escena.brolls.length === 0) {
      escena.brolls = [
        {
          id: 'broll_0',
          descripcion_visual_broll: escena.descripcion_visual_broll || '',
          broll_keywords: escena.broll_keywords || '',
          duracion_segundos: escena.duracion_escena_segundos,
          broll_path: escena.broll_path,
          broll_type: escena.broll_type,
          broll_source: escena.broll_source,
          broll_preprocessed_path: escena.broll_preprocessed_path,
        },
      ];
    }

    return escena.brolls;
  }

  getActiveTakeIndex(sceneId: number, totalTakes: number): number {
    const idx = this.activeTakeIndex[sceneId] ?? 0;
    if (idx >= totalTakes) {
      return Math.max(0, totalTakes - 1);
    }
    return Math.max(0, idx);
  }

  setActiveTake(sceneId: number, index: number) {
    this.activeTakeIndex[sceneId] = index;
  }

  getActiveBrollItem(escena: Escena): EscenaBrollItem {
    const brolls = this.ensureBrolls(escena);
    const idx = this.getActiveTakeIndex(escena.id, brolls.length);
    return brolls[idx] || brolls[0]!;
  }

  addTake(escena: Escena) {
    const brolls = this.ensureBrolls(escena);
    const newIndex = brolls.length;
    const defaultDur = Math.round((escena.duracion_escena_segundos / (newIndex + 1)) * 10) / 10;
    brolls.push({
      id: `broll_${newIndex}`,
      descripcion_visual_broll: escena.descripcion_visual_broll || '',
      broll_keywords: escena.broll_keywords || '',
      duracion_segundos: defaultDur,
    });
    this.setActiveTake(escena.id, newIndex);
    this.toast.info(
      this.i18n.t('scriptEditor.takeAddedToast', { index: newIndex + 1, sceneId: escena.id }),
    );
  }

  removeTake(escena: Escena, index: number, event: Event) {
    event.stopPropagation();
    const brolls = this.ensureBrolls(escena);
    if (brolls.length <= 1) return;
    brolls.splice(index, 1);
    const curr = this.getActiveTakeIndex(escena.id, brolls.length);
    if (curr >= brolls.length) {
      this.setActiveTake(escena.id, brolls.length - 1);
    }
  }

  onBrollPromptChange(escena: Escena, val: string) {
    const active = this.getActiveBrollItem(escena);
    active.descripcion_visual_broll = val;
    if (this.getActiveTakeIndex(escena.id, escena.brolls?.length ?? 1) === 0) {
      escena.descripcion_visual_broll = val;
    }
  }

  onBrollKeywordsChange(escena: Escena, val: string) {
    const active = this.getActiveBrollItem(escena);
    active.broll_keywords = val;
    if (this.getActiveTakeIndex(escena.id, escena.brolls?.length ?? 1) === 0) {
      escena.broll_keywords = val;
    }
  }

  saveScene(escena: any) {
    if (!this.job || this.savingScene.has(escena.id)) return;

    this.savingScene.add(escena.id);
    this.jobService.updateScene(this.job.id, escena.id, escena).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('scriptEditor.sceneSavedSuccess', { sceneId: escena.id }));
        this.savingScene.delete(escena.id);
      },
      error: (err: any) => {
        this.toast.error(
          err.error?.error || this.i18n.t('scriptEditor.sceneSaveError', { sceneId: escena.id }),
        );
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

  onIaGenerate(escena: Escena) {
    const brolls = this.ensureBrolls(escena);
    const idx = this.getActiveTakeIndex(escena.id, brolls.length);
    const active = brolls[idx]!;

    this.generateIaBroll.emit({
      sceneId: escena.id,
      prompt: active.descripcion_visual_broll || escena.descripcion_visual_broll,
      brollIndex: idx,
    });
  }

  onStockSearch(escena: Escena) {
    const brolls = this.ensureBrolls(escena);
    const idx = this.getActiveTakeIndex(escena.id, brolls.length);
    const active = brolls[idx]!;

    this.openBrollSearch.emit({
      sceneId: escena.id,
      query:
        active.broll_keywords ||
        active.descripcion_visual_broll ||
        escena.broll_keywords ||
        escena.descripcion_visual_broll ||
        '',
      brollIndex: idx,
    });
  }

  onLocalFileUpload(event: Event, sceneId: number) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.job) return;

    const escena = this.script?.escenas.find((e) => e.id === sceneId);
    const brolls = escena ? this.ensureBrolls(escena) : [];
    const idx = this.getActiveTakeIndex(sceneId, brolls.length || 1);

    const file = input.files[0];
    this.jobService.uploadBrollLocal(this.job.id, sceneId, file, idx).subscribe({
      next: () => {
        this.toast.success(
          this.i18n.t('scriptEditor.localFileAssignedToast', {
            filename: file.name,
            takeIndex: idx + 1,
            sceneId,
          }),
        );
        // Recargar el job en el servicio
        this.jobService.getJob(this.job!.id).subscribe();
      },
      error: (err) => {
        this.toast.error(err.error?.error || this.i18n.t('scriptEditor.localFileUploadError'));
      },
    });
  }

  getMediaUrl(escenaId: number, brollIndex?: number): string {
    if (!this.job) {
      return '';
    }

    return this.jobService.getMediaUrl(this.job.id, escenaId, this.job.updated_at, brollIndex);
  }

  getAudioUrl(escenaId: number): string {
    if (!this.job) return '';

    const ts = this.audioCacheKey[escenaId] ?? 0;

    return `/api/jobs/${this.job.id}/scenes/${escenaId}/audio${ts ? '?v=' + ts : ''}`;
  }

  isImagePreview(escena: any, brollIndex?: number): boolean {
    return this.jobService.isImagePreview(escena, brollIndex);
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
            this.i18n.t('scriptEditor.audioRegeneratedSuccess', {
              sceneId: escena.id,
              duration: (res.duration_ms / 1000).toFixed(1),
            }),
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
          this.toast.error(
            err.error?.error ||
              this.i18n.t('scriptEditor.audioRegenerateError', { sceneId: escena.id }),
          );
          this.regeneratingAudio.delete(escena.id);
        },
      });
  }
}
