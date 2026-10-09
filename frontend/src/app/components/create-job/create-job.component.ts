import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  OnInit,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AppLanguage,
  DEFAULT_GEMINI_TTS_VOICE,
  ElevenLabsModel,
  GeminiTextModel,
  GeminiTtsModel,
  OpenAITextModel,
  OpenAITtsModel,
  OpenRouterTextModel,
  Provider,
  SubtitlePosition,
  VideoAspectRatio,
  VideoLanguage,
} from '@short-ia/shared';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  FileText,
  Layers,
  Lightbulb,
  Loader,
  LucideAngularModule,
  Mic,
  Music,
  Play,
  Plus,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Square,
  Trash2,
  Type,
  Volume2,
  Zap,
} from 'lucide-angular';
import {
  CREATE_JOB_DEFAULTS,
  FREESOUND_PRESETS,
  PRESET_OPENROUTER_MODELS,
  SelectOption,
  getAspectRatioOptions,
  getBgmModeOptions,
  getElevenLabsModelOptions,
  getElevenLabsVoiceOptions,
  getGeminiModelOptions,
  getGeminiTtsModelOptions,
  getGeminiVoiceOptions,
  getImageProviderOptions,
  getLlmProviderOptions,
  getOpenAIModelOptions,
  getOpenAiTtsModelOptions,
  getOpenAiTtsVoiceOptions,
  getOpenRouterPresetOptions,
  getSubtitleFontOptions,
  getSubtitlePositionOptions,
  getSubtitleSizeOptions,
  getToneOptions,
  getTtsProviderOptions,
  getTtsStyleOptions,
  getVideoLanguageOptions,
} from '../../constants/provider-options';

import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ProviderStatusService } from '../../services/provider-status.service';
import { ToastService } from '../../services/toast.service';

const STORAGE_KEY = 'short_ia_create_job_settings';

import { BgmModalComponent, BgmModalResult } from '../bgm-modal/bgm-modal.component';
import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';
import { IdeasModalComponent, VideoIdea } from '../ideas-modal/ideas-modal.component';
import { SubtitlePreviewComponent } from '../subtitle-preview/subtitle-preview.component';

@Component({
  selector: 'app-create-job',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    ConfigHelpModalComponent,
    SubtitlePreviewComponent,
    IdeasModalComponent,
    BgmModalComponent,
  ],
  templateUrl: './create-job.component.html',
  styleUrl: './create-job.component.scss',
})
export class CreateJobComponent implements OnInit {
  @ViewChild('voiceAudioPlayer') voiceAudioPlayer!: ElementRef<HTMLAudioElement>;
  @ViewChild('bgmAudioPlayer') bgmAudioPlayer!: ElementRef<HTMLAudioElement>;

  jobService = inject(JobService);
  toastService = inject(ToastService);
  providerStatus = inject(ProviderStatusService);
  i18n = inject(I18nService);
  serverConfig = signal<any>({});

  Provider = Provider;
  GeminiModels = GeminiTextModel;
  OpenAIModels = OpenAITextModel;
  OpenRouterModels = OpenRouterTextModel;
  GeminiTtsModels = GeminiTtsModel;
  ElevenLabsModels = ElevenLabsModel;
  OpenAITtsModels = OpenAITtsModel;

  ZapIcon = Zap;
  SettingsIcon = Settings;
  RocketIcon = Rocket;
  LayersIcon = Layers;
  FileTextIcon = FileText;
  PlusIcon = Plus;
  Trash2Icon = Trash2;
  MicIcon = Mic;
  PlayIcon = Play;
  LoaderIcon = Loader;
  SquareIcon = Square;
  LightbulbIcon = Lightbulb;
  Volume2Icon = Volume2;
  TypeIcon = Type;
  BotIcon = Bot;
  ClapperboardIcon = Clapperboard;
  MusicIcon = Music;
  ChevronDownIcon = ChevronDown;
  ChevronUpIcon = ChevronUp;
  SparklesIcon = Sparkles;
  SearchIcon = Search;

