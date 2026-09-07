import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AppLanguage,
  DEFAULT_GEMINI_TTS_VOICE,
  Provider,
  SubtitlePosition,
} from '@short-ia/shared';
import {
  Film,
  Loader,
  LucideAngularModule,
  Mic,
  Music,
  Play,
  RefreshCw,
  Square,
  Type,
  X,
} from 'lucide-angular';
import { resolvePresetForTone } from '../../models/bgm-constants';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';
import {
  FREESOUND_PRESETS,
  SelectOption,
  getBgmModeOptions,
  getElevenLabsVoiceOptions,
  getGeminiVoiceOptions,
  getOpenAiTtsVoiceOptions,
  getSubtitleFontOptions,
  getSubtitlePositionOptions,
  getSubtitleSizeOptions,
  getTtsStyleOptions,
} from '../create-job/create-job.config';
import { SubtitlePreviewComponent } from '../subtitle-preview/subtitle-preview.component';

@Component({
  selector: 'app-rerender-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, SubtitlePreviewComponent],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 620px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); overflow: hidden;"
          (click)="$event.stopPropagation()"
        >
          <!-- Header Fijo -->
          <div
            style="flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.2rem; background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0; display: flex; align-items: center; gap: 8px;"
            >
              <lucide-icon [img]="FilmIcon" size="20" style="color: #a855f7;"></lucide-icon>
              {{ i18n.t('rerenderModal.title') }}
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Cuerpo Con Scroll Interno -->
          <div
            style="flex: 1; overflow-x: hidden; overflow-y: auto; padding-right: 6px; display: flex; flex-direction: column;"
          >
            <p
              style="color: var(--text-secondary); font-size: 0.875rem; margin: 0 0 20px; padding: 10px 12px; background: rgba(168,85,247,0.08); border: 1px solid rgba(168,85,247,0.2); border-radius: 8px;"
            >
              {{ i18n.t('rerenderModal.desc') }}
            </p>

            <!-- Música de fondo -->
            <div style="margin-bottom: 20px;">
              <div
                style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="MusicIcon" size="14"></lucide-icon>
                {{ i18n.t('rerenderModal.bgmSection') }}
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.bgmMode')
                  }}</label>
                  <select
                    class="form-select"
                    [(ngModel)]="bgmMode"
                    name="bgmMode"
                    (change)="onBgmModeChange()"
                  >
                    @for (mode of bgmModes; track mode.key) {
                      <option [value]="mode.key">{{ mode.label }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.bgmTrack')
                  }}</label>

                  <div style="display: flex; gap: 6px; align-items: center;">
                    <select
                      class="form-select"
                      [(ngModel)]="bgmTrack"
                      name="bgmTrack"
                      [disabled]="bgmMode === 'none' || bgmMode === 'tone' || bgmMode === 'random'"
                      style="flex: 1;"
                    >
                      <option value="">{{ i18n.t('rerenderModal.bgmAuto') }}</option>

                      @if (bgmMode === 'specific') {
                        @for (track of bgmTracks; track track) {
                          <option [value]="track">{{ track }}</option>
                        }
                      }

                      @if (bgmMode === 'freesound') {
                        @for (preset of freesoundPresets; track preset) {
                          <option [value]="preset">{{ preset }}</option>
                        }

                        @if (bgmTrack && !freesoundPresets.includes(bgmTrack)) {
                          <option [value]="bgmTrack">{{ bgmTrack }}</option>
                        }
                      }
                    </select>

                    <button
                      type="button"
                      class="btn-secondary"
                      (click)="playBgmPreview()"
                      [disabled]="bgmMode === 'none' || loadingBgmPreview()"
                      style="padding: 6px 10px; height: 38px; display: flex; align-items: center; justify-content: center; min-width: 38px;"
                      [attr.data-tooltip]="
                        isPlayingBgm()
                          ? i18n.t('rerenderModal.pausePreview')
                          : i18n.t('rerenderModal.testTrack')
                      "
                    >
                      @if (loadingBgmPreview()) {
                        <lucide-icon [img]="LoaderIcon" size="14" class="spin"></lucide-icon>
                      } @else if (isPlayingBgm()) {
                        <lucide-icon
                          [img]="SquareIcon"
                          size="14"
                          style="color: #ef4444;"
                        ></lucide-icon>
                      } @else {
                        <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                      }
                    </button>
                  </div>

                  <audio #bgmAudioPlayer style="display: none;"></audio>
                </div>
              </div>

              <div style="margin-top: 10px;">
                <label class="form-label" style="font-size: 0.78rem;"
                  >{{ i18n.t('rerenderModal.bgmVolume') }}: {{ bgmVolume.toFixed(2) }}</label
                >
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  [(ngModel)]="bgmVolume"
                  name="bgmVolume"
                  style="width: 100%; accent-color: var(--accent-1);"
                />
              </div>
            </div>

            <div style="border-top: 1px solid var(--border); margin-bottom: 20px;"></div>

            <!-- Subtítulos -->
            <div style="margin-bottom: 20px;">
              <div
                style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="TypeIcon" size="14"></lucide-icon>
                {{ i18n.t('rerenderModal.subtitlesSection') }}
              </div>

              <!-- Visualizador de Subtítulos en Tiempo Real -->
              <div style="display: flex; justify-content: center; margin-bottom: 16px;">
                <div
                  style="position: relative; width: 280px; height: 498px; background: #07070c; border: 1px solid rgba(168, 85, 247, 0.25); border-radius: var(--radius-sm); overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow); background-image: linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px); background-size: 16px 16px;"
                >
                  <!-- Video real limpio (sin subtítulos) para preview -->
                  @if (jobId) {
                    <video
                      #previewVideo
                      [src]="'/api/output/' + jobId + '/stream/clean'"
                      style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;"
                      autoplay
                      [muted]="true"
                      muted="true"
                      loop
                      playsinline
                      (timeupdate)="onTimeUpdate(previewVideo.currentTime)"
                    ></video>
                    <!-- Overlay oscuro sutil para mejorar legibilidad -->
                    <div
                      style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.25); pointer-events: none;"
                    ></div>
                  } @else {
                    <div
                      style="position: absolute; inset: 0; opacity: 0.2; background: linear-gradient(135deg, #a855f7, #06b6d4); display: flex; align-items: center; justify-content: center; font-size: 2.2rem;"
                    >
                      🎬
                    </div>
                  }

                  <!-- Contenedor del subtítulo (Karaoke reactivo en tiempo real) -->
                  <div
                    [style.top]="subPosition === SubtitlePosition.TOP ? '12%' : 'auto'"
                    [style.bottom]="subPosition === SubtitlePosition.BOTTOM ? '12%' : 'auto'"
                    style="position: absolute; left: 0; right: 0; padding: 10px; text-align: center; pointer-events: none; display: flex; justify-content: center; z-index: 10;"
                  >
                    <div
                      [style.font-family]="subFont"
                      [style.font-size.px]="getScaledFontSize()"
                      [style.text-shadow]="getPreviewTextShadow()"
                      style="font-weight: 900; line-height: 1.2; word-wrap: break-word; text-align: center; max-width: 90%; display: flex; flex-direction: column; align-items: center;"
                    >
                      <!-- Línea 1 -->
                      <div
                        style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap;"
                      >
                        @for (w of activeLine1; track $index) {
                          <span [style.color]="w.isActive ? subActiveColor : subPrimaryColor">{{
                            w.text
                          }}</span>
                        }
                      </div>
                      <!-- Línea 2 -->
                      @if (activeLine2.length > 0) {
                        <div
                          style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; margin-top: 2px;"
                        >
                          @for (w of activeLine2; track $index) {
                            <span [style.color]="w.isActive ? subActiveColor : subPrimaryColor">{{
                              w.text
                            }}</span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                </div>
              </div>

              <div
                style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 10px;"
              >
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.subFont')
                  }}</label>
                  <select class="form-select" [(ngModel)]="subFont" name="subFont">
                    @for (font of subtitleFonts; track font.key) {
                      <option [value]="font.key">{{ font.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.subSize')
                  }}</label>
                  <select class="form-select" [(ngModel)]="subSize" name="subSize">
                    @for (size of subtitleSizes; track size.key) {
                      <option [value]="size.key">{{ size.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.subPosition')
                  }}</label>
                  <select class="form-select" [(ngModel)]="subPosition" name="subPosition">
                    @for (pos of subtitlePositions; track pos.key) {
                      <option [value]="pos.key">{{ pos.label }}</option>
                    }
                  </select>
                </div>
              </div>
              <div
                style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 10px;"
              >
                <div
                  style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; text-align: center;"
                >
                  <label
                    class="form-label"
                    style="font-size: 0.78rem; text-align: center; width: 100%; white-space: nowrap;"
                  >
                    {{ i18n.t('rerenderModal.subPrimaryColor') }}
                  </label>

                  <div
                    style="display: flex; align-items: center; justify-content: center; height: 38px; width: 100%;"
                  >
                    <input
                      type="color"
                      class="form-input-color"
                      [(ngModel)]="subPrimaryColor"
                      name="subPrimaryColor"
                      style="margin: 0 auto;"
                    />
                  </div>
                </div>

                <div
                  style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; text-align: center;"
                >
                  <label
                    class="form-label"
                    style="font-size: 0.78rem; text-align: center; width: 100%; white-space: nowrap;"
                    >{{ i18n.t('rerenderModal.subActiveColor') }}</label
                  >

                  <div
                    style="display: flex; align-items: center; justify-content: center; height: 38px; width: 100%;"
                  >
                    <input
                      type="color"
                      class="form-input-color"
                      [(ngModel)]="subActiveColor"
                      name="subActiveColor"
                      style="margin: 0 auto;"
                    />
                  </div>
                </div>

                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.subOutline')
                  }}</label>
                  <input
                    type="number"
                    class="form-input"
                    [(ngModel)]="subOutlineSize"
                    name="subOutlineSize"
                    min="0"
                    max="30"
                    style="margin: 0;"
                  />
                </div>

                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.subWords')
                  }}</label>
                  <input
                    type="number"
                    class="form-input"
                    [(ngModel)]="subWords"
                    name="subWords"
                    min="1"
                    max="6"
                    style="margin: 0;"
                    (ngModelChange)="onSubtitleConfigChange()"
                  />
                </div>
              </div>
              <div style="margin-bottom: 10px;">
                <label
                  style="font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 4px; display: flex; align-items: center; gap: 6px; cursor: pointer;"
                >
                  <input
                    type="checkbox"
                    [(ngModel)]="subUppercase"
                    name="subUppercase"
                    style="width: auto; margin: 0;"
                    (ngModelChange)="onSubtitleConfigChange()"
                  />
                  {{ i18n.t('rerenderModal.subUppercase') }}
                </label>
              </div>

              <!-- Vista Previa de Subtítulos -->
              <app-subtitle-preview
                [font]="subFont"
                [size]="subSize"
                [position]="subPosition"
                [primaryColor]="subPrimaryColor"
                [activeColor]="subActiveColor"
                [wordsPerBlock]="subWords"
                [uppercase]="subUppercase"
              ></app-subtitle-preview>
            </div>

            <div style="border-top: 1px solid var(--border); margin-bottom: 20px;"></div>

            <!-- Voz y Narración -->
            <div style="margin-bottom: 20px;">
              <div
                style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                {{ i18n.t('rerenderModal.voiceSection') }}
              </div>
              <div
                style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;"
              >
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('rerenderModal.voiceLabel')
                  }}</label>

                  <div style="display: flex; gap: 6px; align-items: flex-end;">
                    <select
                      class="form-select"
                      [(ngModel)]="rrVoice"
                      name="rrVoice"
                      style="flex: 1;"
                    >
                      <option value="">{{ i18n.t('createJob.autoConfig') }}</option>

                      @for (voice of ttsVoices; track voice.key) {
                        <option [value]="voice.key">{{ voice.label }}</option>
                      }
                    </select>

                    <button
                      class="btn-secondary"
                      type="button"
                      (click)="previewRerenderVoice()"
                      style="padding: 8px; display: flex; align-items: center; height: 38px; width: 38px; justify-content: center;"
                      [attr.data-tooltip]="i18n.t('rerenderModal.testVoice')"
                    >
                      <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                    </button>
                  </div>
                  <audio #rrVoicePlayer style="display: none;"></audio>
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">
                    {{ i18n.t('rerenderModal.voiceStyleLabel') }}
                  </label>

                  <select class="form-select" [(ngModel)]="rrVoiceStyle" name="rrVoiceStyle">
                    @for (style of ttsStyles; track style.key) {
                      <option [value]="style.key">{{ style.label }}</option>
                    }
                  </select>
                </div>
              </div>
              <div style="margin-bottom: 10px;">
                <label class="form-label" style="font-size: 0.78rem;">{{
                  i18n.t('rerenderModal.voiceInstructionsLabel')
                }}</label>
                <input
                  type="text"
                  class="form-input"
                  [(ngModel)]="rrVoiceInstructions"
                  name="rrVoiceInstructions"
                  [placeholder]="i18n.t('rerenderModal.voiceInstructionsPlaceholder')"
                  style="margin: 0;"
                />
              </div>

              <!-- Opciones de reconstrucción -->
              <div
                style="background: rgba(255,255,255,0.02); padding: 10px 12px; border-radius: var(--radius-sm); border: 1px dashed var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;"
              >
                <div style="display: flex; flex-direction: column; gap: 8px;">
                  <label
                    style="font-size: 0.82rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 500;"
                  >
                    <input
                      type="checkbox"
                      [(ngModel)]="rrRegenerateAudio"
                      name="rrRegenerateAudio"
                      style="width: auto; margin: 0;"
                      (change)="rrRegenerateAudio && (rrRebuildVideo = false)"
                    />
                    {{ i18n.t('rerenderModal.regenerateAudioLabel') }}
                  </label>
                  <label
                    style="font-size: 0.82rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 500;"
                  >
                    <input
                      type="checkbox"
                      [(ngModel)]="rrRebuildVideo"
                      name="rrRebuildVideo"
                      style="width: auto; margin: 0;"
                      (change)="rrRebuildVideo && (rrRegenerateAudio = false)"
                    />
                    {{ i18n.t('rerenderModal.rebuildVideoLabel') }}
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer Fijo -->
          <div
            style="flex-shrink: 0; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--border); padding-top: 16px; margin-top: 16px;"
          >
            <button class="btn-secondary" (click)="close()">
              {{ i18n.t('rerenderModal.cancelBtn') }}
            </button>
            <button
              class="btn-primary"
              (click)="submit()"
              [disabled]="submitting"
              style="display: flex; align-items: center; gap: 6px; width: auto; margin: 0;"
            >
              <lucide-icon [img]="submitting ? RefreshIcon : FilmIcon" size="16"></lucide-icon>
              {{
                submitting
                  ? i18n.t('rerenderModal.processingBtn')
                  : i18n.t('rerenderModal.rerenderBtn')
              }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class RerenderModalComponent implements OnInit, OnChanges, OnDestroy {
  FilmIcon = Film;
  XIcon = X;
  PlayIcon = Play;
  RefreshIcon = RefreshCw;
  MusicIcon = Music;
  TypeIcon = Type;
  MicIcon = Mic;
  LoaderIcon = Loader;
  SquareIcon = Square;

  @ViewChild('bgmAudioPlayer') bgmAudioPlayer!: ElementRef<HTMLAudioElement>;
  @ViewChild('rrVoicePlayer') rrVoicePlayer!: ElementRef<HTMLAudioElement>;

  loadingBgmPreview = signal(false);
  isPlayingBgm = signal(false);
  private currentBgmObjectURL: string | null = null;
  private bgmAudioFallback?: HTMLAudioElement;
  private voiceAudioFallback?: HTMLAudioElement;
  currentJobTone?: string;
  currentJobLanguage?: string;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() rerenderStarted = new EventEmitter<string>();

  // BGM
  bgmMode = 'tone';
  bgmTrack = '';
  bgmVolume = 0.45;
  bgmTracks: string[] = [];

  // Subtítulos
  readonly SubtitlePosition = SubtitlePosition;
  subFont = 'Arial Black';
  subSize = '150';
  subPosition: SubtitlePosition = SubtitlePosition.BOTTOM;

  get subtitleFonts() {
    return getSubtitleFontOptions(this.i18n);
  }

  get subtitleSizes() {
    return getSubtitleSizeOptions(this.i18n);
  }

  get subtitlePositions() {
    return getSubtitlePositionOptions(this.i18n);
  }

  ttsProvider = '';

  get ttsVoices(): SelectOption[] {
    switch (this.ttsProvider) {
      case Provider.ELEVENLABS:
        return getElevenLabsVoiceOptions(this.i18n);
      case Provider.OPENAI:
        return getOpenAiTtsVoiceOptions(this.i18n);
      case Provider.GEMINI:
      default:
        return getGeminiVoiceOptions(this.i18n);
    }
  }

  get ttsStyles() {
    return getTtsStyleOptions(this.i18n);
  }

  get bgmModes() {
    return getBgmModeOptions(this.i18n);
  }

  freesoundPresets = FREESOUND_PRESETS;
  subPrimaryColor = '#ffffff';
  subActiveColor = '#ffff00';
  subOutlineSize = 14;
  subWords = 3;
  subUppercase = true;

  activeLine1: { text: string; isActive: boolean }[] = [];
  activeLine2: { text: string; isActive: boolean }[] = [];
  private subtitlesTimeline: any[] = [];
  private rawScript: any = null;

  // Voz re-render
  rrVoice = '';
  rrVoiceStyle = '';
  rrVoiceInstructions = '';
  rrRegenerateAudio = false;
  rrRebuildVideo = false;

  submitting = false;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    public i18n: I18nService,
  ) {}

  ngOnInit() {
    this.jobService.getBgmTracks().subscribe({
      next: (res) => {
        this.bgmTracks = (res.tracks || []).map((t: any) => t.filename || t);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }

    const shouldReload =
      (changes['isOpen'] && this.isOpen) || (changes['jobId'] && this.jobId && this.isOpen);

    if (shouldReload) {
      this.submitting = false;
      this.rrRegenerateAudio = false;
      this.rrRebuildVideo = false;
      this.activeLine1 = [{ text: 'Texto de Preview', isActive: false }];
      this.activeLine2 = [];
      this.subtitlesTimeline = [];
      this.rawScript = null;

      if (this.jobId) {
        this.jobService.getJob(this.jobId).subscribe({
          next: (job) => {
            const style = job.options?.subtitle_style || job.options_json?.subtitle_style;
            if (style) {
              this.subFont = style.font_name || this.subFont;
              this.subSize = String(style.font_size) || this.subSize;
              this.subPosition = style.position || this.subPosition;
              this.subPrimaryColor = style.primary_color || this.subPrimaryColor;
              this.subActiveColor = style.active_color || this.subActiveColor;
              this.subOutlineSize =
                style.outline_size !== undefined ? style.outline_size : this.subOutlineSize;
              this.subWords =
                style.words_per_block !== undefined ? style.words_per_block : this.subWords;
              this.subUppercase =
                style.uppercase !== undefined ? style.uppercase : this.subUppercase;
            }
            const bgm = job.options?.bgm || job.options_json?.bgm;
            const tone = job.script_json?.meta?.tono || job.options?.tone || job.options_json?.tone;
            this.currentJobTone = tone;
            this.currentJobLanguage =
              (job as any).language || job.options?.language || job.options_json?.language;

            if (bgm) {
              this.bgmMode = bgm.mode || this.bgmMode;
              const hasExplicitFilename =
                bgm.filename && bgm.filename.trim() !== '' && bgm.filename.toLowerCase() !== 'auto';
              this.bgmTrack = hasExplicitFilename ? bgm.filename : this.resolvePresetForTone(tone);
              this.bgmVolume = bgm.volume !== undefined ? bgm.volume : this.bgmVolume;
            }

            // Precargar opciones de Voz
            const ttsProv = job.options?.tts_provider || job.options_json?.tts_provider || '';
            this.ttsProvider = ttsProv;

            const voice = job.options?.voice || job.options_json?.voice;
            if (voice !== undefined) {
              this.rrVoice = voice;
            }

            const vStyle = job.options?.voice_style || job.options_json?.voice_style;
            if (vStyle !== undefined) {
              this.rrVoiceStyle = vStyle;
            }
            const vInstr = job.options?.voice_instructions || job.options_json?.voice_instructions;
            if (vInstr !== undefined) {
              this.rrVoiceInstructions = vInstr;
            }

            const script = job.script_json || job.script;
            if (script) {
              this.rawScript = script;
              this.buildSubtitlesTimeline(script);
            }
          },
        });
      }
    }
  }

  buildSubtitlesTimeline(script: any) {
    this.subtitlesTimeline = [];
    if (!script || !script.escenas) return;

    let timeOffsetSec = 0;
    script.escenas.forEach((escena: any) => {
      const words = escena.timestamps_json || [];
      const wordsPerBlock = Math.min(6, Math.max(1, this.subWords || 3));
      const uppercase = this.subUppercase;

      for (let i = 0; i < words.length; i += wordsPerBlock) {
        const chunk = words.slice(i, i + wordsPerBlock);
        if (chunk.length === 0) continue;

        const start = chunk[0].start + timeOffsetSec;
        const end = chunk[chunk.length - 1].end + timeOffsetSec;

        const wordsDetails = chunk.map((w: any) => ({
          word: uppercase ? w.word.toUpperCase() : w.word,
          start: w.start + timeOffsetSec,
          end: w.end + timeOffsetSec,
        }));

        this.subtitlesTimeline.push({ start, end, words: wordsDetails });
      }
      timeOffsetSec += (escena.duracion_audio_real_ms || 0) / 1000;
    });
  }

  onSubtitleConfigChange() {
    if (this.rawScript) {
      this.buildSubtitlesTimeline(this.rawScript);
    }
  }

  onTimeUpdate(currentTime: number) {
    if (this.subtitlesTimeline.length === 0) {
      this.activeLine1 = [
        { text: this.subUppercase ? 'TEXTO DE PREVIEW' : 'Texto de Preview', isActive: false },
      ];
      this.activeLine2 = [];
      return;
    }

    const activeBlock = this.subtitlesTimeline.find(
      (b) => currentTime >= b.start && currentTime <= b.end,
    );

    if (activeBlock) {
      const wordsDetails = activeBlock.words.map((w: any) => {
        const isActive = currentTime >= w.start && currentTime <= w.end;
        return {
          text: w.word,
          isActive,
        };
      });

      if (wordsDetails.length >= 4) {
        const half = Math.ceil(wordsDetails.length / 2);
        this.activeLine1 = wordsDetails.slice(0, half);
        this.activeLine2 = wordsDetails.slice(half);
      } else {
        this.activeLine1 = wordsDetails;
        this.activeLine2 = [];
      }
    } else {
      if (currentTime < 0.2) {
        this.activeLine1 = [
          { text: this.subUppercase ? 'TEXTO DE PREVIEW' : 'Texto de Preview', isActive: false },
        ];
        this.activeLine2 = [];
      } else {
        this.activeLine1 = [];
        this.activeLine2 = [];
      }
    }
  }

  resolvePresetForTone(tone?: string): string {
    return resolvePresetForTone(tone);
  }

  onBgmModeChange() {}

  private stopAllAudioPreviews(): void {
    if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
      this.bgmAudioPlayer.nativeElement.pause();
      this.bgmAudioPlayer.nativeElement.currentTime = 0;
    }

    if (this.bgmAudioFallback) {
      this.bgmAudioFallback.pause();
      this.bgmAudioFallback.currentTime = 0;
    }

    if (this.voiceAudioFallback) {
      this.voiceAudioFallback.pause();
      this.voiceAudioFallback.currentTime = 0;
    }

    if (this.rrVoicePlayer && this.rrVoicePlayer.nativeElement) {
      this.rrVoicePlayer.nativeElement.pause();
      this.rrVoicePlayer.nativeElement.currentTime = 0;
    }

    this.isPlayingBgm.set(false);
  }

  ngOnDestroy() {
    this.stopAllAudioPreviews();
    document.body.style.overflow = '';
  }

  close() {
    this.stopAllAudioPreviews();
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  previewRerenderVoice() {
    const voice = (this.rrVoice || DEFAULT_GEMINI_TTS_VOICE).toLowerCase();
    const preferredLang =
      this.currentJobLanguage || this.i18n.currentLanguage() || AppLanguage.ENGLISH;

    let audio: HTMLAudioElement;

    if (this.rrVoicePlayer && this.rrVoicePlayer.nativeElement) {
      audio = this.rrVoicePlayer.nativeElement;
    } else {
      if (!this.voiceAudioFallback) {
        this.voiceAudioFallback = new Audio();
      }

      audio = this.voiceAudioFallback;
    }

    let toastShown = false;
    const showErrorToast = (err?: any) => {
      if (err) {
        console.warn('Error al reproducir preview de voz en re-render:', err);
      }

      if (!toastShown) {
        toastShown = true;
        this.toast.error(this.i18n.t('createJob.voicePreviewError'));
      }
    };

    audio.onerror = () => {
      if (audio.src && !audio.src.includes('/voices/en/')) {
        audio.src = `/audio/voices/en/${voice}.mp3`;
        audio.play().catch((err) => showErrorToast(err));
      } else {
        showErrorToast();
      }
    };

    audio.src = `/audio/voices/${preferredLang}/${voice}.mp3`;
    audio.play().catch(() => {
      if (preferredLang !== 'en') {
        audio.src = `/audio/voices/en/${voice}.mp3`;
        audio.play().catch((err) => showErrorToast(err));
      } else {
        showErrorToast();
      }
    });
  }

  playBgmPreview() {
    if (this.isPlayingBgm()) {
      this.stopAllAudioPreviews();

      return;
    }

    if (this.bgmMode === 'none') return;

    this.loadingBgmPreview.set(true);

    this.jobService.previewBgm(this.bgmMode, this.bgmTrack, this.currentJobTone).subscribe({
      next: (blob) => {
        this.loadingBgmPreview.set(false);

        if (this.currentBgmObjectURL) {
          URL.revokeObjectURL(this.currentBgmObjectURL);
        }

        const objectUrl = URL.createObjectURL(blob);
        this.currentBgmObjectURL = objectUrl;

        let audio: HTMLAudioElement;
        if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
          audio = this.bgmAudioPlayer.nativeElement;
        } else {
          if (!this.bgmAudioFallback) {
            this.bgmAudioFallback = new Audio();
          }
          audio = this.bgmAudioFallback;
        }

        audio.src = objectUrl;
        audio.volume = Math.max(0.15, Math.min(1, this.bgmVolume));

        audio.onended = () => {
          this.isPlayingBgm.set(false);
        };

        audio.onerror = () => {
          this.isPlayingBgm.set(false);
        };

        audio
          .play()
          .then(() => {
            this.isPlayingBgm.set(true);
          })
          .catch((err) => {
            console.warn('Error al reproducir preview de BGM:', err);
            this.isPlayingBgm.set(false);
          });
      },
      error: (err) => {
        console.error('Error cargando preview de BGM:', err);
        this.loadingBgmPreview.set(false);
        this.isPlayingBgm.set(false);
      },
    });
  }

  getScaledFontSize(): number {
    const size = parseInt(this.subSize, 10) || 150;

    return Math.round(size * (280 / 1080));
  }

  getPreviewTextShadow(): string {
    const outline = this.subOutlineSize || 14;
    const ratio = 280 / 1080;
    const outlinePx = Math.max(1, Math.round(outline * ratio));

    return `${outlinePx}px ${outlinePx}px 0 #000, -${outlinePx}px -${outlinePx}px 0 #000, ${outlinePx}px -${outlinePx}px 0 #000, -${outlinePx}px ${outlinePx}px 0 #000, 0 0 4px rgba(0,0,0,0.8)`;
  }

  submit() {
    if (!this.jobId) return;
    this.submitting = true;

    const subtitle_style = {
      font_name: this.subFont,
      font_size: parseInt(this.subSize, 10),
      position: this.subPosition,
      primary_color: this.subPrimaryColor,
      active_color: this.subActiveColor,
      outline_size: this.subOutlineSize,
      words_per_block: this.subWords,
      uppercase: this.subUppercase,
    };

    const bgm = {
      mode: this.bgmMode,
      filename: this.bgmTrack || undefined,
      volume: this.bgmVolume,
    };

    if (this.rrRegenerateAudio || this.rrRebuildVideo) {
      // Regenerar audio o reconstruir completo
      const payload: any = {
        voice: this.rrVoice || undefined,
        voice_instructions: this.rrVoiceInstructions || undefined,
        voice_style: this.rrVoiceStyle || undefined,
        subtitle_style,
        bgm,
      };

      this.jobService.continuePipeline(this.jobId, payload).subscribe({
        next: () => {
          this.toast.success(
            this.rrRebuildVideo
              ? this.i18n.t('rerenderModal.rebuildSuccess')
              : this.i18n.t('rerenderModal.regenerateVoiceSuccess'),
          );
          this.rerenderStarted.emit(this.jobId!);
          this.close();
          this.submitting = false;
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('rerenderModal.pipelineResumeError'));
          this.submitting = false;
        },
      });
    } else {
      // Re-render rápido: solo subtítulos + BGM
      this.jobService.reRenderSubtitles(this.jobId, subtitle_style, bgm).subscribe({
        next: () => {
          this.toast.success(this.i18n.t('rerenderModal.rerenderSuccess'));
          this.rerenderStarted.emit(this.jobId!);
          this.close();
          this.submitting = false;
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('rerenderModal.rerenderError'));
          this.submitting = false;
        },
      });
    }
  }
}
