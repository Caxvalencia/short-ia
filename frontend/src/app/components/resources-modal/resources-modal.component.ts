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
import {
  Clapperboard,
  FileText,
  Film,
  Folder,
  ImageOff,
  LucideAngularModule,
  Mic,
  RotateCw,
  Search,
  Smartphone,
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
          style="width: 100%; max-width: 920px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.2rem; background: linear-gradient(135deg, #06b6d4, #a855f7); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0; display: flex; align-items: center; gap: 8px;"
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
            style="flex: 1; overflow-x: hidden; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; padding-right: 4px;"
          >
            @if (loading) {
              <div
                style="text-align: center; padding: 48px 20px; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;"
              >
                <lucide-icon
                  [img]="RotateCwIcon"
                  size="24"
                  style="display: inline-block; animation: spin 1s linear infinite; color: var(--accent-1);"
                ></lucide-icon>
                <span style="font-size: 0.88rem; font-weight: 500;">
                  {{ i18n.t('resourcesModal.loading') }}
                </span>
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
                  style="border: 1px solid var(--border); border-radius: var(--radius); padding: 18px; background: var(--bg-card); box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 14px;"
                >
                  <!-- Cabecera de Escena -->
                  <div
                    style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px;"
                  >
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                      <span
                        style="font-size: 0.78rem; font-weight: 700; color: var(--accent-1); background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 999px; padding: 3px 12px; text-transform: uppercase;"
                      >
                        {{ i18n.t('resourcesModal.sceneBadge', { id: escena.id }) }}
                      </span>

                      <span
                        style="font-size: 0.76rem; font-weight: 700; color: #06b6d4; background: rgba(6, 182, 212, 0.12); border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 999px; padding: 3px 10px;"
                      >
                        {{
                          i18n.t('scriptEditor.visualTakesCount', {
                            count: ensureBrolls(escena).length,
                          })
                        }}
                      </span>
                    </div>

                    <span
                      style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);"
                    >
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
                    style="display: grid; grid-template-columns: 1fr 230px; gap: 18px; align-items: start;"
                  >
                    <!-- Columna Izquierda: Textos, Locución y Metadatos -->
                    <div style="display: flex; flex-direction: column; gap: 12px;">
                      <!-- Texto de Voz / Narración -->
                      <div>
                        <strong
                          style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 5px; margin-bottom: 5px;"
                        >
                          <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                          {{ i18n.t('resourcesModal.voiceTextLabel') }}
                        </strong>

                        <div
                          style="font-size: 0.88rem; color: var(--text-primary); background: var(--bg-primary); padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border); font-family: var(--font-mono); line-height: 1.5;"
                        >
                          {{ escena.texto_voz }}
                        </div>

                        <audio
                          controls
                          [src]="getAudioUrl(escena.id)"
                          style="width: 100%; height: 36px; margin-top: 8px;"
                          preload="metadata"
                        ></audio>
                      </div>

                      <!-- Subtítulos Limpios (si existen) -->
                      @if (escena.texto_subtitulo) {
                        <div>
                          <strong
                            style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 5px; margin-bottom: 5px;"
                          >
                            <lucide-icon [img]="FileTextIcon" size="14"></lucide-icon>
                            {{ i18n.t('scriptEditor.subtitlesTextLabel') }}
                          </strong>

                          <div
                            style="font-size: 0.85rem; color: var(--text-primary); background: var(--bg-primary); padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border); font-family: var(--font-mono); line-height: 1.45;"
                          >
                            {{ escena.texto_subtitulo }}
                          </div>
                        </div>
                      }

                      <!-- Titular / Gancho en Pantalla -->
                      @if (escena.texto_pantalla) {
                        <div>
                          <strong
                            style="font-size: 0.72rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 5px; margin-bottom: 5px;"
                          >
                            <lucide-icon [img]="SmartphoneIcon" size="14"></lucide-icon>
                            {{ i18n.t('resourcesModal.screenTextLabel') }}
                          </strong>

                          <div
                            style="font-size: 0.85rem; font-weight: 700; color: #f59e0b; background: rgba(245, 158, 11, 0.08); padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(245, 158, 11, 0.25); font-family: var(--font-display); letter-spacing: 0.5px;"
                          >
                            {{ escena.texto_pantalla }}
                          </div>
                        </div>
                      }

                      <!-- Prompt B-Roll de la Toma Activa -->
                      <div
                        style="background: rgba(6, 182, 212, 0.04); border: 1px solid rgba(6, 182, 212, 0.22); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;"
                      >
                        <div
                          style="display: flex; justify-content: space-between; align-items: center;"
                        >
                          <strong
                            style="font-size: 0.72rem; color: #06b6d4; text-transform: uppercase; display: flex; align-items: center; gap: 5px;"
                          >
                            <lucide-icon [img]="ClapperboardIcon" size="14"></lucide-icon>
                            {{ i18n.t('resourcesModal.brollPromptLabel') }}
                          </strong>

                          <span
                            style="font-size: 0.72rem; font-weight: 700; color: #06b6d4; background: rgba(6, 182, 212, 0.15); border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 999px; padding: 2px 8px;"
                          >
                            {{
                              i18n.t('scriptEditor.takeOfLabel', {
                                index:
                                  getActiveTakeIndex(escena.id, ensureBrolls(escena).length) + 1,
                                total: ensureBrolls(escena).length,
                              })
                            }}
                          </span>
                        </div>

                        <div
                          style="font-size: 0.82rem; color: #22d3ee; font-style: italic; line-height: 1.45;"
                        >
                          "{{
                            getActiveBrollItem(escena).descripcion_visual_broll ||
                              escena.descripcion_visual_broll ||
                              'N/A'
                          }}"
                        </div>

                        <!-- Keywords de Stock si existen -->
                        @if (getActiveBrollItem(escena).broll_keywords || escena.broll_keywords) {
                          <div
                            style="margin-top: 4px; display: flex; align-items: center; gap: 6px; font-size: 0.76rem; color: #c084fc; background: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.2); border-radius: 6px; padding: 4px 8px;"
                          >
                            <lucide-icon [img]="SearchIcon" size="12"></lucide-icon>
                            <span>{{
                              getActiveBrollItem(escena).broll_keywords || escena.broll_keywords
                            }}</span>
                          </div>
                        }
                      </div>

                      <!-- Rutas de Archivos -->
                      <div
                        style="font-family: monospace; font-size: 0.72rem; color: var(--text-muted); word-break: break-all; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.06); padding: 8px 10px; border-radius: 6px; line-height: 1.45;"
                      >
                        <strong>{{ i18n.t('resourcesModal.original') }}:</strong>
                        {{ getActiveBrollItem(escena).broll_path || escena.broll_path || 'N/A'
                        }}<br />
                        <strong>{{ i18n.t('resourcesModal.processed') }}:</strong>
                        {{
                          getActiveBrollItem(escena).broll_preprocessed_path ||
                            escena.broll_preprocessed_path ||
                            'N/A'
                        }}
                      </div>
                    </div>

                    <!-- Columna Derecha: Selector de Tomas y Preview Multimedia -->
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                      <!-- Barra de Tomas / Sub-clips -->
                      <div
                        style="background: var(--bg-primary); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px;"
                      >
                        <div
                          style="font-size: 0.72rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 5px;"
                        >
                          <lucide-icon
                            [img]="FilmIcon"
                            size="12"
                            style="color: var(--accent-1);"
                          ></lucide-icon>
                          {{ i18n.t('scriptEditor.takeHeader') }}
                        </div>

                        <!-- Chips de Tomas -->
                        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                          @for (take of ensureBrolls(escena); track $index) {
                            <button
                              type="button"
                              (click)="setActiveTake(escena.id, $index)"
                              [style.background]="
                                getActiveTakeIndex(escena.id, ensureBrolls(escena).length) ===
                                $index
                                  ? 'linear-gradient(135deg, #a855f7, #7c3aed)'
                                  : 'rgba(255,255,255,0.05)'
                              "
                              [style.border]="
                                getActiveTakeIndex(escena.id, ensureBrolls(escena).length) ===
                                $index
                                  ? '1px solid #c084fc'
                                  : '1px solid rgba(255,255,255,0.12)'
                              "
                              [style.color]="
                                getActiveTakeIndex(escena.id, ensureBrolls(escena).length) ===
                                $index
                                  ? '#ffffff'
                                  : 'var(--text-secondary)'
                              "
                              style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 4px;"
                            >
                              <lucide-icon [img]="FilmIcon" size="10"></lucide-icon>
                              {{ i18n.t('scriptEditor.takeLabel', { index: $index + 1 }) }}
                            </button>
                          }
                        </div>
                      </div>

                      <!-- Preview Frame 9:16 -->
                      <div
                        style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15); box-shadow: 0 4px 16px rgba(0,0,0,0.4);"
                      >
                        @if (
                          hasTakeMedia(
                            escena,
                            getActiveTakeIndex(escena.id, ensureBrolls(escena).length)
                          )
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
                              preload="metadata"
                            ></video>
                          }
                        } @else {
                          <div
                            style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.75rem; gap: 6px;"
                          >
                            <lucide-icon [img]="ImageOffIcon" size="22"></lucide-icon>
                            {{ i18n.t('resourcesModal.noAsset') }}
                          </div>
                        }

                        <!-- Badge flotante de Toma activa -->
                        <div
                          style="position: absolute; top: 8px; left: 8px; z-index: 10; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); border: 1px solid rgba(255,255,255,0.2); border-radius: 999px; padding: 2px 8px; font-size: 0.68rem; font-weight: 700; color: white; display: flex; align-items: center; gap: 4px;"
                        >
                          <lucide-icon
                            [img]="FilmIcon"
                            size="11"
                            style="color: #c084fc;"
                          ></lucide-icon>
                          {{
                            i18n.t('scriptEditor.takeLabel', {
                              index: getActiveTakeIndex(escena.id, ensureBrolls(escena).length) + 1,
                            })
                          }}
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
export class ResourcesModalComponent implements OnChanges, OnDestroy {
  FolderIcon = Folder;
  XIcon = X;
  ImageOffIcon = ImageOff;
  MicIcon = Mic;
  SmartphoneIcon = Smartphone;
  ClapperboardIcon = Clapperboard;
  RotateCwIcon = RotateCw;
  FileTextIcon = FileText;
  FilmIcon = Film;
  SearchIcon = Search;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() reloadTrigger = 0;
  @Output() closeEvent = new EventEmitter<void>();

