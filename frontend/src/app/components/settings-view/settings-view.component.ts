import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clapperboard,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Key,
  Lightbulb,
  LucideAngularModule,
  Mic,
  Monitor,
  Moon,
  Palette,
  Plug2,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Upload,
  WifiOff,
  Youtube,
  Zap,
} from 'lucide-angular';
import { firstValueFrom } from 'rxjs';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

import {
  AppLanguage,
  AppTheme,
  GeminiImageModel,
  GeminiTextModel,
  GeminiTtsModel,
  KeyConnectionStatus,
  KeyStatus,
  Provider,
} from '@short-ia/shared';

import { copyTextToClipboard } from '@short-ia/shared/helpers';
import {
  getAppLanguageOptions,
  getElevenLabsVoiceOptions,
  getGeminiImageModelOptions,
  getGeminiModelOptions,
  getGeminiTtsModelOptions,
  getOpenAIModelOptions,
  getOpenAiTtsVoiceOptions,
  getOpenRouterPresetOptions,
  getSettingsImageProviderOptions,
  getSettingsLlmProviderOptions,
  getSettingsTtsProviderOptions,
  PRESET_OPENROUTER_MODELS,
  SelectOption,
} from '../../constants/provider-options';
import { I18nService } from '../../services/i18n.service';
import { ProviderStatusService } from '../../services/provider-status.service';
import { ThemeService } from '../../services/theme.service';
import { VersionChangelogService } from '../../services/version-changelog.service';
import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';
import { ProviderMarketplaceComponent } from '../provider-marketplace/provider-marketplace.component';

@Component({
  selector: 'app-settings-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    ConfigHelpModalComponent,
    ProviderMarketplaceComponent,
  ],
  templateUrl: './settings-view.component.html',
  styleUrl: './settings-view.component.scss',
})
export class SettingsViewComponent implements OnInit, OnDestroy {
  @Output() openOnboarding = new EventEmitter<void>();
  @Output() openChangelog = new EventEmitter<void>();

  SettingsIcon = Settings;
  SaveIcon = Save;
  SparklesIcon = Sparkles;
  YoutubeIcon = Youtube;
  CpuIcon = Cpu;
  BotIcon = Bot;
  MicIcon = Mic;
  ClapperboardIcon = Clapperboard;
  ImageIcon = ImageIcon;
  KeyIcon = Key;
  SlidersIcon = Sliders;
  HelpCircleIcon = HelpCircle;
  Plug2Icon = Plug2;
  FolderOpenIcon = FolderOpen;
  RefreshCwIcon = RefreshCw;
  LightbulbIcon = Lightbulb;
  ExternalLinkIcon = ExternalLink;
  CheckCircle2Icon = CheckCircle2;
  WifiOffIcon = WifiOff;
  ArrowRightIcon = ArrowRight;
  ZapIcon = Zap;
  GlobeIcon = Globe;
  PaletteIcon = Palette;
  MoonIcon = Moon;
  SunIcon = Sun;
  MonitorIcon = Monitor;
  ShieldIcon = Shield;
  DownloadIcon = Download;
  UploadIcon = Upload;
  EyeIcon = Eye;
  EyeOffIcon = EyeOff;
  CopyIcon = Copy;
  CheckIcon = Check;

  config: any = {};
  saving = signal(false);

  // Seguridad & Backup
  masterKey = signal<string>('');
  showMasterKey = signal<boolean>(false);
  copiedMasterKey = signal<boolean>(false);
  exportingBackup = signal<boolean>(false);
  restoringBackup = signal<boolean>(false);
  backupPassword = '';

  pendingBackupData = signal<any>(null);
  showRestorePasswordModal = signal<boolean>(false);
  restorePasswordInput = '';
  restorePasswordError = signal<string>('');
  youtubeConnected = signal(false);
  copiedYoutubeAuthLink = signal<boolean>(false);
  youtubeChannel = signal<string | null>(null);
  youtubeStatusText = signal('');

