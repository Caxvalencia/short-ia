import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, EventEmitter, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FolderOpen,
  Globe,
  HelpCircle,
  Key,
  Lightbulb,
  LucideAngularModule,
  Monitor,
  Moon,
  Palette,
  Plug2,
  RefreshCw,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  WifiOff,
  Youtube,
  Zap,
} from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

import { AppLanguage, AppTheme, KeyConnectionStatus, KeyStatus, Provider } from '@short-ia/shared';
import { I18nService } from '../../services/i18n.service';
import { ProviderStatusService } from '../../services/provider-status.service';
import { ThemeService } from '../../services/theme.service';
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
  template: `
    <div
      style="margin-top: 24px; max-width: 1050px; width: 100%; margin-left: auto; margin-right: auto;"
    >
      <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;"
      >
        <div>
          <h2
            style="font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 10px;"
          >
            <lucide-icon
              [img]="SettingsIcon"
              size="24"
              style="color: var(--accent-1);"
            ></lucide-icon>

            {{ i18n.t('settings.title') }}
          </h2>

          <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 4px;">
            {{ i18n.t('settings.subtitle') }}
          </p>
        </div>

        <div style="display: flex; align-items: center; gap: 10px;">
          <button
            type="button"
            (click)="openOnboarding.emit()"
            class="btn-secondary"
            style="display: flex; align-items: center; gap: 6px; padding: 10px 16px; border-color: rgba(168, 85, 247, 0.4); color: var(--accent-1); font-size: 0.85rem;"
          >
            <lucide-icon [img]="SparklesIcon" size="18"></lucide-icon>
            {{ i18n.t('header.initialGuide') }}
          </button>

          <button
            class="btn-primary"
            (click)="saveSettings()"
            [disabled]="saving()"
            style="display: flex; align-items: center; gap: 8px; padding: 10px 20px;"
          >
            <lucide-icon [img]="SaveIcon" size="18"></lucide-icon>
            {{ saving() ? i18n.t('common.saving') : i18n.t('common.save') }}
          </button>
        </div>
      </div>

      <!-- Preferencias Generales del Sistema (Idioma, Tema, Output Dir) -->
      <div class="card" style="margin-bottom: 24px; border: 1px solid var(--border);">
        <h3
          style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: var(--accent-1); border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="SlidersIcon" size="20"></lucide-icon>
          {{ i18n.t('settings.preferences.title') }}
        </h3>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;"
        >
          <!-- Idioma de la Interfaz -->
          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.84rem; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;"
            >
              <lucide-icon
                [img]="GlobeIcon"
                size="16"
                style="color: var(--accent-2);"
              ></lucide-icon>
              {{ i18n.t('settings.preferences.languageLabel') }}
            </label>

            <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 8px;">
              {{ i18n.t('settings.preferences.languageDesc') }}
            </p>

            <select
              class="form-select"
              [ngModel]="i18n.currentLanguage()"
              (ngModelChange)="onLanguageChange($event)"
              style="font-size: 0.88rem;"
            >
              <option value="es">{{ i18n.t('settings.preferences.langEs') }}</option>
              <option value="en">{{ i18n.t('settings.preferences.langEn') }}</option>
              <option value="pt">{{ i18n.t('settings.preferences.langPt') }}</option>
            </select>
          </div>

          <!-- Tema Visual (Dark, Light, System) -->
          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.84rem; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;"
            >
              <lucide-icon
                [img]="PaletteIcon"
                size="16"
                style="color: var(--accent-1);"
              ></lucide-icon>
              {{ i18n.t('settings.preferences.themeLabel') }}
            </label>

            <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 8px;">
              {{ i18n.t('settings.preferences.themeDesc') }}
            </p>

            <div style="display: flex; gap: 8px;">
              <button
                type="button"
                (click)="onThemeChange(AppTheme.DARK)"
                [style.background]="
                  theme.themeMode() === AppTheme.DARK ? 'var(--accent-1)' : 'var(--bg-card)'
                "
                [style.color]="
                  theme.themeMode() === AppTheme.DARK ? '#fff' : 'var(--text-secondary)'
                "
                style="flex: 1; padding: 8px; border-radius: 8px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;"
              >
                <lucide-icon [img]="MoonIcon" size="14"></lucide-icon>

                {{ i18n.t('settings.preferences.themeDark') }}
              </button>

              <button
                type="button"
                (click)="onThemeChange(AppTheme.LIGHT)"
                [style.background]="
                  theme.themeMode() === AppTheme.LIGHT ? 'var(--accent-1)' : 'var(--bg-card)'
                "
                [style.color]="
                  theme.themeMode() === AppTheme.LIGHT ? '#fff' : 'var(--text-secondary)'
                "
                style="flex: 1; padding: 8px; border-radius: 8px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;"
              >
                <lucide-icon [img]="SunIcon" size="14"></lucide-icon>

                {{ i18n.t('settings.preferences.themeLight') }}
              </button>

              <button
                type="button"
                (click)="onThemeChange(AppTheme.SYSTEM)"
                [style.background]="
                  theme.themeMode() === AppTheme.SYSTEM ? 'var(--accent-1)' : 'var(--bg-card)'
                "
                [style.color]="
                  theme.themeMode() === AppTheme.SYSTEM ? '#fff' : 'var(--text-secondary)'
                "
                style="flex: 1; padding: 8px; border-radius: 8px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;"
              >
                <lucide-icon [img]="MonitorIcon" size="14"></lucide-icon>
                {{ i18n.t('settings.preferences.themeSystem') }}
              </button>
            </div>
          </div>

          <!-- Carpeta de Salida (Output Dir) -->
          <div style="grid-column: 1 / -1;">
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.84rem; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;"
            >
              <lucide-icon
                [img]="FolderOpenIcon"
                size="16"
                style="color: var(--accent-3);"
              ></lucide-icon>
              {{ i18n.t('settings.preferences.outputDirLabel') }}
            </label>
            <p style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 8px;">
              {{ i18n.t('settings.preferences.outputDirDesc') }}
            </p>

            <div style="display: flex; gap: 8px;">
              <input
                type="text"
                class="form-input"
                [(ngModel)]="config.OUTPUT_DIR"
                placeholder="./output"
                style="flex: 1; font-family: monospace; font-size: 0.85rem;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="selectOutputFolder()"
                style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; padding: 8px 16px; white-space: nowrap;"
              >
                <lucide-icon [img]="FolderOpenIcon" size="14"></lucide-icon>
                {{ i18n.t('settings.preferences.browseBtn') }}
              </button>
            </div>
          </div>

          <!-- Limpieza automática de archivos temporales (CLEANUP_ON_COMPLETE) -->
          <div
            style="grid-column: 1 / -1; margin-top: 6px; border-top: 1px solid var(--border); padding-top: 16px;"
          >
            <div
              style="display: flex; align-items: center; justify-content: space-between; gap: 16px; background: var(--bg-btn-secondary); padding: 14px 18px; border-radius: 12px; border: 1px solid var(--border);"
            >
              <div>
                <div
                  style="font-size: 0.88rem; font-weight: 600; color: var(--text-primary); margin-bottom: 2px;"
                >
                  {{ i18n.t('settings.preferences.cleanupLabel') }}
                </div>

                <div
                  style="font-size: 0.78rem; color: var(--text-secondary); max-width: 520px; line-height: 1.4;"
                >
                  {{ i18n.t('settings.preferences.cleanupDesc') }}
                </div>
              </div>

              <label
                class="toggle-switch"
                style="position: relative; display: inline-block; width: 44px; height: 24px; flex-shrink: 0;"
              >
                <input
                  type="checkbox"
                  [(ngModel)]="config.CLEANUP_ON_COMPLETE"
                  style="opacity: 0; width: 0; height: 0;"
                />
                <span
                  [style.background]="
                    config.CLEANUP_ON_COMPLETE ? 'var(--accent-1)' : 'var(--border)'
                  "
                  style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; border-radius: 24px; transition: 0.3s; display: block;"
                >
                  <span
                    [style.transform]="
                      config.CLEANUP_ON_COMPLETE ? 'translateX(20px)' : 'translateX(2px)'
                    "
                    style="position: absolute; content: ''; height: 20px; width: 20px; left: 0; bottom: 2px; background-color: white; border-radius: 50%; transition: 0.3s; display: block; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"
                  ></span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- Licencia Comercial Gumroad -->
      <div
        class="card"
        style="margin-bottom: 24px; border: 1px solid rgba(236, 72, 153, 0.35); background: linear-gradient(135deg, rgba(236, 72, 153, 0.06), rgba(168, 85, 247, 0.06));"
      >
        <div
          style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(236, 72, 153, 0.2); padding-bottom: 14px; margin-bottom: 16px;"
        >
          <h3
            style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0; color: #ec4899;"
          >
            <lucide-icon [img]="KeyIcon" size="20"></lucide-icon>
            {{ i18n.t('settings.gumroad.cardTitle') }}
          </h3>

          <span
            [style.background]="
              licenseStatus().isActivated ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)'
            "
            [style.color]="licenseStatus().isActivated ? '#22c55e' : '#f59e0b'"
            [style.border-color]="
              licenseStatus().isActivated ? 'rgba(34, 197, 94, 0.3)' : 'rgba(245, 158, 11, 0.3)'
            "
            style="padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700; border: 1px solid;"
          >
            {{
              licenseStatus().isActivated
                ? '✓ ' + i18n.t('settings.gumroad.activated')
                : i18n.t('settings.gumroad.evalMode')
            }}
          </span>
        </div>

        @if (licenseStatus().isActivated) {
          <div
            style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;"
          >
            <div>
              <div style="font-size: 0.92rem; font-weight: 600; color: var(--text-primary);">
                {{ i18n.t('settings.gumroad.linkedTo') }}
                <strong>{{ licenseStatus().email }}</strong>
              </div>

              <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 2px;">
                {{ i18n.t('settings.gumroad.product') }} {{ licenseStatus().productName }}
                <span style="margin: 0 4px;">·</span> {{ i18n.t('settings.gumroad.serial') }}
                {{ licenseStatus().licenseKey }}
              </div>
            </div>

            <button
              class="btn-secondary"
              (click)="deactivateLicense()"
              style="font-size: 0.78rem; padding: 6px 12px; color: #f87171; border-color: rgba(248, 113, 113, 0.3);"
            >
              {{ i18n.t('settings.gumroad.deactivateBtn') }}
            </button>
          </div>
        } @else {
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 14px;">
            {{ i18n.t('settings.gumroad.helpText') }}
          </p>

          <div style="display: flex; gap: 10px;">
            <input
              type="text"
              class="form-input"
              [(ngModel)]="licenseKeyInput"
              placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
              style="font-family: monospace; flex: 1;"
            />

            <button
              class="btn-primary"
              (click)="verifyLicense()"
              [disabled]="verifyingLicense()"
              style="white-space: nowrap; padding: 8px 18px;"
            >
              {{
                verifyingLicense()
                  ? i18n.t('settings.gumroad.validatingBtn')
                  : i18n.t('settings.gumroad.activateLicenseBtn')
              }}
            </button>
          </div>
        }
      </div>

      <!-- Integración YouTube (Conexión / Desconexión) -->
      <div class="card" style="margin-bottom: 24px;">
        <div
          style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); padding-bottom: 14px; margin-bottom: 16px;"
        >
          <h3
            style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0; color: #ef4444;"
          >
            <lucide-icon [img]="YoutubeIcon" size="20"></lucide-icon>
            {{ i18n.t('settings.youtube.title') }}

            <button
              type="button"
              (click)="openHelp('youtube')"
              data-tooltip="Guía de configuración de YouTube OAuth"
              style="background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.3); color: #f87171; width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.75rem; font-weight: 700; transition: all 0.2s;"
            >
              ?
            </button>
          </h3>

          <span
            [style.background]="
              youtubeConnected() ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)'
            "
            [style.color]="youtubeConnected() ? '#22c55e' : '#ef4444'"
            [style.border-color]="
              youtubeConnected() ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'
            "
            style="padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700; border: 1px solid;"
          >
            {{ youtubeStatusText() }}
          </span>
        </div>

        <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 16px;">
          {{ i18n.t('settings.youtube.desc') }}
        </p>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >YouTube Client ID</label
            >
            <input
              type="text"
              class="form-input"
              [(ngModel)]="config.YOUTUBE_CLIENT_ID"
              placeholder="xxxx.apps.googleusercontent.com"
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >YouTube Client Secret</label
            >

            <input
              type="password"
              autocomplete="new-password"
              name="youtube_client_secret_input"
              data-lpignore="true"
              data-1p-ignore="true"
              class="form-input"
              [(ngModel)]="config.YOUTUBE_CLIENT_SECRET"
              placeholder="GOCSPX-..."
            />
          </div>
        </div>

        <div
          style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
        >
          <span style="font-size: 0.82rem; color: var(--text-muted); font-family: monospace;">
            Redirect URI:
            {{
              config.YOUTUBE_REDIRECT_URI || 'http://localhost:3030/api/publish/youtube/callback'
            }}
          </span>

          <button
            class="btn-secondary"
            (click)="connectYoutube()"
            style="padding: 8px 16px; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;"
          >
            <lucide-icon [img]="YoutubeIcon" size="16"></lucide-icon>
            {{
              youtubeConnected()
                ? i18n.t('settings.youtube.reconnectBtn')
                : i18n.t('settings.youtube.connectBtn')
            }}
          </button>
        </div>
      </div>

      <!-- Flow Bridge — Google Flow Chrome Extension (siempre visible) -->
      <div
        class="card"
        style="margin-bottom: 24px; background: var(--bg-card); border: 1px solid var(--border); padding: 18px 22px;"
      >
        <!-- Header de la card -->
        <div
          style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;"
        >
          <div style="display: flex; align-items: center; gap: 10px;">
            <lucide-icon
              [img]="Plug2Icon"
              size="20"
              style="color: #06b6d4; flex-shrink: 0;"
            ></lucide-icon>

            <div>
              <div style="font-size: 0.97rem; font-weight: 700; color: var(--text-primary);">
                Google Flow Bridge
              </div>

              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 1px;">
                {{ i18n.t('settings.flowBridge.desc') }}
              </div>
            </div>
          </div>

          <!-- Botón de ayuda -->
          <button
            type="button"
            (click)="openHelp('flow')"
            data-tooltip="Guía de instalación de la extensión Google Flow Bridge"
            style="background: #06b6d4; border: 1px solid rgba(255,255,255,0.25); color: #fff; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
          >
            ?
          </button>
        </div>

        <!-- Estado de conexión -->
        <div
          [style.background]="flowBridgeOnline() ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.07)'"
          [style.border]="
            flowBridgeOnline() ? '1px solid rgba(34,197,94,0.25)' : '1px solid rgba(239,68,68,0.2)'
          "
          style="border-radius: 10px; padding: 12px 16px; display: flex; align-items: center; gap: 12px; margin-bottom: 12px;"
        >
          <span
            [style.background]="flowBridgeOnline() ? '#22c55e' : '#ef4444'"
            [style.box-shadow]="flowBridgeOnline() ? '0 0 10px rgba(34,197,94,0.7)' : 'none'"
            style="width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; display: inline-block;"
          ></span>

          <div>
            @if (flowBridgeOnline()) {
              <div style="font-size: 0.87rem; font-weight: 600; color: #22c55e;">
                {{ i18n.t('settings.flowBridge.connected') }}
              </div>

              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">
                {{ flowBridgeQueue }} {{ i18n.t('settings.flowBridge.tasksQueue') }}
                <span style="margin: 0 6px; opacity: 0.4;">&#183;</span>

                <span [innerHTML]="i18n.t('settings.flowBridge.selectProviderHint')"></span>
              </div>
            } @else {
              <div style="font-size: 0.87rem; font-weight: 600; color: #ef4444;">
                {{ i18n.t('settings.flowBridge.notDetected') }}
              </div>

              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">
                {{ i18n.t('settings.flowBridge.installHint') }}
                <a
                  href="https://labs.google/fx/tools/flow"
                  target="_blank"
                  style="color: #06b6d4; text-decoration: underline;"
                  >Google Flow</a
                >
                {{ i18n.t('settings.flowBridge.inTabHint') }}
              </div>
            }
          </div>

          <!-- Botón de reconectar -->
          <button
            (click)="checkFlowBridge()"
            class="btn-secondary"
            style="margin-left: auto; font-size: 0.75rem; padding: 4px 10px; border-radius: 6px; flex-shrink: 0;"
          >
            <lucide-icon [img]="RefreshCwIcon" size="13" style="flex-shrink:0;"></lucide-icon>

            {{ i18n.t('settings.flowBridge.verifyBtn') }}
          </button>
        </div>

        <!-- Ruta de la extensión -->
        <div
          style="font-size: 0.76rem; color: var(--text-muted); background: rgba(255,255,255,0.04); border-radius: 6px; padding: 8px 12px; font-family: monospace; border: 1px solid var(--border); display: flex; align-items: center; gap: 6px;"
        >
          <lucide-icon [img]="FolderOpenIcon" size="13" style="flex-shrink:0;"></lucide-icon>

          <span style="opacity:0.5;">{{ i18n.t('settings.flowBridge.extensionFolder') }}</span>

          &nbsp;tools/chrome-extension/
        </div>
      </div>

      <!-- Proveedores por Defecto -->
      <div class="card" style="margin-bottom: 24px;">
        <h3
          style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: var(--accent-1); border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="CpuIcon" size="20"></lucide-icon>

          {{ i18n.t('settings.providers.sectionTitle') }}
        </h3>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px;"
        >
          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              {{ i18n.t('settings.providers.llmLabel') }}

              <button
                type="button"
                (click)="openHelp('llm')"
                data-tooltip="Guía de selección de proveedor LLM"
                style="background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #a855f7; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <select class="form-select" [(ngModel)]="config.LLM_PROVIDER">
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI (ChatGPT)</option>
              <option value="openrouter">OpenRouter</option>
            </select>

            @if (config.LLM_PROVIDER === Provider.OPENAI) {
              <div style="margin-top: 10px;">
                <label
                  style="display: block; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.llmModelOpenai') }}
                </label>

                <select
                  class="form-select"
                  [(ngModel)]="config.OPENAI_MODEL"
                  style="font-size: 0.85rem;"
                >
                  <option value="gpt-4o-mini">GPT-4o Mini (Recomendado / Rápido)</option>
                  <option value="gpt-4o">GPT-4o (Máxima Inteligencia)</option>
                  <option value="o3-mini">o3-Mini (Razonamiento Lógico)</option>
                  <option value="gpt-4-turbo">GPT-4 Turbo</option>
                </select>
              </div>
            }

            @if (config.LLM_PROVIDER === Provider.GEMINI) {
              <div style="margin-top: 10px;">
                <label
                  style="display: block; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.llmModelGemini') }}
                </label>

                <select
                  class="form-select"
                  [(ngModel)]="config.GEMINI_TEXT_MODEL"
                  style="font-size: 0.85rem;"
                >
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recomendado / Rápido)</option>
                  <option value="gemini-2.5-pro">Gemini 2.5 Pro (Razonamiento Complejo)</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                </select>
              </div>
            }

            @if (config.LLM_PROVIDER === Provider.OPENROUTER) {
              <div style="margin-top: 10px;">
                <label
                  style="display: flex; align-items: center; gap: 6px; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.llmModelOpenrouter') }}
                </label>

                <select
                  class="form-select"
                  [ngModel]="
                    isPresetModel(config.OPEN_ROUTER_MODEL) ? config.OPEN_ROUTER_MODEL : 'custom'
                  "
                  (ngModelChange)="onOpenRouterModelSelect($event)"
                  style="font-size: 0.85rem;"
                >
                  <option value="google/gemini-2.5-flash-lite">
                    Google Gemini 2.5 Flash Lite (Recomendado)
                  </option>
                  <option value="deepseek/deepseek-v4-flash">
                    DeepSeek V4 Flash (Económico $0.088/1M)
                  </option>
                  <option value="google/gemini-2.5-pro">Google Gemini 2.5 Pro</option>
                  <option value="deepseek/deepseek-r1">DeepSeek R1 (Razonamiento)</option>
                  <option value="meta-llama/llama-3.3-70b-instruct">
                    Meta Llama 3.3 70B Instruct
                  </option>
                  <option value="openai/gpt-4o-mini">OpenAI GPT-4o Mini</option>
                  <option value="openai/gpt-4o">OpenAI GPT-4o</option>
                  <option value="custom">{{ i18n.t('settings.providers.llmCustomModel') }}</option>
                </select>

                @if (
                  customModelSelected() ||
                  (!isPresetModel(config.OPEN_ROUTER_MODEL) && config.OPEN_ROUTER_MODEL)
                ) {
                  <input
                    type="text"
                    class="form-input"
                    [(ngModel)]="config.OPEN_ROUTER_MODEL"
                    placeholder="Ej: qwen/qwen-2.5-72b-instruct"
                    style="margin-top: 6px; font-size: 0.82rem;"
                  />
                }
              </div>
            }
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              {{ i18n.t('settings.providers.ttsLabel') }}
              <button
                type="button"
                (click)="openHelp('tts')"
                data-tooltip="Guía de selección de proveedor TTS (Voz)"
                style="background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #a855f7; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>
            <select class="form-select" [(ngModel)]="config.TTS_PROVIDER">
              <option value="gemini">Google Gemini TTS (Auto)</option>
              <option value="gemini-2.5-flash-tts">Gemini 2.5 Flash TTS</option>
              <option value="gemini-2.5-pro-tts">Gemini 2.5 Pro TTS</option>
              <option value="gemini-3.1-flash-tts-preview">Gemini 3.1 Flash TTS Preview</option>
              <option value="elevenlabs">ElevenLabs</option>
              <option value="openai">OpenAI Speech</option>
            </select>

            @if (config.TTS_PROVIDER === Provider.OPENAI) {
              <div style="margin-top: 10px;">
                <label
                  style="display: block; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.ttsVoiceOpenai') }}
                </label>
                <select
                  class="form-select"
                  [(ngModel)]="config.OPENAI_TTS_VOICE"
                  style="font-size: 0.85rem;"
                >
                  <option value="alloy">Alloy (Neutra / Equilibrada)</option>
                  <option value="echo">Echo (Masculina Cálida)</option>
                  <option value="fable">Fable (Narrativa Versátil)</option>
                  <option value="onyx">Onyx (Masculina Profunda)</option>
                  <option value="nova">Nova (Femenina Enérgica)</option>
                  <option value="shimmer">Shimmer (Femenina Expresiva)</option>
                </select>
              </div>
            }

            @if (config.TTS_PROVIDER === Provider.ELEVENLABS) {
              <div style="margin-top: 10px;">
                <label
                  style="display: block; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.ttsVoiceElevenlabs') }}
                </label>
                <select
                  class="form-select"
                  [(ngModel)]="config.ELEVENLABS_VOICE_ID"
                  style="font-size: 0.85rem;"
                >
                  <option value="21m00Tcm4TlvDq8ikWAM">Rachel (Femenina Profesional)</option>
                  <option value="AZnzlk1XvdvUeBnXmlld">Domi (Femenina Enérgica)</option>
                  <option value="EXAVITQu4vr4xnSDxMaL">Bella (Femenina Suave)</option>
                  <option value="ErXwobaYiN019PkySvjV">Antoni (Masculino Joven)</option>
                  <option value="MF3mGyEYCl7XYWbV9V6O">Elli (Femenina Narrativa)</option>
                  <option value="TxGEqnScnAW6rJJIhmI5">Josh (Masculino Profundo)</option>
                  <option value="VR6AewLTigWG4xVJgXi7">Arnold (Masculino Resonante)</option>
                  <option value="pNInz6obpgDQGcFmaJgB">Adam (Masculino Estándar)</option>
                  <option value="yoZ06a61x3lmErQVoT5t">Sam (Masculino Dinámico)</option>
                </select>
              </div>
            }
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              {{ i18n.t('settings.providers.brollLabel') }}
              <button
                type="button"
                (click)="
                  openHelp(
                    config.IMAGE_PROVIDER === 'hybrid' || !config.IMAGE_PROVIDER
                      ? 'hybrid'
                      : config.IMAGE_PROVIDER
                  )
                "
                data-tooltip="Ver guía del Modo Híbrido y Proveedores B-Roll"
                style="background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #a855f7; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <select class="form-select" [(ngModel)]="config.IMAGE_PROVIDER">
              <option value="hybrid">Modo Híbrido (IA + Stock)</option>
              <option value="pexels">Pexels Stock</option>
              <option value="pixabay">Pixabay Stock</option>
              <option value="unsplash">Unsplash Stock (Fotos HD)</option>
              <option value="nasa">NASA Library (Ciencia/Espacio)</option>
              <option value="coverr">Coverr (Video HD)</option>
              <option value="gemini">Gemini Image (Generativo)</option>
              <option value="google-flow">Google Flow Bridge (Chrome Ext)</option>
            </select>

            @if (
              config.IMAGE_PROVIDER === Provider.GEMINI || config.IMAGE_PROVIDER === Provider.HYBRID
            ) {
              <div style="margin-top: 10px;">
                <label
                  style="display: flex; align-items: center; gap: 6px; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  {{ i18n.t('settings.providers.imgModelGenai') }}
                </label>

                <select class="form-select" [(ngModel)]="config.GEMINI_IMAGE_MODEL">
                  <option value="gemini-3.1-flash-image">
                    Gemini 3.1 Flash Image (Recomendado)
                  </option>
                  <option value="imagen-3.0-generate-002">
                    Imagen 3.0 Generate (Alta Calidad HD)
                  </option>
                  <option value="imagen-3.0-fast-generate-001">
                    Imagen 3.0 Fast (Baja Latencia)
                  </option>
                </select>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Marketplace de Proveedores IA -->
      <div style="margin-bottom: 24px;">
        <h3
          style="font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: #38bdf8; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="KeyIcon" size="20"></lucide-icon>
          {{ i18n.t('settings.marketplace.title') }}
        </h3>

        <app-provider-marketplace
          [config]="config"
          [keyStatusMap]="keyStatusMap()"
          (onTestKey)="testKey($event.provider, $event.key)"
          (onOpenHelp)="openHelp($event)"
        ></app-provider-marketplace>
      </div>

      <!-- Modal Reutilizable de Ayuda Paso a Paso para Proveedores/Keys -->
      <app-config-help-modal
        [guideKey]="activeHelpKey()"
        [isOpen]="!!activeHelpKey()"
        (closeEvent)="activeHelpKey.set(null)"
        (actionEvent)="onHelpAction($event)"
      ></app-config-help-modal>
    </div>
  `,
})
export class SettingsViewComponent implements OnInit, OnDestroy {
  @Output() openOnboarding = new EventEmitter<void>();