  job: any = null;
  loading = false;
  activeTakeMap: Record<number, number> = {};

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    public i18n: I18nService,
  ) {}

  get escenas(): any[] {
    if (!this.job) return [];

    return this.job.script?.escenas || this.job.script_json?.escenas || [];
  }

  ngOnChanges(changes?: SimpleChanges) {
    if (changes && changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    } else if (this.isOpen) {
      document.body.style.overflow = 'hidden';
    }

    if (this.isOpen && this.jobId) {
      this.loadJobDetails();
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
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
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  ensureBrolls(escena: any): any[] {
    if (!escena.brolls || escena.brolls.length === 0) {
      escena.brolls = [
        {
          index: 0,
          descripcion_visual_broll: escena.descripcion_visual_broll || '',
          broll_keywords: escena.broll_keywords || '',
          broll_path: escena.broll_path,
          broll_preprocessed_path: escena.broll_preprocessed_path,
          broll_type: escena.broll_type,
          broll_source: escena.broll_source,
        },
      ];
    }

    return escena.brolls;
  }

  getActiveTakeIndex(sceneId: number, totalTakes: number): number {
    const idx = this.activeTakeMap[sceneId] ?? 0;

    return idx < totalTakes ? idx : 0;
  }

  setActiveTake(sceneId: number, index: number) {
    this.activeTakeMap[sceneId] = index;
  }

  getActiveBrollItem(escena: any): any {
    const brolls = this.ensureBrolls(escena);
    const idx = this.getActiveTakeIndex(escena.id, brolls.length);

    return brolls[idx] || escena;
  }

  hasTakeMedia(escena: any, takeIdx: number): boolean {
    const bItem = this.ensureBrolls(escena)[takeIdx];
    if (bItem) {
      return !!(
        bItem.broll_preprocessed_path ||
        bItem.broll_path ||
        escena.broll_preprocessed_path ||
        escena.broll_path
      );
    }

    return !!(escena.broll_preprocessed_path || escena.broll_path);
  }

  getMediaUrl(escenaId: number, takeIndex?: number): string {
    if (!this.job) {
      return '';
    }

    return this.jobService.getMediaUrl(this.job.id, escenaId, this.job.updated_at, takeIndex);
  }

  getAudioUrl(escenaId: number): string {
    if (!this.job) return '';

    return `/api/jobs/${this.job.id}/scenes/${escenaId}/audio`;
  }

  isImagePreview(escena: any, takeIndex?: number): boolean {
    return this.jobService.isImagePreview(escena, takeIndex);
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
}