  serverOnline = signal(false);
  activeLlmProvider = signal('GEMINI');
  activeTtsProvider = signal('GEMINI');

  flowBridgeOnline = signal(false);
  flowBridgeQueue = 0;
  activeHelpKey = signal<string | null>(null);

  presetOpenRouterModels = PRESET_OPENROUTER_MODELS;
  customModelSelected = signal(false);

  get appLanguageOptions(): SelectOption<AppLanguage>[] {
    return getAppLanguageOptions(this.i18n);
  }

  get llmProviderOptions(): SelectOption[] {
    return getSettingsLlmProviderOptions();
  }

  get geminiModelOptions(): SelectOption[] {
    return getGeminiModelOptions(this.i18n);
  }

  get openAiModelOptions(): SelectOption[] {
    return getOpenAIModelOptions(this.i18n);
  }

  get openRouterPresetOptions(): SelectOption[] {
    return getOpenRouterPresetOptions(this.i18n).slice(1);
  }

  get ttsProviderOptions(): SelectOption[] {
    return getSettingsTtsProviderOptions();
  }

  get geminiTtsModelOptions(): SelectOption[] {
    return getGeminiTtsModelOptions(this.i18n);
  }

  get openAiTtsVoiceOptions(): SelectOption[] {
    return getOpenAiTtsVoiceOptions(this.i18n);
  }

  get elevenLabsVoiceOptions(): SelectOption[] {
    return getElevenLabsVoiceOptions(this.i18n);
  }

  get imageProviderOptions(): SelectOption[] {
    return getSettingsImageProviderOptions(this.i18n);
  }

  get geminiImageModelOptions(): SelectOption[] {
    return getGeminiImageModelOptions();
  }

  isPresetModel(model?: string): boolean {
    if (!model) return true;
    return this.presetOpenRouterModels.includes(model);
  }

  onSettingChange() {
    this.jobService.saveSettings(this.config).subscribe({
      next: () => {},
      error: () => {},
    });
  }

  onOpenRouterModelSelect(value: string) {
    if (value === 'custom') {
      this.customModelSelected.set(true);

      if (this.presetOpenRouterModels.includes(this.config.OPEN_ROUTER_MODEL)) {
        this.config.OPEN_ROUTER_MODEL = '';
      }
    } else {
      this.customModelSelected.set(false);
      this.config.OPEN_ROUTER_MODEL = value;
    }

    this.onSettingChange();
  }

  openHelp(key: string) {
    this.activeHelpKey.set(key);
  }