  showIdeasModal = signal(false);
  showBgmModal = signal(false);
  selectedBgmName = signal('');

  loadingBgmPreview = signal(false);
  isPlayingBgm = signal(false);
  private currentBgmObjectURL: string | null = null;

  creationMode: 'single' | 'batch' = 'single';
  batchTopicBlocks: string[] = ['', ''];

  topic = '';
  webSearch = true;
  llmProvider = '';
  geminiModel: string = GeminiTextModel.FLASH_2_5;
  openaiModel: string = OpenAITextModel.GPT_4O_MINI;
  openrouterModel = '';
  tone = 'entretenido';
  language = 'español';
  ttsProvider = '';
  geminiTtsModel: string = GeminiTtsModel.FLASH_TTS_2_5;
  elevenlabsModel: string = ElevenLabsModel.MULTILINGUAL_V2;
  openaiTtsModel: string = OpenAITtsModel.TTS_1;

  geminiVoice: string = CREATE_JOB_DEFAULTS.geminiVoice;
  elevenlabsVoice: string = CREATE_JOB_DEFAULTS.elevenlabsVoice;
  openaiVoice: string = CREATE_JOB_DEFAULTS.openaiVoice;

  get voice(): string {
    switch (this.ttsProvider) {
      case Provider.ELEVENLABS:
        return this.elevenlabsVoice;
      case Provider.OPENAI:
        return this.openaiVoice;
      case Provider.GEMINI:
      default:
        return this.geminiVoice;
    }
  }

  set voice(val: string) {
    switch (this.ttsProvider) {
      case Provider.ELEVENLABS:
        this.elevenlabsVoice = val;
        break;
      case Provider.OPENAI:
        this.openaiVoice = val;
        break;
      case Provider.GEMINI:
      default:
        this.geminiVoice = val;
        break;
    }
  }

  voiceStyle = 'happy';

  voiceInstructions = '';
  imageProvider = '';
  aspectRatio: VideoAspectRatio = VideoAspectRatio.PORTRAIT;
  targetDuration = 60;
  numScenes = 6;
  clipDuration = 10;

  // Subtitle Style Defaults
  subFont = 'Arial Black';
  subSize = '150';
  subPosition: SubtitlePosition = SubtitlePosition.BOTTOM;
  subPrimaryColor = '#ffffff';
  subActiveColor = '#ffff00';
  subWords = 3;
  subUppercase = true;

  batchTopics = '';
  bgmMode = 'tone';
  bgmTrack = '';

  presetOpenRouterModels = PRESET_OPENROUTER_MODELS;

  isPresetOpenRouterModel(model?: string): boolean {
    if (model === undefined || model === null) {
      return true;
    }

    return this.presetOpenRouterModels.includes(model);
  }

  onOpenRouterModelSelect(value: string) {
    if (value === 'custom') {
      if (this.isPresetOpenRouterModel(this.openrouterModel)) {
        this.openrouterModel = 'custom';
      }
    } else {
      this.openrouterModel = value;
    }

    this.saveSettings();
  }

  bgmVolume = 0.3;
  bgmTracks: string[] = [];
  editScript = true;

  get subtitleFonts() {
    return getSubtitleFontOptions(this.i18n);
  }

  get subtitleSizes() {
    return getSubtitleSizeOptions(this.i18n);
  }

  get subtitlePositions() {
    return getSubtitlePositionOptions(this.i18n);
  }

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

  get geminiTtsModelOptions() {
    return getGeminiTtsModelOptions(this.i18n);
  }

  get elevenlabsModelOptions() {
    return getElevenLabsModelOptions(this.i18n);
  }

  get openaiTtsModelOptions() {
    return getOpenAiTtsModelOptions(this.i18n);
  }

  get toneOptions() {
    return getToneOptions(this.i18n);
  }

