import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KeyConnectionStatus, KeyStatus, Provider } from '@short-ia/shared';
import {
  Camera,
  Cpu,
  Film,
  Globe,
  Image,
  Key,
  Layers,
  LucideAngularModule,
  Mic,
  Music,
  RefreshCw,
  Sliders,
  Sparkles,
  Volume2,
  Waves,
  X,
  Zap,
} from 'lucide-angular';
import {
  SelectOption,
  getElevenLabsModelOptions,
  getElevenLabsVoiceOptions,
  getGeminiImageModelOptions,
  getGeminiModelOptions,
  getGeminiVoiceOptions,
  getOpenAIModelOptions,
  getOpenAiImageModelOptions,
  getOpenAiTtsVoiceOptions,
} from '../../constants/provider-options';
import { I18nService } from '../../services/i18n.service';
import { ProviderStatusService } from '../../services/provider-status.service';
import {
  ProviderCategory,
  ProviderItemConfig,
  getCategoryLabel as getCategoryLabelFromConfig,
  getProvidersList,
} from './provider-marketplace.config';

export { KeyStatus };
export type { KeyConnectionStatus };

export interface AppConfig {
  LLM_PROVIDER?: string;
  TTS_PROVIDER?: string;
  IMAGE_PROVIDER?: string;
  [key: string]: any;
}

export interface ProviderItem {
  id: string;
  name: string;
  category: ProviderCategory;
  description: string;
  badgeIcon: any;
  color: string;
  apiKeyField?: keyof AppConfig;
  modelField?: keyof AppConfig;
}

@Component({
  selector: 'app-provider-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './provider-marketplace.component.html',
  styleUrl: './provider-marketplace.component.scss',
})
export class ProviderMarketplaceComponent implements OnDestroy {
  Provider = Provider;
  Category = ProviderCategory;

  @Input({ required: true }) config!: AppConfig;
  @Output() configChange = new EventEmitter<AppConfig>();
  @Output() onSave = new EventEmitter<void>();
  @Output() onTestKey = new EventEmitter<{ provider: string; key?: string }>();
  @Output() onOpenHelp = new EventEmitter<string>();
  @Input() keyStatusMap: Record<string, KeyConnectionStatus> = {};
  providerStatus = inject(ProviderStatusService);

  getKeyStatus(id: string): KeyConnectionStatus {
    if (this.keyStatusMap && this.keyStatusMap[id]) {
      return this.keyStatusMap[id];
    }

    return this.providerStatus.getStatus(id, this.config);
  }

  getCardBorderColor(id: string): string {
    if (id === Provider.GOOGLE_FLOW) {
      return '#22c55e';
    }

    const status = this.getKeyStatus(id);

    if (status === KeyStatus.CONNECTED) {
      return '#22c55e';
    }

    return 'var(--border)';
  }

  getStatusColor(id: string): string {
    if (id === Provider.GOOGLE_FLOW) {
      return '#22c55e';
    }

    const status = this.getKeyStatus(id);

    switch (status) {
      case KeyStatus.CONNECTED:
        return '#22c55e';
      case KeyStatus.ERROR:
        return '#ef4444';
      case KeyStatus.UNTESTED:
        return '#f59e0b';
      default:
        return '#64748b';
    }
  }

  getStatusText(id: string): string {
    if (id === Provider.GOOGLE_FLOW) {
      return 'Extensión Lista';
    }

    const status = this.getKeyStatus(id);

    switch (status) {
      case KeyStatus.CONNECTED:
        return this.i18n.t('settings.marketplace.connected');
      case KeyStatus.ERROR:
        return this.i18n.t('settings.marketplace.errorStatus');
      case KeyStatus.UNTESTED:
        return this.i18n.t('settings.marketplace.untested');
      default:
        return this.i18n.t('settings.marketplace.notConfigured');
    }
  }

  i18n = inject(I18nService);