  onHelpAction(key: string) {
    if (key === 'flow') {
      this.checkFlowBridge();
    }
  }

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    private http: HttpClient,
    public i18n: I18nService,
    public theme: ThemeService,
    public providerStatus: ProviderStatusService,
    public versionService: VersionChangelogService,
  ) {}

  AppTheme = AppTheme;
  AppLanguage = AppLanguage;
  Provider = Provider;

  onLanguageChange(lang: AppLanguage) {
    this.i18n.setLanguage(lang);
    localStorage.setItem('shortia_lang', lang);
    this.config.APP_LANGUAGE = lang;

    this.jobService.saveSettings(this.config).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('settings.saveSuccess'));

        if ((window as any).electronAPI && (window as any).electronAPI.reloadMenu) {
          (window as any).electronAPI.reloadMenu();
        }
      },
      error: (err) => {
        this.toast.error(err.error?.error || this.i18n.t('settings.saveError'));
      },
    });
  }

  onThemeChange(mode: AppTheme) {
    this.theme.setTheme(mode);
    localStorage.setItem('shortia_theme', mode);
    this.config.APP_THEME = mode;

    this.jobService.saveSettings(this.config).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('settings.saveSuccess'));
      },
      error: (err) => {
        this.toast.error(err.error?.error || this.i18n.t('settings.saveError'));
      },
    });
  }

  selectOutputFolder() {
    if ((window as any).electronAPI && (window as any).electronAPI.selectOutputFolder) {
      (window as any).electronAPI.selectOutputFolder().then((folder: string | null) => {
        if (folder) {
          this.config.OUTPUT_DIR = folder;
          this.toast.success(
            this.i18n.t('settings.preferences.outputDirUpdated').replace('{folder}', folder),
          );
        }
      });
    } else {
      const folder = prompt(
        this.i18n.t('settings.preferences.outputDirPrompt'),
        this.config.OUTPUT_DIR || './output',
      );

      if (folder) {
        this.config.OUTPUT_DIR = folder;
      }
    }
  }

  licenseStatus = signal<any>({ isActivated: false });
  verifyingLicense = signal(false);
  licenseKeyInput = '';
  testingKey = signal<Record<string, boolean>>({});

  private flowBridgeInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    this.youtubeStatusText.set(this.i18n.t('settings.youtube.checking'));
    this.loadSettings();
    this.loadMasterKey();
    this.loadLicenseStatus();
    this.checkYoutube();
    this.checkServerHealth();
    this.checkFlowBridge();
    // Polling automático cada 5 segundos para actualizar estado de la extensión
    this.flowBridgeInterval = setInterval(() => this.checkFlowBridge(), 5000);
  }

  loadLicenseStatus() {
    this.http.get<any>('/api/license/status').subscribe({
      next: (res) => {
        this.licenseStatus.set(res);
      },
      error: () => {},
    });
  }

  verifyLicense() {
    if (!this.licenseKeyInput.trim()) {
      this.toast.error(this.i18n.t('settings.gumroad.keyRequired'));

      return;
    }

    this.verifyingLicense.set(true);

    this.http.post<any>('/api/license/verify', { license_key: this.licenseKeyInput }).subscribe({
      next: (res) => {
        this.verifyingLicense.set(false);

        if (res.success) {
          this.toast.success(this.i18n.t('settings.gumroad.activatedSuccess'));
          this.licenseStatus.set(res.status);
          this.licenseKeyInput = '';
        } else {
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.verifyingLicense.set(false);
        this.toast.error(err.error?.message || this.i18n.t('settings.gumroad.connectionError'));
      },
    });
  }

  deactivateLicense() {
    this.http.post<any>('/api/license/deactivate', {}).subscribe({
      next: () => {
        this.toast.info(this.i18n.t('settings.gumroad.deactivatedSuccess'));
        this.loadLicenseStatus();
      },
    });
  }

  keyStatusMap = signal<Record<string, KeyConnectionStatus>>({});

  testKey(provider: string, key?: string) {
    this.testingKey.update((map) => ({ ...map, [provider]: true }));

    this.http.post<any>('/api/settings/test-key', { provider, key }).subscribe({
      next: (res) => {
        this.testingKey.update((map) => ({ ...map, [provider]: false }));

        if (res.success) {
          this.providerStatus.setStatus(provider, KeyStatus.CONNECTED);
          this.keyStatusMap.update((map) => ({ ...map, [provider]: KeyStatus.CONNECTED }));
          this.toast.success(res.message);
        } else {
          this.providerStatus.setStatus(provider, KeyStatus.ERROR);
          this.keyStatusMap.update((map) => ({ ...map, [provider]: KeyStatus.ERROR }));
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.testingKey.update((map) => ({ ...map, [provider]: false }));
        this.providerStatus.setStatus(provider, KeyStatus.ERROR);
        this.keyStatusMap.update((map) => ({ ...map, [provider]: KeyStatus.ERROR }));

        this.toast.error(
          err.error?.message ||
            this.i18n.t('settings.marketplace.keyValidateError').replace('{provider}', provider),
        );
      },
    });
  }

  ngOnDestroy() {
    if (this.flowBridgeInterval) {
      clearInterval(this.flowBridgeInterval);
    }

    if (this.authTimeout) {
      clearTimeout(this.authTimeout);
    }
  }

  checkServerHealth() {
    this.jobService.checkHealth().subscribe({
      next: (res) => {
        this.serverOnline.set(true);

        if (res.providers) {
          this.activeLlmProvider.set((res.providers.llm || 'gemini').toUpperCase());
          this.activeTtsProvider.set((res.providers.tts || 'gemini').toUpperCase());
        }
      },
      error: () => {
        this.serverOnline.set(false);
      },
    });
  }

  loadSettings() {
    this.jobService.getSettings().subscribe({
      next: (res) => {
        this.config = { ...res };

        if (!this.config.APP_THEME) {
          this.config.APP_THEME = this.theme.themeMode();
        } else {
          this.theme.setTheme(this.config.APP_THEME);
        }

        if (!this.config.APP_LANGUAGE) {
          this.config.APP_LANGUAGE = this.i18n.currentLanguage();
        } else {
          this.i18n.setLanguage(this.config.APP_LANGUAGE);
        }

        if (res.PROVIDER_STATUSES) {
          this.providerStatus.loadStatuses(res.PROVIDER_STATUSES as any);
        }

        let hasSanitized = false;
        const validGeminiTtsModels = this.geminiTtsModelOptions.map((o) => o.key);
        if (
          !this.config.GEMINI_TTS_MODEL ||
          !validGeminiTtsModels.includes(this.config.GEMINI_TTS_MODEL)
        ) {
          this.config.GEMINI_TTS_MODEL = GeminiTtsModel.FLASH_TTS_2_5;
          hasSanitized = true;
        }

        const validGeminiModels = this.geminiModelOptions.map((o) => o.key);
        if (
          !this.config.GEMINI_TEXT_MODEL ||
          !validGeminiModels.includes(this.config.GEMINI_TEXT_MODEL)
        ) {
          this.config.GEMINI_TEXT_MODEL = GeminiTextModel.FLASH_2_5;
          hasSanitized = true;
        }

        const validGeminiImages = this.geminiImageModelOptions.map((o) => o.key);
        if (
          !this.config.GEMINI_IMAGE_MODEL ||
          !validGeminiImages.includes(this.config.GEMINI_IMAGE_MODEL)
        ) {
          this.config.GEMINI_IMAGE_MODEL = GeminiImageModel.FLASH_IMAGE_3_1;
          hasSanitized = true;
        }

        if (hasSanitized) {
          this.onSettingChange();
        }

        this.keyStatusMap.set(this.providerStatus.statusMap());
      },
      error: () => this.toast.error(this.i18n.t('settings.preferences.loadError')),
    });
  }

  checkYoutube() {
    this.jobService.getYoutubeAuthStatus().subscribe({
      next: (res) => {
        if (res.authenticated) {
          this.youtubeConnected.set(true);
          const channel = res.channelName || this.i18n.t('settings.youtube.defaultChannel');
          this.youtubeStatusText.set(
            this.i18n.t('settings.youtube.connectedStatus').replace('{channel}', channel),
          );
        } else {
          this.youtubeConnected.set(false);
          this.youtubeStatusText.set(this.i18n.t('settings.youtube.disconnectedStatus'));
        }
      },
      error: () => {
        this.youtubeConnected.set(false);
        this.youtubeStatusText.set(this.i18n.t('settings.youtube.disconnectedStatus'));
      },
    });
  }

  saveSettings() {
    this.saving.set(true);

    // Si no es google-flow, limpiar la bandera para no confundir al usuario
    this.jobService.saveSettings(this.config).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(this.i18n.t('settings.preferences.saveSuccess'));
        this.loadSettings();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.error || this.i18n.t('settings.preferences.saveError'));
      },
    });
  }

  connectYoutube() {
    if (this.config.YOUTUBE_CLIENT_ID || this.config.YOUTUBE_CLIENT_SECRET) {
      this.jobService.saveSettings(this.config).subscribe({
        next: () => {
          window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
        },
        error: () => {
          window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
        },
      });
    } else {
      window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
    }
  }

  async copyYoutubeAuthLink() {
    const fetchAndCopy = async () => {
      try {
        const res = await firstValueFrom(
          this.http.get<{ url: string }>('/api/publish/youtube/auth', {
            params: { json: 'true' },
          }),
        );

        const authUrl = res?.url || `${window.location.origin}/api/publish/youtube/auth`;
        const success = await copyTextToClipboard(authUrl);

        if (success) {
          this.copiedYoutubeAuthLink.set(true);
          this.toast.success(this.i18n.t('settings.youtube.authLinkCopied'));

          setTimeout(() => this.copiedYoutubeAuthLink.set(false), 2500);
        } else {
          this.toast.error(this.i18n.t('common.copyError') || 'Error al copiar');
        }
      } catch {
        const fallbackUrl = `${window.location.origin}/api/publish/youtube/auth`;
        await copyTextToClipboard(fallbackUrl);
        this.copiedYoutubeAuthLink.set(true);
        this.toast.success(this.i18n.t('settings.youtube.authLinkCopied'));
        setTimeout(() => this.copiedYoutubeAuthLink.set(false), 2500);
      }
    };

    if (this.config.YOUTUBE_CLIENT_ID || this.config.YOUTUBE_CLIENT_SECRET) {
      this.jobService.saveSettings(this.config).subscribe({
        next: () => fetchAndCopy(),
        error: () => fetchAndCopy(),
      });
    } else {
      fetchAndCopy();
    }
  }

  checkFlowBridge() {
    this.http.get<any>('/api/flow-bridge/status').subscribe({
      next: (res) => {
        this.flowBridgeOnline.set(res.extensionOnline ?? false);
        this.flowBridgeQueue = res.queueLength ?? 0;
      },
      error: () => {
        this.flowBridgeOnline.set(false);
      },
    });
  }

  isDesktop(): boolean {
    return !!(window as any).electronAPI?.isDesktop;
  }

  downloadExtension() {
    this.http.get('/api/extension/download', { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');

        a.href = url;
        a.download = 'short-ia-extension.zip';
        document.body.appendChild(a);
        a.click();

        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.message || err?.message || 'Error al descargar la extensión');
      },
    });
  }

  // ── Seguridad & Copias de Seguridad ─────────────────────────────────

  private authenticatedUntil = signal<number>(0);
  private authTimeout: ReturnType<typeof setTimeout> | null = null;

  loadMasterKey() {
    this.jobService.getMasterKey().subscribe({
      next: (res) => {
        if (res && res.masterKey) {
          this.masterKey.set(res.masterKey);
        }
      },
      error: () => {},
    });
  }

  async ensureAuthenticated(reason?: string): Promise<boolean> {
    // Si ya está autenticado dentro de la ventana de tiempo (5 minutos)
    if (Date.now() < this.authenticatedUntil()) {
      return true;
    }

    const electron = (window as any).electronAPI;

    if (electron && typeof electron.promptBiometrics === 'function') {
      try {
        const authRes = await electron.promptBiometrics(
          reason || this.i18n.t('settings.backup.authPrompt'),
        );

        if (authRes && authRes.success) {
          this.authenticatedUntil.set(Date.now() + 5 * 60 * 1000);

          if (this.authTimeout) {
            clearTimeout(this.authTimeout);
          }

          this.authTimeout = setTimeout(
            () => {
              this.showMasterKey.set(false);
            },
            5 * 60 * 1000,
          );

          return true;
        } else {
          this.toast.error(this.i18n.t('settings.backup.authFailed'));

          return false;
        }
      } catch {
        this.toast.error(this.i18n.t('settings.backup.authFailed'));

        return false;
      }
    }

    // Si corre en modo web independiente, habilitamos la sesión por 5 minutos
    this.authenticatedUntil.set(Date.now() + 5 * 60 * 1000);

    return true;
  }

  async toggleShowMasterKey() {
    if (!this.showMasterKey()) {
      const ok = await this.ensureAuthenticated(this.i18n.t('settings.backup.authPrompt'));

      if (!ok) {
        return;
      }

      this.showMasterKey.set(true);
    } else {
      this.showMasterKey.set(false);
    }
  }

  async copyMasterKey() {
    let key = this.masterKey();

    if (!key) {
      try {
        const res = await firstValueFrom(this.jobService.getMasterKey());

        if (res && res.masterKey) {
          this.masterKey.set(res.masterKey);
          key = res.masterKey;
        }
      } catch {}
    }

    if (!key) {
      this.toast.error(this.i18n.t('settings.backup.loadError'));

      return;
    }

    const ok = await this.ensureAuthenticated(this.i18n.t('settings.backup.authPrompt'));

    if (!ok) {
      return;
    }

    const success = await copyTextToClipboard(key);

    if (success) {
      this.copiedMasterKey.set(true);
      this.toast.success(this.i18n.t('settings.backup.copied'));

      setTimeout(() => this.copiedMasterKey.set(false), 2500);
    } else {
      this.toast.error(this.i18n.t('settings.backup.copyError'));
    }
  }

  exportBackup() {
    this.exportingBackup.set(true);

    this.jobService.exportBackup(this.backupPassword).subscribe({
      next: (res) => {
        this.exportingBackup.set(false);

        if (res.success && res.backup) {
          const blob = new Blob([JSON.stringify(res.backup, null, 2)], {
            type: 'application/json',
          });

          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          const dateStr = new Date().toISOString().split('T')[0];

          a.href = url;
          a.download = `short-ia-backup-${dateStr}.json`;
          a.click();

          window.URL.revokeObjectURL(url);
          this.toast.success(this.i18n.t('settings.backup.exportSuccess'));
        }
      },
      error: (err) => {
        this.exportingBackup.set(false);
        this.toast.error(err.error?.error || this.i18n.t('settings.backup.exportError'));
      },
    });
  }

  triggerRestoreFile(fileInput: HTMLInputElement) {
    fileInput.click();
  }

  onRestoreFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const backupData = JSON.parse(reader.result as string);
        this.pendingBackupData.set(backupData);
        this.restorePasswordInput = '';
        this.restorePasswordError.set('');

        // Intentar restaurar automáticamente con la clave maestra actual
        this.executeRestore(backupData, '');
      } catch {
        this.toast.error(this.i18n.t('settings.backup.invalidJsonFile'));
      } finally {
        input.value = '';
      }
    };

    reader.readAsText(file);
  }

  executeRestore(backupData: any, password?: string) {
    if (!backupData) {
      return;
    }

    this.restoringBackup.set(true);
    this.restorePasswordError.set('');

    this.jobService.restoreBackup(backupData, password).subscribe({
      next: (res) => {
        this.restoringBackup.set(false);

        if (res.success) {
          this.showRestorePasswordModal.set(false);
          this.pendingBackupData.set(null);
          this.restorePasswordInput = '';
          this.restorePasswordError.set('');

          if (res.settings) {
            this.config = { ...res.settings };
          }

          this.toast.success(
            this.i18n
              .t('settings.backup.restoreSuccess')
              .replace('{count}', String(res.restoredCount || 0)),
          );
          this.loadSettings();
          this.loadLicenseStatus();
        }
      },
      error: (err) => {
        this.restoringBackup.set(false);

        if (err.error?.requiresPassword) {
          // Abrir modal para que el usuario ingrese la clave maestra original o contraseña
          this.showRestorePasswordModal.set(true);

          if (password) {
            this.restorePasswordError.set(
              err.error?.error || this.i18n.t('settings.backup.restoreError'),
            );
          }
        } else {
          this.toast.error(err.error?.error || this.i18n.t('settings.backup.restoreError'));
        }
      },
    });
  }

  submitRestoreWithPassword() {
    if (!this.restorePasswordInput.trim()) {
      this.restorePasswordError.set(this.i18n.t('settings.backup.passwordRequired'));

      return;
    }

    this.executeRestore(this.pendingBackupData(), this.restorePasswordInput.trim());
  }

  cancelRestorePasswordModal() {
    this.showRestorePasswordModal.set(false);
    this.pendingBackupData.set(null);
    this.restorePasswordInput = '';
    this.restorePasswordError.set('');
  }
}
