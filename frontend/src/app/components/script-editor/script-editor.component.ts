import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Bot,
  Check,
  Clapperboard,
  FileText,
  Film,
  GripVertical,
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
import { ConfirmModalComponent } from '../confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-script-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, ConfirmModalComponent],
  templateUrl: './script-editor.component.html',
  styleUrl: './script-editor.component.scss',
})
export class ScriptEditorComponent implements OnChanges {
  i18n = inject(I18nService);
  FileTextIcon = FileText;
  MicIcon = Mic;
  SmartphoneIcon = Smartphone;
  ClapperboardIcon = Clapperboard;
  SparklesIcon = Sparkles;
  SaveIcon = Save;
  CheckIcon = Check;
  RotateCwIcon = RotateCw;
  BotIcon = Bot;
  VideoIcon = Video;
  UploadIcon = Upload;
  SearchIcon = Search;
  PlusIcon = Plus;
  Trash2Icon = Trash2;
  FilmIcon = Film;
  GripVerticalIcon = GripVertical;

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

  jobService = inject(JobService);
  toast = inject(ToastService);

  feedback = '';
  regeneratingAudio = new Set<number>();
  generatingPrompt = new Set<number>();
  savingScene = new Set<number>();
  lastSavedTime: Record<number, Date> = {};
  saveDebounceTimers: Record<number, any> = {};
  audioCacheKey: Record<number, number> = {};
  brollCacheKey: Record<string, number> = {};
  activeTakeIndex: Record<number, number> = {};

  draggedSceneId: number | null = null;
  draggedTakeIndex: number | null = null;
  dragOverSceneId: number | null = null;
  dragOverTakeIndex: number | null = null;