  activeFilter = signal<ProviderCategory>(ProviderCategory.All);
  selectedModalProvider = signal<ProviderItem | ProviderItemConfig | null>(null);
  testingMap = signal<Record<string, boolean>>({});

  SparklesIcon = Sparkles;
  VolumeIcon = Volume2;
  ImageIcon = Image;
  SlidersIcon = Sliders;
  ZapIcon = Zap;
  RefreshIcon = RefreshCw;
  XIcon = X;
  KeyIcon = Key;
  GlobeIcon = Globe;
  CpuIcon = Cpu;
  MicIcon = Mic;
  FilmIcon = Film;
  MusicIcon = Music;
  CameraIcon = Camera;
  LayersIcon = Layers;
  WavesIcon = Waves;

  filteredProviders(): ProviderItemConfig[] {
    const filter = this.activeFilter();
    const providersList = getProvidersList(this.i18n);

    if (filter === ProviderCategory.All) {
      return providersList;
    }

    return providersList.filter((p) => p.category === filter);
  }

  getCategoryLabel(category: ProviderItemConfig['category']): string {
    return getCategoryLabelFromConfig(category, this.i18n);
  }

  getApiKeyValue(field: keyof AppConfig): string {
    return (this.config[field] as string) || '';
  }

  setApiKeyValue(field: keyof AppConfig, value: string) {
    (this.config as any)[field] = value;
    this.configChange.emit(this.config);
  }

  get openAiModelOptions(): SelectOption[] {
    return getOpenAIModelOptions(this.i18n);
  }

  get openAiTtsVoiceOptions(): SelectOption[] {
    return getOpenAiTtsVoiceOptions(this.i18n);
  }

  get openAiImageModelOptions(): SelectOption[] {
    return getOpenAiImageModelOptions();
  }

  get elevenLabsModelOptions(): SelectOption[] {
    return getElevenLabsModelOptions(this.i18n);
  }

  get elevenLabsVoiceOptions(): SelectOption[] {
    return getElevenLabsVoiceOptions(this.i18n);
  }

  get geminiModelOptions(): SelectOption[] {
    return getGeminiModelOptions(this.i18n);
  }

  get geminiVoiceOptions(): SelectOption[] {
    return getGeminiVoiceOptions(this.i18n);
  }

  get geminiImageModelOptions(): SelectOption[] {
    return getGeminiImageModelOptions();
  }

  isPrimaryLlm(id: string): boolean {
    return this.config.LLM_PROVIDER === id;
  }

  isPrimaryTts(id: string): boolean {
    return this.config.TTS_PROVIDER === id;
  }

  isPrimaryVisuals(id: string): boolean {
    return this.config.IMAGE_PROVIDER === id;
  }

  testKey(providerId: string) {
    const fieldMap: Record<string, keyof AppConfig> = {
      gemini: 'GEMINI_API_KEY',
      openai: 'OPENAI_API_KEY',
      openrouter: 'OPEN_ROUTER_API_KEY',
      elevenlabs: 'ELEVENLABS_API_KEY',
      pexels: 'PEXELS_API_KEY',
      pixabay: 'PIXABAY_API_KEY',
      unsplash: 'UNSPLASH_API_KEY',
      freesound: 'FREESOUND_API_KEY',
      jamendo: 'JAMENDO_CLIENT_ID',
    };

    const keyField = fieldMap[providerId];
    const rawKey = keyField ? (this.config[keyField] as string) : undefined;

    this.testingMap.update((map) => ({ ...map, [providerId]: true }));
    this.onTestKey.emit({ provider: providerId, key: rawKey });

    setTimeout(() => {
      this.testingMap.update((map) => ({ ...map, [providerId]: false }));
    }, 4000);
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }

  openConfigModal(item: ProviderItem | ProviderItemConfig) {
    document.body.style.overflow = 'hidden';
    this.selectedModalProvider.set(item);
  }

  closeModal() {
    document.body.style.overflow = '';
    this.selectedModalProvider.set(null);
  }

  saveAndCloseModal() {
    this.closeModal();
    this.onSave.emit();
  }
}
