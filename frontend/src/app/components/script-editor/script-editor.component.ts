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
  Folder,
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
import { Job, Scene, SceneBrollItem, Script } from '../../models/script.models';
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
  FolderIcon = Folder;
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
    defaultTab?: 'stock' | 'library';
  }>();

  get script(): Script | null {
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
  pendingDeleteScene: Scene | null = null;
  pendingDeleteTakeIndex: number | null = null;

  invalidateSceneBrollCache(sceneId: number) {
    const now = Date.now();
    const scene = this.script?.escenas.find((e) => e.id === sceneId);
    const count = Math.max((scene?.brolls?.length || 1) + 2, 10);

    for (let i = 0; i < count; i++) {
      this.brollCacheKey[`${sceneId}_${i}`] = now;
    }
  }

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

  hasTakeMedia(escena: Scene, takeIndex: number): boolean {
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

  ensureBrolls(scene: Scene): SceneBrollItem[] {
    if (!scene.brolls || scene.brolls.length === 0) {
      scene.brolls = [
        {
          id: 'broll_0',
          descripcion_visual_broll: scene.descripcion_visual_broll || '',
          broll_keywords: scene.broll_keywords || '',
          duracion_segundos: scene.duracion_escena_segundos,
          broll_path: scene.broll_path,
          broll_type: scene.broll_type,
          broll_source: scene.broll_source,
          broll_preprocessed_path: scene.broll_preprocessed_path,
        },
      ];
    } else if (scene.brolls[0]) {
      if (!scene.brolls[0].broll_path && scene.broll_path) {
        scene.brolls[0].broll_path = scene.broll_path;
      }

      if (!scene.brolls[0].broll_type && scene.broll_type) {
        scene.brolls[0].broll_type = scene.broll_type;
      }

      if (!scene.brolls[0].broll_preprocessed_path && scene.broll_preprocessed_path) {
        scene.brolls[0].broll_preprocessed_path = scene.broll_preprocessed_path;
      }
    }

    return scene.brolls;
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

  getActiveBrollItem(scene: Scene): SceneBrollItem {
    const brolls = this.ensureBrolls(scene);
    const idx = this.getActiveTakeIndex(scene.id, brolls.length);

    return brolls[idx] || brolls[0]!;
  }

  addTake(scene: Scene) {
    const brolls = this.ensureBrolls(scene);
    const newIndex = brolls.length;
    const defaultDur = Math.round((scene.duracion_escena_segundos / (newIndex + 1)) * 10) / 10;

    brolls.push({
      id: `broll_${newIndex}`,
      descripcion_visual_broll: '',
      broll_keywords: '',
      duracion_segundos: defaultDur,
    });

    this.setActiveTake(scene.id, newIndex);
    this.invalidateSceneBrollCache(scene.id);
    this.saveScene(scene);

    this.toast.info(
      this.i18n.t('scriptEditor.takeAddedToast', { index: newIndex + 1, sceneId: scene.id }),
    );
  }

  removeTake(scene: Scene, index: number, event: Event) {
    event.stopPropagation();
    const brolls = this.ensureBrolls(scene);

    if (brolls.length <= 1) {
      return;
    }

    this.pendingDeleteScene = scene;
    this.pendingDeleteTakeIndex = index;
    this.isConfirmDeleteTakeOpen = true;
  }

  confirmDeleteTake() {
    if (this.pendingDeleteScene && this.pendingDeleteTakeIndex !== null) {
      const scene = this.pendingDeleteScene;
      const index = this.pendingDeleteTakeIndex;
      const brolls = this.ensureBrolls(scene);

      if (brolls.length > 1 && index >= 0 && index < brolls.length) {
        brolls.splice(index, 1);

        brolls.forEach((broll, idx) => {
          broll.id = `broll_${idx}`;
        });

        const curr = this.getActiveTakeIndex(scene.id, brolls.length);

        if (curr >= brolls.length) {
          this.setActiveTake(scene.id, brolls.length - 1);
        }

        if (brolls[0]) {
          scene.broll_path = brolls[0].broll_path;
          scene.broll_type = brolls[0].broll_type;
          scene.broll_source = brolls[0].broll_source as any;
          scene.broll_preprocessed_path = brolls[0].broll_preprocessed_path;
          scene.broll_keywords = brolls[0].broll_keywords;
          scene.descripcion_visual_broll = brolls[0].descripcion_visual_broll;
        }

        this.invalidateSceneBrollCache(scene.id);
        this.saveScene(scene);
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

  onTakeDrop(scene: Scene, targetIndex: number, event: DragEvent) {
    event.preventDefault();

    if (
      this.draggedSceneId === scene.id &&
      this.draggedTakeIndex !== null &&
      this.draggedTakeIndex !== targetIndex
    ) {
      const fromIndex = this.draggedTakeIndex;
      const brolls = this.ensureBrolls(scene);
      const [movedItem] = brolls.splice(fromIndex, 1);

      if (movedItem) {
        brolls.splice(targetIndex, 0, movedItem);

        // Re-indexar IDs de las tomas
        brolls.forEach((b, idx) => {
          b.id = `broll_${idx}`;
        });

        // Actualizar la toma activa si correspondía a la movida
        const currentActive = this.getActiveTakeIndex(scene.id, brolls.length);
        if (currentActive === fromIndex) {
          this.setActiveTake(scene.id, targetIndex);
        } else if (fromIndex < currentActive && targetIndex >= currentActive) {
          this.setActiveTake(scene.id, currentActive - 1);
        } else if (fromIndex > currentActive && targetIndex <= currentActive) {
          this.setActiveTake(scene.id, currentActive + 1);
        }

        // Sincronizar la escena principal con la nueva toma 0
        if (brolls[0]) {
          scene.broll_path = brolls[0].broll_path;
          scene.broll_type = brolls[0].broll_type;
          scene.broll_source = brolls[0].broll_source as any;
          scene.broll_preprocessed_path = brolls[0].broll_preprocessed_path;
          scene.broll_keywords = brolls[0].broll_keywords;
          scene.descripcion_visual_broll = brolls[0].descripcion_visual_broll;
        }

        this.invalidateSceneBrollCache(scene.id);
        this.saveScene(scene);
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

  onSceneFieldChange(scene: Scene) {
    if (this.saveDebounceTimers[scene.id]) {
      clearTimeout(this.saveDebounceTimers[scene.id]);
    }

    this.saveDebounceTimers[scene.id] = setTimeout(() => {
      this.saveScene(scene, true);
    }, 800);
  }

  onBrollPromptChange(scene: Scene, val: string) {
    const active = this.getActiveBrollItem(scene);
    active.descripcion_visual_broll = val;

    if (this.getActiveTakeIndex(scene.id, scene.brolls?.length ?? 1) === 0) {
      scene.descripcion_visual_broll = val;
    }

    this.onSceneFieldChange(scene);
  }

  onBrollKeywordsChange(scene: Scene, val: string) {
    const active = this.getActiveBrollItem(scene);
    active.broll_keywords = val;

    if (this.getActiveTakeIndex(scene.id, scene.brolls?.length ?? 1) === 0) {
      scene.broll_keywords = val;
    }

    this.onSceneFieldChange(scene);
  }

  generatePromptForTake(scene: Scene) {
    const brolls = this.ensureBrolls(scene);
    const takeIdx = this.getActiveTakeIndex(scene.id, brolls.length);
    const currentTake = brolls[takeIdx];
    const promptHint =
      currentTake?.descripcion_visual_broll || scene.descripcion_visual_broll || '';

    this.generatingPrompt.add(scene.id);

    this.jobService.generateBrollPrompt(this.job!.id, scene.id, takeIdx, promptHint).subscribe({
      next: (res: any) => {
        if (currentTake) {
          currentTake.descripcion_visual_broll = res.descripcion_visual_broll;

          if (res.broll_keywords) {
            currentTake.broll_keywords = res.broll_keywords;
          }
        }

        if (takeIdx === 0) {
          scene.descripcion_visual_broll = res.descripcion_visual_broll;

          if (res.broll_keywords) {
            scene.broll_keywords = res.broll_keywords;
          }
        }

        this.saveScene(scene);
        this.generatingPrompt.delete(scene.id);

        this.toast.success(
          this.i18n.t('scriptEditor.promptGeneratedSuccess', { index: takeIdx + 1 }),
        );
      },
      error: (err: any) => {
        this.generatingPrompt.delete(scene.id);
        this.toast.error(err.error?.error || this.i18n.t('scriptEditor.promptGeneratedError'));
      },
    });
  }

  saveScene(scene: any, silent = false) {
    if (!this.job) {
      return;
    }

    this.savingScene.add(scene.id);
    this.jobService.updateScene(this.job.id, scene.id, scene).subscribe({
      next: () => {
        if (!silent) {
          this.toast.success(this.i18n.t('scriptEditor.sceneSavedSuccess', { sceneId: scene.id }));
        }

        this.lastSavedTime[scene.id] = new Date();
        this.savingScene.delete(scene.id);
        this.invalidateSceneBrollCache(scene.id);
      },
      error: (err: any) => {
        this.toast.error(
          err.error?.error || this.i18n.t('scriptEditor.sceneSaveError', { sceneId: scene.id }),
        );
        this.savingScene.delete(scene.id);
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
    this.regenerateScript.emit(this.feedback.trim());
  }

  onIaGenerate(scene: Scene) {
    const brolls = this.ensureBrolls(scene);
    const idx = this.getActiveTakeIndex(scene.id, brolls.length);
    const active = brolls[idx]!;

    this.generateIaBroll.emit({
      sceneId: scene.id,
      prompt: active.descripcion_visual_broll || scene.descripcion_visual_broll,
      brollIndex: idx,
    });
  }

  onStockSearch(scene: Scene) {
    const brolls = this.ensureBrolls(scene);
    const idx = this.getActiveTakeIndex(scene.id, brolls.length);
    const active = brolls[idx]!;

    this.openBrollSearch.emit({
      sceneId: scene.id,
      query:
        active.broll_keywords ||
        active.descripcion_visual_broll ||
        scene.broll_keywords ||
        scene.descripcion_visual_broll ||
        '',
      brollIndex: idx,
      defaultTab: 'stock',
    });
  }

  onLibrarySearch(scene: Scene) {
    const brolls = this.ensureBrolls(scene);
    const idx = this.getActiveTakeIndex(scene.id, brolls.length);
    const active = brolls[idx]!;

    this.openBrollSearch.emit({
      sceneId: scene.id,
      query:
        active.broll_keywords ||
        active.descripcion_visual_broll ||
        scene.broll_keywords ||
        scene.descripcion_visual_broll ||
        '',
      brollIndex: idx,
      defaultTab: 'library',
    });
  }

  onLocalFileUpload(event: Event, sceneId: number) {
    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0 || !this.job) {
      return;
    }

    const scene = this.script?.escenas.find((e) => e.id === sceneId);
    const brolls = scene ? this.ensureBrolls(scene) : [];
    const idx = this.getActiveTakeIndex(sceneId, brolls.length || 1);

    const file = input.files[0];
    this.jobService.uploadBrollLocal(this.job.id, sceneId, file, idx).subscribe({
      next: (res: any) => {
        if (scene) {
          const bs = this.ensureBrolls(scene);

          if (bs[idx]) {
            bs[idx].broll_path = res.broll_path;
            bs[idx].broll_type = this.isImageFile(res.broll_path) ? 'image' : 'video';
            bs[idx].broll_source = 'local';
            bs[idx].broll_preprocessed_path = undefined;
          }
          if (idx === 0) {
            scene.broll_path = res.broll_path;
            scene.broll_type = bs[0]?.broll_type;
            scene.broll_source = 'local';
            scene.broll_preprocessed_path = undefined;
          }
        }

        this.invalidateSceneBrollCache(sceneId);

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

  getMediaUrl(sceneId: number, brollIndex?: number): string {
    if (!this.job) {
      return '';
    }

    const idx = brollIndex ?? 0;
    const cacheKey =
      this.brollCacheKey[`${sceneId}_${idx}`] ??
      (this.job.updated_at ? new Date(this.job.updated_at).getTime() : Date.now());

    return this.jobService.getMediaUrl(this.job.id, sceneId, String(cacheKey), brollIndex);
  }

  getAudioUrl(sceneId: number): string {
    if (!this.job) return '';

    const ts = this.audioCacheKey[sceneId] ?? 0;

    return `/api/jobs/${this.job.id}/scenes/${sceneId}/audio${ts ? '?v=' + ts : ''}`;
  }

  isImagePreview(scene: any, brollIndex?: number): boolean {
    return this.jobService.isImagePreview(scene, brollIndex);
  }

  regenerateAudio(scene: any) {
    if (!this.job || this.regeneratingAudio.has(scene.id)) {
      return;
    }

    this.regeneratingAudio.add(scene.id);
    this.jobService
      .regenerateSceneAudio(this.job.id, scene.id, {
        texto_voz: scene.texto_voz,
        texto_subtitulo: scene.texto_subtitulo,
      })
      .subscribe({
        next: (res: any) => {
          this.toast.success(
            this.i18n.t('scriptEditor.audioRegeneratedSuccess', {
              sceneId: scene.id,
              duration: (res.duration_ms / 1000).toFixed(1),
            }),
          );
          // Actualizar el cache key para forzar recarga del audio en el browser
          this.audioCacheKey[scene.id] = Date.now();
          this.regeneratingAudio.delete(scene.id);

          // Refrescar duración real en la escena local
          if (this.job?.script?.escenas) {
            const esc = this.job.script.escenas.find((e: any) => e.id === scene.id);

            if (esc) {
              esc.duracion_audio_real_ms = res.duration_ms;
            }
          }
        },
        error: (err: any) => {
          this.toast.error(
            err.error?.error ||
              this.i18n.t('scriptEditor.audioRegenerateError', { sceneId: scene.id }),
          );
          this.regeneratingAudio.delete(scene.id);
        },
      });
  }
}