  isConfirmDeleteTakeOpen = false;
  pendingDeleteScene: Escena | null = null;
  pendingDeleteTakeIndex: number | null = null;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['job'] && this.job) {
      const now = Date.now();
      const escenas = this.script?.escenas || [];

      for (const esc of escenas) {
        const count = (esc.brolls?.length || 1) + 1;

        for (let i = 0; i <= count; i++) {
          this.brollCacheKey[`${esc.id}_${i}`] = now;
        }
      }
    }
  }

  hasTakeMedia(escena: Escena, takeIndex: number): boolean {
    const brolls = this.ensureBrolls(escena);
    const item = brolls[takeIndex];

    if (!item) {
      return false;
    }

    const mediaPath =
      item.broll_preprocessed_path ||
      item.broll_path ||
      (takeIndex === 0 ? escena.broll_preprocessed_path || escena.broll_path : undefined);

    return !!mediaPath;
  }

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
    } else if (escena.brolls[0]) {
      if (!escena.brolls[0].broll_path && escena.broll_path) {
        escena.brolls[0].broll_path = escena.broll_path;
      }

      if (!escena.brolls[0].broll_type && escena.broll_type) {
        escena.brolls[0].broll_type = escena.broll_type;
      }

      if (!escena.brolls[0].broll_preprocessed_path && escena.broll_preprocessed_path) {
        escena.brolls[0].broll_preprocessed_path = escena.broll_preprocessed_path;
      }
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
      descripcion_visual_broll: '',
      broll_keywords: '',
      duracion_segundos: defaultDur,
    });
    this.setActiveTake(escena.id, newIndex);
    this.saveScene(escena);

    this.toast.info(
      this.i18n.t('scriptEditor.takeAddedToast', { index: newIndex + 1, sceneId: escena.id }),
    );
  }

  removeTake(escena: Escena, index: number, event: Event) {
    event.stopPropagation();
    const brolls = this.ensureBrolls(escena);

    if (brolls.length <= 1) {
      return;
    }

    this.pendingDeleteScene = escena;
    this.pendingDeleteTakeIndex = index;
    this.isConfirmDeleteTakeOpen = true;
  }

  confirmDeleteTake() {
    if (this.pendingDeleteScene && this.pendingDeleteTakeIndex !== null) {
      const escena = this.pendingDeleteScene;
      const index = this.pendingDeleteTakeIndex;
      const brolls = this.ensureBrolls(escena);

      if (brolls.length > 1 && index >= 0 && index < brolls.length) {
        brolls.splice(index, 1);
        const curr = this.getActiveTakeIndex(escena.id, brolls.length);

        if (curr >= brolls.length) {
          this.setActiveTake(escena.id, brolls.length - 1);
        }

        this.saveScene(escena);
      }
    }

    this.cancelDeleteTake();
  }

  cancelDeleteTake() {
    this.isConfirmDeleteTakeOpen = false;
    this.pendingDeleteScene = null;
    this.pendingDeleteTakeIndex = null;
  }

  onTakeDragStart(sceneId: number, index: number, event: DragEvent) {
    this.draggedSceneId = sceneId;
    this.draggedTakeIndex = index;

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', `${sceneId}:${index}`);
    }
  }

  onTakeDragOver(sceneId: number, index: number, event: DragEvent) {
    if (
      this.draggedSceneId === sceneId &&
      this.draggedTakeIndex !== null &&
      this.draggedTakeIndex !== index
    ) {
      event.preventDefault();

      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }

      this.dragOverSceneId = sceneId;
      this.dragOverTakeIndex = index;
    }
  }

  onTakeDragLeave(sceneId: number, index: number) {
    if (this.dragOverSceneId === sceneId && this.dragOverTakeIndex === index) {
      this.dragOverSceneId = null;
      this.dragOverTakeIndex = null;
    }
  }

  onTakeDrop(escena: Escena, targetIndex: number, event: DragEvent) {
    event.preventDefault();

    if (
      this.draggedSceneId === escena.id &&
      this.draggedTakeIndex !== null &&
      this.draggedTakeIndex !== targetIndex
    ) {
      const fromIndex = this.draggedTakeIndex;
      const brolls = this.ensureBrolls(escena);
      const [movedItem] = brolls.splice(fromIndex, 1);

      if (movedItem) {
        brolls.splice(targetIndex, 0, movedItem);

        // Re-indexar IDs de las tomas
        brolls.forEach((b, idx) => {
          b.id = `broll_${idx}`;
        });

        // Actualizar la toma activa si correspondía a la movida
        const currentActive = this.getActiveTakeIndex(escena.id, brolls.length);
        if (currentActive === fromIndex) {
          this.setActiveTake(escena.id, targetIndex);
        } else if (fromIndex < currentActive && targetIndex >= currentActive) {
          this.setActiveTake(escena.id, currentActive - 1);
        } else if (fromIndex > currentActive && targetIndex <= currentActive) {
          this.setActiveTake(escena.id, currentActive + 1);
        }

        // Sincronizar la escena principal con la nueva toma 0
        if (brolls[0]) {
          escena.broll_path = brolls[0].broll_path;
          escena.broll_type = brolls[0].broll_type;
          escena.broll_preprocessed_path = brolls[0].broll_preprocessed_path;
        }

        this.saveScene(escena);
        this.toast.info(this.i18n.t('scriptEditor.takeReorderedToast'));
      }
    }
    this.onTakeDragEnd();
  }

  onTakeDragEnd() {
    this.draggedSceneId = null;
    this.draggedTakeIndex = null;
    this.dragOverSceneId = null;
    this.dragOverTakeIndex = null;
  }

  onSceneFieldChange(escena: Escena) {
    if (this.saveDebounceTimers[escena.id]) {
      clearTimeout(this.saveDebounceTimers[escena.id]);
    }

    this.savingScene.add(escena.id);
    this.saveDebounceTimers[escena.id] = setTimeout(() => {
      this.saveScene(escena, true);
    }, 600);
  }

  onBrollPromptChange(escena: Escena, val: string) {
    const active = this.getActiveBrollItem(escena);
    active.descripcion_visual_broll = val;

    if (this.getActiveTakeIndex(escena.id, escena.brolls?.length ?? 1) === 0) {
      escena.descripcion_visual_broll = val;
    }

    this.onSceneFieldChange(escena);
  }

  onBrollKeywordsChange(escena: Escena, val: string) {
    const active = this.getActiveBrollItem(escena);
    active.broll_keywords = val;

    if (this.getActiveTakeIndex(escena.id, escena.brolls?.length ?? 1) === 0) {
      escena.broll_keywords = val;
    }

    this.onSceneFieldChange(escena);
  }

  generatePromptForTake(escena: Escena) {
    if (!this.job || this.generatingPrompt.has(escena.id)) {
      return;
    }

    const brolls = this.ensureBrolls(escena);
    const takeIdx = this.getActiveTakeIndex(escena.id, brolls.length);
    const currentTake = brolls[takeIdx];

    this.generatingPrompt.add(escena.id);

    this.jobService
      .generateBrollPrompt(this.job.id, escena.id, takeIdx, currentTake?.descripcion_visual_broll)
      .subscribe({
        next: (res) => {
          if (currentTake) {
            currentTake.descripcion_visual_broll = res.descripcion_visual_broll;

            if (res.broll_keywords) {
              currentTake.broll_keywords = res.broll_keywords;
            }
          }

          if (takeIdx === 0) {
            escena.descripcion_visual_broll = res.descripcion_visual_broll;

            if (res.broll_keywords) {
              escena.broll_keywords = res.broll_keywords;
            }
          }

          this.saveScene(escena);
          this.generatingPrompt.delete(escena.id);

          this.toast.success(
            this.i18n.t('scriptEditor.promptGeneratedSuccess', { index: takeIdx + 1 }),
          );
        },
        error: (err: any) => {
          this.generatingPrompt.delete(escena.id);
          this.toast.error(err.error?.error || this.i18n.t('scriptEditor.promptGeneratedError'));
        },
      });
  }

  saveScene(escena: any, silent = false) {
    if (!this.job) {
      return;
    }

    this.savingScene.add(escena.id);
    this.jobService.updateScene(this.job.id, escena.id, escena).subscribe({
      next: () => {
        if (!silent) {
          this.toast.success(this.i18n.t('scriptEditor.sceneSavedSuccess', { sceneId: escena.id }));
        }

        this.lastSavedTime[escena.id] = new Date();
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

  formatSavedTime(date?: Date): string {
    if (!date) {
      return '';
    }

    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  isImageFile(path?: string): boolean {
    if (!path) {
      return false;
    }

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

    if (!input.files || input.files.length === 0 || !this.job) {
      return;
    }

    const escena = this.script?.escenas.find((e) => e.id === sceneId);
    const brolls = escena ? this.ensureBrolls(escena) : [];
    const idx = this.getActiveTakeIndex(sceneId, brolls.length || 1);

    const file = input.files[0];
    this.jobService.uploadBrollLocal(this.job.id, sceneId, file, idx).subscribe({
      next: () => {
        this.brollCacheKey[`${sceneId}_${idx}`] = Date.now();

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
      error: (err: any) => {
        this.toast.error(err.error?.error || this.i18n.t('scriptEditor.localFileUploadError'));
      },
    });
  }

  getMediaUrl(escenaId: number, brollIndex?: number): string {
    if (!this.job) {
      return '';
    }

    const idx = brollIndex ?? 0;
    const cacheKey =
      this.brollCacheKey[`${escenaId}_${idx}`] ??
      (this.job.updated_at ? new Date(this.job.updated_at).getTime() : Date.now());

    return this.jobService.getMediaUrl(this.job.id, escenaId, String(cacheKey), brollIndex);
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
    if (!this.job || this.regeneratingAudio.has(escena.id)) {
      return;
    }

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

            if (esc) {
              esc.duracion_audio_real_ms = res.duration_ms;
            }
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