  get llmProviderOptions() {
    return getLlmProviderOptions(this.i18n);
  }

  get geminiModelOptions() {
    return getGeminiModelOptions(this.i18n);
  }

  get openaiModelOptions() {
    return getOpenAIModelOptions(this.i18n);
  }

  get openrouterPresetOptions() {
    return getOpenRouterPresetOptions(this.i18n);
  }

  get ttsProviderOptions() {
    return getTtsProviderOptions(this.i18n);
  }

  get imageProviderOptions() {
    return getImageProviderOptions(this.i18n);
  }

  get aspectRatioOptions() {
    return getAspectRatioOptions(this.i18n);
  }

  get videoLanguageOptions() {
    return getVideoLanguageOptions(this.i18n);
  }

  freesoundPresets = FREESOUND_PRESETS;

  showAdvanced = signal(false);
  loading = signal(false);
  activeHelpKey = signal<Provider | string | null>(null);

  openConfigHelp(key: Provider | string) {
    this.activeHelpKey.set(key);
  }

  closeConfigHelp() {
    this.activeHelpKey.set(null);
  }

  @Output() generate = new EventEmitter<any>();

  ngOnInit() {
    this.loadSettings();
    this.jobService.getBgmTracks().subscribe({
      next: (res) => {
        this.bgmTracks = (res.tracks || []).map((t: any) => t.filename || t);
      },
    });
  }

  toggleAdvanced() {
    this.showAdvanced.set(!this.showAdvanced());
  }

  playVoicePreview() {
    const voice = (this.voice || DEFAULT_GEMINI_TTS_VOICE).toLowerCase();
    const langCode = this.language || this.i18n.currentLanguage() || AppLanguage.ENGLISH;

    if (this.voiceAudioPlayer && this.voiceAudioPlayer.nativeElement) {
      const audio = this.voiceAudioPlayer.nativeElement;
      let toastShown = false;

      const showErrorToast = (err?: any) => {
        if (err) console.warn('Error al reproducir preview de voz:', err);

        if (!toastShown) {
          toastShown = true;
          this.toastService.error(this.i18n.t('createJob.voicePreviewError'));
        }
      };

      audio.onerror = () => {
        if (audio.src && !audio.src.includes('/voices/es/')) {
          audio.src = `/audio/voices/en/${voice}.mp3`;
          audio.play().catch((err) => showErrorToast(err));
        } else {
          showErrorToast();
        }
      };

      audio.src = `/audio/voices/${langCode}/${voice}.mp3`;

      audio.play().catch(() => {
        if (langCode !== 'en') {
          audio.src = `/audio/voices/en/${voice}.mp3`;
          audio.play().catch((err) => showErrorToast(err));
        } else {
          showErrorToast();
        }
      });
    }
  }

  playBgmPreview() {
    if (this.isPlayingBgm()) {
      if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
        this.bgmAudioPlayer.nativeElement.pause();
        this.bgmAudioPlayer.nativeElement.currentTime = 0;
      }

      this.isPlayingBgm.set(false);

      return;
    }

    if (this.bgmMode === 'none') return;

    this.loadingBgmPreview.set(true);