  SettingsIcon = Settings;
  SaveIcon = Save;
  SparklesIcon = Sparkles;
  YoutubeIcon = Youtube;
  CpuIcon = Cpu;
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

  config: any = {};
  saving = signal(false);
  youtubeConnected = signal(false);
  youtubeStatusText = signal('Comprobando...');

  serverOnline = signal(false);
  activeLlmProvider = signal('GEMINI');
  activeTtsProvider = signal('GEMINI');

  flowBridgeOnline = signal(false);
  flowBridgeQueue = 0;
  activeHelpKey = signal<string | null>(null);

  presetOpenRouterModels = [
    'google/gemini-2.5-flash-lite',
    'deepseek/deepseek-v4-flash',
    'google/gemini-2.5-pro',
    'deepseek/deepseek-r1',
    'meta-llama/llama-3.3-70b-instruct',
    'openai/gpt-4o-mini',
    'openai/gpt-4o',
  ];
  customModelSelected = signal(false);

  isPresetModel(model?: string): boolean {
    if (!model) return true;
    return this.presetOpenRouterModels.includes(model);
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
          this.toast.success(`Carpeta de salida: ${folder}`);
        }
      });
    } else {
      const folder = prompt(
        'Ingresa la ruta de la carpeta de almacenamiento de salida (Output Dir):',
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
    this.loadSettings();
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
      this.toast.error('Por favor ingresa la clave de licencia enviada por Gumroad.');

      return;
    }

    this.verifyingLicense.set(true);

    this.http.post<any>('/api/license/verify', { license_key: this.licenseKeyInput }).subscribe({
      next: (res) => {
        this.verifyingLicense.set(false);

        if (res.success) {
          this.toast.success(res.message);
          this.licenseStatus.set(res.status);
          this.licenseKeyInput = '';
        } else {
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.verifyingLicense.set(false);
        this.toast.error(err.error?.message || 'Error de conexión al validar la licencia');
      },
    });
  }

  deactivateLicense() {
    this.http.post<any>('/api/license/deactivate', {}).subscribe({
      next: () => {
        this.toast.info('Licencia desactivada correctamente.');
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
        this.toast.error(err.error?.message || `Error al validar key de ${provider}`);
      },
    });
  }

  ngOnDestroy() {
    if (this.flowBridgeInterval) {
      clearInterval(this.flowBridgeInterval);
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
        this.config = res;
        const savedLocalTheme = localStorage.getItem('shortia_theme') as AppTheme;

        if (savedLocalTheme) {
          this.config.APP_THEME = this.theme.themeMode();
        } else if (res.APP_THEME) {
          this.theme.setTheme(res.APP_THEME);
        } else {
          this.config.APP_THEME = this.theme.themeMode();
        }

        const savedLocalLang = localStorage.getItem('shortia_lang') as AppLanguage;

        if (savedLocalLang) {
          this.config.APP_LANGUAGE = this.i18n.currentLanguage();
        } else if (res.APP_LANGUAGE) {
          this.i18n.setLanguage(res.APP_LANGUAGE);
        } else {
          this.config.APP_LANGUAGE = this.i18n.currentLanguage();
        }

        if (res.PROVIDER_STATUSES) {
          this.providerStatus.loadStatuses(res.PROVIDER_STATUSES as any);
        }

        this.keyStatusMap.set(this.providerStatus.statusMap());
      },
      error: (err) => this.toast.error('Error al cargar la configuración'),
    });
  }

  checkYoutube() {
    this.jobService.getYoutubeAuthStatus().subscribe({
      next: (res) => {
        if (res.authenticated) {
          this.youtubeConnected.set(true);
          this.youtubeStatusText.set(`Conectado (${res.channelName || 'Canal OK'})`);
        } else {
          this.youtubeConnected.set(false);
          this.youtubeStatusText.set('Desconectado');
        }
      },
      error: () => {
        this.youtubeConnected.set(false);
        this.youtubeStatusText.set('Desconectado');
      },
    });
  }

  saveSettings() {
    this.saving.set(true);

    // Si no es google-flow, limpiar la bandera para no confundir al usuario
    this.jobService.saveSettings(this.config).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('¡Configuración guardada con éxito!');
        this.loadSettings();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.error || 'Error al guardar la configuración');
      },
    });
  }

  connectYoutube() {
    window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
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
}