    this.jobService.previewBgm(this.bgmMode, this.bgmTrack, this.tone).subscribe({
      next: (blob) => {
        this.loadingBgmPreview.set(false);

        if (this.currentBgmObjectURL) {
          URL.revokeObjectURL(this.currentBgmObjectURL);
        }

        const objectUrl = URL.createObjectURL(blob);
        this.currentBgmObjectURL = objectUrl;

        if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
          const audio = this.bgmAudioPlayer.nativeElement;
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
        }
      },
      error: (err) => {
        console.error('Error cargando preview de BGM:', err);
        this.loadingBgmPreview.set(false);
        this.isPlayingBgm.set(false);
      },
    });
  }

  saveSettings() {
    try {
      const settings = {
        webSearch: this.webSearch,
        llmProvider: this.llmProvider,
        geminiModel: this.geminiModel,
        openaiModel: this.openaiModel,
        openrouterModel: this.openrouterModel,
        tone: this.tone,
        language: this.language,
        ttsProvider: this.ttsProvider,
        geminiTtsModel: this.geminiTtsModel,
        elevenlabsModel: this.elevenlabsModel,
        openaiTtsModel: this.openaiTtsModel,
        geminiVoice: this.geminiVoice,
        elevenlabsVoice: this.elevenlabsVoice,
        openaiVoice: this.openaiVoice,
        voice: this.voice,
        voiceStyle: this.voiceStyle,
        voiceInstructions: this.voiceInstructions,
        imageProvider: this.imageProvider,
        aspectRatio: this.aspectRatio,
        targetDuration: this.targetDuration,
        numScenes: this.numScenes,
        clipDuration: this.clipDuration,
        subFont: this.subFont,
        subSize: this.subSize,
        subPosition: this.subPosition,
        subPrimaryColor: this.subPrimaryColor,
        subActiveColor: this.subActiveColor,
        subWords: this.subWords,
        subUppercase: this.subUppercase,
        bgmMode: this.bgmMode,
        bgmTrack: this.bgmTrack,
        bgmVolume: this.bgmVolume,
        editScript: this.editScript,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

      // Guardar también en la base de datos SQLite del servidor
      this.jobService
        .saveSettings({
          DEFAULT_VOICE_INSTRUCTIONS: this.voiceInstructions,
          DEFAULT_SUBTITLE_FONT: this.subFont,
          DEFAULT_SUBTITLE_SIZE: this.subSize,
          DEFAULT_SUBTITLE_POSITION: this.subPosition,
          DEFAULT_SUBTITLE_PRIMARY_COLOR: this.subPrimaryColor,
          DEFAULT_SUBTITLE_ACTIVE_COLOR: this.subActiveColor,
          DEFAULT_SUBTITLE_WORDS_PER_BLOCK: this.subWords,
          DEFAULT_SUBTITLE_UPPERCASE: this.subUppercase,
        })
        .subscribe({ error: () => {} });
    } catch (e) {
      console.warn('Error guardando en localStorage:', e);
    }
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const setting = JSON.parse(saved);

        if (setting.webSearch !== undefined) this.webSearch = setting.webSearch;
        if (setting.llmProvider !== undefined) this.llmProvider = setting.llmProvider;
        if (setting.geminiModel !== undefined) this.geminiModel = setting.geminiModel;
        if (setting.openaiModel !== undefined) this.openaiModel = setting.openaiModel;
        if (setting.openrouterModel !== undefined) this.openrouterModel = setting.openrouterModel;
        if (setting.tone) this.tone = setting.tone;
        if (setting.language) this.language = setting.language ?? VideoLanguage.ENGLISH;
        if (setting.ttsProvider !== undefined) this.ttsProvider = setting.ttsProvider;
        if (setting.geminiTtsModel !== undefined) this.geminiTtsModel = setting.geminiTtsModel;
        if (setting.elevenlabsModel !== undefined) this.elevenlabsModel = setting.elevenlabsModel;
        if (setting.openaiTtsModel !== undefined) this.openaiTtsModel = setting.openaiTtsModel;
        if (setting.geminiVoice !== undefined) this.geminiVoice = setting.geminiVoice;
        if (setting.elevenlabsVoice !== undefined) this.elevenlabsVoice = setting.elevenlabsVoice;
        if (setting.openaiVoice !== undefined) this.openaiVoice = setting.openaiVoice;
        if (setting.voice !== undefined && setting.geminiVoice === undefined) {
          this.voice = setting.voice;
        }

        if (setting.voiceStyle !== undefined) this.voiceStyle = setting.voiceStyle;
        if (setting.voiceInstructions !== undefined)
          this.voiceInstructions = setting.voiceInstructions;
        if (setting.imageProvider !== undefined) this.imageProvider = setting.imageProvider;
        if (setting.aspectRatio) this.aspectRatio = setting.aspectRatio;
        if (setting.targetDuration) this.targetDuration = setting.targetDuration;
        if (setting.numScenes) this.numScenes = setting.numScenes;
        if (setting.clipDuration) this.clipDuration = setting.clipDuration;
        if (setting.subFont) this.subFont = setting.subFont;
        if (setting.subSize) this.subSize = setting.subSize;
        if (setting.subPosition) this.subPosition = setting.subPosition;
        if (setting.subPrimaryColor) this.subPrimaryColor = setting.subPrimaryColor;
        if (setting.subActiveColor) this.subActiveColor = setting.subActiveColor;
        if (setting.subWords) this.subWords = setting.subWords;
        if (setting.subUppercase !== undefined) this.subUppercase = setting.subUppercase;
        if (setting.bgmMode) this.bgmMode = setting.bgmMode;
        if (setting.bgmTrack !== undefined) this.bgmTrack = setting.bgmTrack;
        if (setting.bgmVolume !== undefined) this.bgmVolume = setting.bgmVolume;
        if (setting.editScript !== undefined) this.editScript = setting.editScript;
      }
    } catch (e) {
      console.warn('Error cargando de localStorage:', e);
    }

    // Sincronizar desde la BD del backend si existen valores por defecto guardados
    this.jobService.getSettings().subscribe({
      next: (config) => {
        this.serverConfig.set(config);

        if (config.PROVIDER_STATUSES) {
          this.providerStatus.loadStatuses(config.PROVIDER_STATUSES as any);
        }

        if (config.LLM_PROVIDER) {
          this.llmProvider = config.LLM_PROVIDER;
        }

        if (config.TTS_PROVIDER) {
          this.ttsProvider = config.TTS_PROVIDER;
        }

        if (config.IMAGE_PROVIDER) {
          this.imageProvider = config.IMAGE_PROVIDER;
        }

        if (config.DEFAULT_VOICE_INSTRUCTIONS) {
          this.voiceInstructions = config.DEFAULT_VOICE_INSTRUCTIONS;
        }

        if (config.DEFAULT_SUBTITLE_FONT) {
          this.subFont = config.DEFAULT_SUBTITLE_FONT;
        }

        if (config.DEFAULT_SUBTITLE_SIZE) {
          this.subSize = String(config.DEFAULT_SUBTITLE_SIZE);
        }

        if (config.DEFAULT_SUBTITLE_POSITION) {
          this.subPosition = config.DEFAULT_SUBTITLE_POSITION;
        }

        if (config.DEFAULT_SUBTITLE_PRIMARY_COLOR) {
          this.subPrimaryColor = config.DEFAULT_SUBTITLE_PRIMARY_COLOR;
        }

        if (config.DEFAULT_SUBTITLE_ACTIVE_COLOR) {
          this.subActiveColor = config.DEFAULT_SUBTITLE_ACTIVE_COLOR;
        }

        if (config.DEFAULT_SUBTITLE_WORDS_PER_BLOCK) {
          this.subWords = Number(config.DEFAULT_SUBTITLE_WORDS_PER_BLOCK);
        }

        if (config.DEFAULT_SUBTITLE_UPPERCASE !== undefined) {
          this.subUppercase = config.DEFAULT_SUBTITLE_UPPERCASE;
        }
      },
    });
  }

  addTopicBlock() {
    if (this.batchTopicBlocks.length < 5) {
      this.batchTopicBlocks.push('');
    }
  }

  removeTopicBlock(index: number) {
    if (this.batchTopicBlocks.length > 1) {
      this.batchTopicBlocks.splice(index, 1);
    }
  }

  getActiveBatchBlocksCount(): number {
    return this.batchTopicBlocks.filter((t) => t.trim() !== '').length;
  }

  get activeLlmModel(): string {
    switch (this.llmProvider) {
      case Provider.OPENAI:
        return this.openaiModel;
      case Provider.OPENROUTER:
        return this.openrouterModel;
      case Provider.GEMINI_WEB:
      case Provider.CHATGPT_WEB:
        return 'Chrome Ext';
      case Provider.GEMINI:
      default:
        return this.geminiModel;
    }
  }

  openIdeasModal() {
    this.showIdeasModal.set(true);
  }

  closeIdeasModal() {
    this.showIdeasModal.set(false);
  }

  openBgmModal() {
    this.showBgmModal.set(true);
  }

  closeBgmModal() {
    this.showBgmModal.set(false);
  }

  onBgmTrackSelected(result: BgmModalResult) {
    this.bgmMode = result.mode;
    this.bgmTrack = result.track;
    this.selectedBgmName.set(result.name + (result.artist ? ` - ${result.artist}` : ''));
    this.saveSettings();
  }

  clearSelectedBgm() {
    this.bgmTrack = '';
    this.selectedBgmName.set('');
    this.saveSettings();
  }

  formatIdeaFullText(idea: VideoIdea): string {
    const parts: string[] = [];

    if (idea.tema_cientifico) {
      parts.push(`${idea.tema_cientifico}`);
    }

    if (idea.titulo_sugerido) {
      parts.push(`${idea.titulo_sugerido}`);
    }

    if (idea.gancho_0_3s) {
      parts.push(`Gancho (0-3s):\n${idea.gancho_0_3s}`);
    }

    if (idea.explicacion_narrada) {
      parts.push(`Explicación:\n${idea.explicacion_narrada}`);
    }

    if (idea.apoyo_visual_sugerido) {
      parts.push(`B-Roll Sugerido:\n${idea.apoyo_visual_sugerido}`);
    }

    if (idea.cierre_o_cta) {
      parts.push(`Cierre / CTA:\n${idea.cierre_o_cta}`);
    }

    return parts.join('\n\n');
  }

  formatIdeaSummary(idea: VideoIdea): string {
    return idea.titulo_sugerido
      ? `${idea.titulo_sugerido} — ${idea.tema_cientifico}`
      : idea.tema_cientifico || idea.gancho_0_3s;
  }

  onApplySelectedIdeas(ideas: VideoIdea[]) {
    if (!ideas || ideas.length === 0) return;

    if (this.creationMode === 'single') {
      if (ideas.length === 1) {
        this.topic = this.formatIdeaFullText(ideas[0]);
      } else {
        this.topic = ideas.map((idea) => this.formatIdeaFullText(idea)).join('\n\n---\n\n');
      }
      this.toastService.show(this.i18n.t('ideasModal.appliedToast'), 'success');
    } else {
      for (const idea of ideas) {
        const summaryText = this.formatIdeaSummary(idea);
        const firstEmptyIndex = this.batchTopicBlocks.findIndex((t) => !t.trim());

        if (firstEmptyIndex !== -1) {
          this.batchTopicBlocks[firstEmptyIndex] = summaryText;
        } else if (this.batchTopicBlocks.length < 5) {
          this.batchTopicBlocks.push(summaryText);
        } else {
          break;
        }
      }

      this.toastService.show(
        this.i18n.t('ideasModal.batchAddedToast', { count: ideas.length }),
        'success',
      );
    }

    this.saveSettings();
  }

  onSelectIdea(idea: VideoIdea) {
    const fullText = this.formatIdeaFullText(idea);

    if (this.creationMode === 'single') {
      this.topic = fullText;
    } else {
      const summaryText = this.formatIdeaSummary(idea);

      const firstEmptyIndex = this.batchTopicBlocks.findIndex((t) => !t.trim());

      if (firstEmptyIndex !== -1) {
        this.batchTopicBlocks[firstEmptyIndex] = summaryText;
      } else if (this.batchTopicBlocks.length < 5) {
        this.batchTopicBlocks.push(summaryText);
      } else {
        this.batchTopicBlocks[this.batchTopicBlocks.length - 1] = summaryText;
      }
    }

    this.saveSettings();
  }

  onFillBatchIdeas(ideas: VideoIdea[]) {
    if (!ideas || ideas.length === 0) return;

    const newBlocks: string[] = [];

    for (let i = 0; i < Math.min(ideas.length, 5); i++) {
      const idea = ideas[i];

      const formatted = idea.titulo_sugerido
        ? `${idea.titulo_sugerido} — ${idea.tema_cientifico}`
        : idea.tema_cientifico || idea.gancho_0_3s;

      newBlocks.push(formatted);
    }

    while (newBlocks.length < 2) {
      newBlocks.push('');
    }

    this.batchTopicBlocks = newBlocks;
    this.saveSettings();
  }

  get canSubmit(): boolean {
    if (this.loading()) return false;

    if (this.creationMode === 'single') {
      return !!this.topic?.trim();
    }

    return this.getActiveBatchBlocksCount() > 0 || !!this.batchTopics?.trim();
  }

  onSubmit() {
    let parsedBatchTopics: string[] = [];

    if (this.creationMode === 'batch') {
      parsedBatchTopics = this.batchTopicBlocks
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      // Si por alguna razón los bloques están vacíos pero hay texto en batchTopics, usarlo como fallback
      if (parsedBatchTopics.length === 0 && this.batchTopics.trim()) {
        parsedBatchTopics = this.batchTopics
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
    } else {
      if (this.batchTopics.trim()) {
        parsedBatchTopics = this.batchTopics
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
    }

    if (this.creationMode === 'single' && !this.topic && parsedBatchTopics.length === 0) {
      return;
    }
    if (this.creationMode === 'batch' && parsedBatchTopics.length === 0) {
      return;
    }

    this.loading.set(true);
    const isBatch = this.creationMode === 'batch' && parsedBatchTopics.length > 0;

    const selectedLlmModel = {
      [Provider.GEMINI]: this.geminiModel,
      [Provider.OPENAI]: this.openaiModel,
      [Provider.OPENROUTER]:
        this.openrouterModel && this.openrouterModel !== OpenRouterTextModel.CUSTOM
          ? this.openrouterModel
          : undefined,
    }[this.llmProvider];

    const selectedTtsModel = {
      [Provider.GEMINI]: this.geminiTtsModel,
      [Provider.ELEVENLABS]: this.elevenlabsModel,
      [Provider.OPENAI]: this.openaiTtsModel,
    }[this.ttsProvider];

    const payload: any = {
      topic: this.creationMode === 'single' ? this.topic : parsedBatchTopics[0],
      web_search: this.webSearch,
      llm_provider: this.llmProvider || undefined,
      llm_model: selectedLlmModel,
      tone: this.tone,
      language: this.language,
      tts_provider: this.ttsProvider || undefined,
      tts_model: selectedTtsModel,
      voice: this.voice || undefined,
      voice_style: this.voiceStyle || undefined,
      voice_instructions: this.voiceInstructions.trim() || undefined,
      image_provider: this.imageProvider || undefined,

      aspect_ratio: this.aspectRatio,
      target_duration_seconds: this.targetDuration,
      num_scenes: this.numScenes,
      clip_duration_seconds: this.clipDuration,
      subtitle_style: {
        font_name: this.subFont,
        font_size: parseInt(this.subSize, 10),
        position: this.subPosition,
        primary_color: this.subPrimaryColor,
        active_color: this.subActiveColor,
        words_per_block: this.subWords,
        uppercase: this.subUppercase,
      },
      bgm: {
        mode: this.bgmMode,
        filename: this.bgmTrack || undefined,
        volume: this.bgmVolume,
      },
      auto_mode: isBatch ? true : !this.editScript,
    };

    if (isBatch) {
      payload.topics = parsedBatchTopics;
    }

    this.generate.emit({
      payload,
      isBatch,
      onComplete: () => this.loading.set(false),
    });
  }
}
