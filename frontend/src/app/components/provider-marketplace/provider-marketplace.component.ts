import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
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
  template: `
    <div class="marketplace-container" style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Barra de Filtros por Categoría -->
      <div
        class="filter-bar"
        style="display: flex; gap: 8px; flex-wrap: wrap; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
      >
        <button
          type="button"
          (click)="activeFilter.set(Category.All)"
          [style.background]="
            activeFilter() === Category.All ? 'var(--accent-1)' : 'var(--bg-btn-secondary)'
          "
          [style.color]="activeFilter() === Category.All ? '#fff' : 'var(--text-secondary)'"
          style="padding: 6px 14px; border-radius: 20px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s;"
        >
          <lucide-icon [img]="GlobeIcon" size="14"></lucide-icon>
          {{ i18n.t('settings.marketplace.filterAll') }}
        </button>

        <button
          type="button"
          (click)="activeFilter.set(Category.LLM)"
          [style.background]="
            activeFilter() === Category.LLM ? 'var(--accent-1)' : 'var(--bg-btn-secondary)'
          "
          [style.color]="activeFilter() === Category.LLM ? '#fff' : 'var(--text-secondary)'"
          style="padding: 6px 14px; border-radius: 20px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s;"
        >
          <lucide-icon [img]="CpuIcon" size="14"></lucide-icon>
          {{ i18n.t('settings.marketplace.filterLlm') }}
        </button>

        <button
          type="button"
          (click)="activeFilter.set(Category.TTS)"
          [style.background]="
            activeFilter() === Category.TTS ? 'var(--accent-1)' : 'var(--bg-btn-secondary)'
          "
          [style.color]="activeFilter() === Category.TTS ? '#fff' : 'var(--text-secondary)'"
          style="padding: 6px 14px; border-radius: 20px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s;"
        >
          <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
          {{ i18n.t('settings.marketplace.filterTts') }}
        </button>

        <button
          type="button"
          (click)="activeFilter.set(Category.VISUALS)"
          [style.background]="
            activeFilter() === Category.VISUALS ? 'var(--accent-1)' : 'var(--bg-btn-secondary)'
          "
          [style.color]="activeFilter() === Category.VISUALS ? '#fff' : 'var(--text-secondary)'"
          style="padding: 6px 14px; border-radius: 20px; border: 1px solid var(--border); font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s;"
        >
          <lucide-icon [img]="FilmIcon" size="14"></lucide-icon>
          {{ i18n.t('settings.marketplace.filterVisuals') }}
        </button>
      </div>

      <!-- Grid de Tarjetas de Proveedores -->
      <div
        class="providers-grid"
        style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px;"
      >
        @for (item of filteredProviders(); track item.id) {
          <div
            class="provider-card"
            [style.border-color]="getCardBorderColor(item.id)"
            style="background: var(--bg-card); border-radius: 14px; border: 1px solid var(--border); padding: 18px; display: flex; flex-direction: column; justify-content: space-between; transition: all 0.25s ease;"
          >
            <div>
              <!-- Header de la Tarjeta (Icono, Título y Badges) -->
              <div
                style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;"
              >
                <div style="display: flex; align-items: center; gap: 12px;">
                  <div
                    [style.background]="item.color + '18'"
                    [style.color]="item.color"
                    style="width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center;"
                  >
                    <lucide-icon [img]="item.badgeIcon" size="22"></lucide-icon>
                  </div>
                  <div>
                    <h4
                      style="font-size: 1.02rem; font-weight: 700; color: var(--text-primary); margin: 0 0 2px 0; display: flex; align-items: center; gap: 6px;"
                    >
                      {{ item.name }}

                      <button
                        type="button"
                        (click)="
                          $event.stopPropagation();
                          onOpenHelp.emit(item.id === Provider.GOOGLE_FLOW ? 'flow' : item.id)
                        "
                        [attr.data-tooltip]="'Guía paso a paso para ' + item.name"
                        style="background: rgba(66, 133, 244, 0.12); border: 1px solid rgba(66, 133, 244, 0.3); color: #4285f4; width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 800; cursor: pointer; transition: transform 0.15s ease;"
                      >
                        ?
                      </button>
                    </h4>

                    <span style="font-size: 0.76rem; color: var(--text-muted);">
                      {{ getCategoryLabel(item.category) }}
                    </span>
                  </div>
                </div>

                <!-- Status Indicator (Badge Conectado / Sin Key / Error / Sin Verificar) -->
                <span
                  [style.color]="getStatusColor(item.id)"
                  [style.border-color]="getStatusColor(item.id) + '40'"
                  [style.background]="getStatusColor(item.id) + '12'"
                  style="font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 12px; border: 1px solid; display: inline-flex; align-items: center; gap: 5px;"
                >
                  <span
                    [style.background]="getStatusColor(item.id)"
                    style="width: 6px; height: 6px; border-radius: 50%; display: inline-block;"
                  ></span>
                  {{ getStatusText(item.id) }}
                </span>
              </div>

              <!-- Descripción -->
              <p
                style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.45; margin: 0 0 16px 0; min-height: 2.9em;"
              >
                {{ item.description }}
              </p>

              <!-- Tags de Proveedor Principal Activo -->
              <div
                style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 16px; min-height: 24px;"
              >
                @if (isPrimaryLlm(item.id)) {
                  <span
                    style="font-size: 0.72rem; font-weight: 700; background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); padding: 3px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;"
                  >
                    <lucide-icon [img]="SparklesIcon" size="12"></lucide-icon>
                    {{ i18n.t('settings.marketplace.activeForLlm') }}
                  </span>
                }
                @if (isPrimaryTts(item.id)) {
                  <span
                    style="font-size: 0.72rem; font-weight: 700; background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); padding: 3px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;"
                  >
                    <lucide-icon [img]="VolumeIcon" size="12"></lucide-icon>
                    {{ i18n.t('settings.marketplace.activeForTts') }}
                  </span>
                }
                @if (isPrimaryVisuals(item.id)) {
                  <span
                    style="font-size: 0.72rem; font-weight: 700; background: rgba(6, 182, 212, 0.15); color: #38bdf8; border: 1px solid rgba(6, 182, 212, 0.3); padding: 3px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;"
                  >
                    <lucide-icon [img]="ImageIcon" size="12"></lucide-icon>
                    {{ i18n.t('settings.marketplace.activeForVisuals') }}
                  </span>
                }
              </div>
            </div>

            <!-- Botones de Acción (Configurar & Testear) -->
            <div style="display: flex; gap: 8px; margin-top: auto;">
              <button
                type="button"
                (click)="openConfigModal(item)"
                style="flex: 1; padding: 8px 12px; background: var(--bg-btn-secondary); color: var(--text-primary); border: 1px solid var(--border); border-radius: 8px; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: background 0.2s;"
              >
                <lucide-icon [img]="SlidersIcon" size="14"></lucide-icon>
                {{ i18n.t('settings.marketplace.configure') }}
              </button>

              @if (item.apiKeyField) {
                <button
                  type="button"
                  (click)="testKey(item.id)"
                  [disabled]="testingMap()[item.id]"
                  [style.background]="item.color"
                  style="padding: 8px 14px; color: #fff; border: none; border-radius: 8px; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: opacity 0.2s;"
                >
                  @if (testingMap()[item.id]) {
                    <lucide-icon [img]="RefreshIcon" size="14" class="spin"></lucide-icon>
                    {{ i18n.t('settings.marketplace.testing') }}
                  } @else {
                    <lucide-icon [img]="ZapIcon" size="14"></lucide-icon>
                    {{ i18n.t('settings.marketplace.testConnection') }}
                  }
                </button>
              }
            </div>
          </div>
        }
      </div>

      <!-- Modal de Configuración Individual por Proveedor -->
      @if (selectedModalProvider(); as item) {
        <div class="modal-overlay" (click)="closeModal()" style="z-index: 99999;">
          <div
            class="modal-card card"
            (click)="$event.stopPropagation()"
            style="width: 100%; max-width: 580px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-modal); border: 1px solid var(--border); border-radius: 16px; padding: 26px; box-shadow: 0 20px 60px rgba(0,0,0,0.7); overflow: hidden;"
          >
            <!-- Header Fijo -->
            <div
              style="flex-shrink: 0; display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 16px;"
            >
              <div style="display: flex; align-items: center; gap: 12px;">
                <div
                  [style.background]="item.color + '18'"
                  [style.color]="item.color"
                  style="width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;"
                >
                  <lucide-icon [img]="item.badgeIcon" size="22"></lucide-icon>
                </div>
                <div>
                  <h3
                    style="font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; color: var(--text-primary); margin: 0; line-height: 1.3;"
                  >
                    Configurar {{ item.name }}
                  </h3>
                  <p style="font-size: 0.83rem; color: var(--text-muted); margin: 2px 0 0 0;">
                    {{ item.description }}
                  </p>
                </div>
              </div>

              <button
                type="button"
                (click)="closeModal()"
                class="btn-secondary"
                style="padding: 6px; border-radius: 50%; flex-shrink: 0;"
              >
                <lucide-icon [img]="XIcon" size="18"></lucide-icon>
              </button>
            </div>

            <!-- Cuerpo Con Scroll Interno -->
            <div
              style="flex: 1; overflow-y: auto; padding-right: 6px; display: flex; flex-direction: column; gap: 16px;"
            >
              <!-- Input para API Key -->
              @if (item.apiKeyField) {
                <div class="form-group">
                  <label
                    style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                  >
                    <lucide-icon [img]="KeyIcon" size="14"></lucide-icon>
                    API Key de {{ item.name }}

                    <button
                      type="button"
                      (click)="onOpenHelp.emit(item.id === Provider.GOOGLE_FLOW ? 'flow' : item.id)"
                      [attr.data-tooltip]="'Paso a paso para obtener ' + item.name + ' API Key'"
                      style="background: rgba(66, 133, 244, 0.12); border: 1px solid rgba(66, 133, 244, 0.3); color: #4285f4; width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 800; cursor: pointer; margin-left: 4px;"
                    >
                      ?
                    </button>
                  </label>
                  <input
                    type="password"
                    autocomplete="new-password"
                    name="api_key_marketplace_input"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    [value]="getApiKeyValue(item.apiKeyField)"
                    (input)="setApiKeyValue(item.apiKeyField, $any($event.target).value)"
                    placeholder="sk-..."
                    class="form-input"
                    style="width: 100%; font-family: monospace;"
                  />
                  <p
                    style="font-size: 0.76rem; color: var(--text-muted); margin-top: 4px; margin-bottom: 0;"
                  >
                    La clave se almacena de forma segura encriptada localmente en SQLite.
                  </p>
                </div>
              }

              <!-- Selección de Modelo Específico del Proveedor -->
              @if (item.id === Provider.OPENAI) {
                <div class="form-group" style="display: flex; flex-direction: column; gap: 14px;">
                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="CpuIcon" size="14"></lucide-icon>
                      Modelo de OpenAI LLM (Redacción)
                    </label>
                    <select
                      [value]="config['OPENAI_MODEL'] || 'gpt-4o-mini'"
                      (change)="
                        config['OPENAI_MODEL'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of openAiModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="VolumeIcon" size="14"></lucide-icon>
                      Voz Sintetizada de OpenAI TTS
                    </label>
                    <select
                      [value]="config['OPENAI_TTS_VOICE'] || 'alloy'"
                      (change)="
                        config['OPENAI_TTS_VOICE'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of openAiTtsVoiceOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="ImageIcon" size="14"></lucide-icon>
                      Modelo de Imagen Generativa (DALL-E)
                    </label>
                    <select
                      [value]="config['OPENAI_IMAGE_MODEL'] || 'dall-e-3'"
                      (change)="
                        config['OPENAI_IMAGE_MODEL'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of openAiImageModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                </div>
              }

              @if (item.id === Provider.ELEVENLABS) {
                <div class="form-group" style="display: flex; flex-direction: column; gap: 14px;">
                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="CpuIcon" size="14"></lucide-icon>
                      Modelo de Voz ElevenLabs
                    </label>
                    <select
                      [value]="config['ELEVENLABS_MODEL_ID'] || 'eleven_multilingual_v2'"
                      (change)="
                        config['ELEVENLABS_MODEL_ID'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of elevenLabsModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="VolumeIcon" size="14"></lucide-icon>
                      Voz Sintetizada Predeterminada (Voice ID)
                    </label>
                    <select
                      [value]="config['ELEVENLABS_VOICE_ID'] || '21m00Tcm4TlvDq8ikWAM'"
                      (change)="
                        config['ELEVENLABS_VOICE_ID'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of elevenLabsVoiceOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                </div>
              }

              @if (item.id === Provider.GEMINI) {
                <div class="form-group" style="display: flex; flex-direction: column; gap: 14px;">
                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="CpuIcon" size="14"></lucide-icon>
                      Modelo de Google Gemini
                    </label>
                    <select
                      [value]="config['GEMINI_TEXT_MODEL'] || 'gemini-2.5-flash'"
                      (change)="
                        config['GEMINI_TEXT_MODEL'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of geminiModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="VolumeIcon" size="14"></lucide-icon>
                      Voz Sintetizada de Gemini TTS
                    </label>
                    <select
                      [value]="config['GEMINI_TTS_VOICE'] || 'Puck'"
                      (change)="
                        config['GEMINI_TTS_VOICE'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of geminiVoiceOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label
                      style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                    >
                      <lucide-icon [img]="ImageIcon" size="14"></lucide-icon>
                      Modelo de Imagen Generativa (B-Roll IA)
                    </label>

                    <select
                      [value]="config['GEMINI_IMAGE_MODEL'] || 'gemini-3.1-flash-image'"
                      (change)="
                        config['GEMINI_IMAGE_MODEL'] = $any($event.target).value;
                        configChange.emit(config)
                      "
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of geminiImageModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                </div>
              }

              @if (item.id === Provider.OPENROUTER) {
                <div class="form-group">
                  <label
                    style="display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin-bottom: 6px;"
                  >
                    <lucide-icon [img]="CpuIcon" size="14"></lucide-icon>
                    Modelo de OpenRouter
                  </label>
                  <input
                    type="text"
                    [value]="config['OPEN_ROUTER_MODEL'] || 'deepseek/deepseek-r1:free'"
                    (input)="
                      config['OPEN_ROUTER_MODEL'] = $any($event.target).value;
                      configChange.emit(config)
                    "
                    placeholder="deepseek/deepseek-r1:free"
                    class="form-input"
                    style="width: 100%;"
                  />
                  <p style="font-size: 0.76rem; color: var(--text-muted); margin-top: 4px;">
                    Identificador exacto del modelo en OpenRouter (ej.
                    meta-llama/llama-3.3-70b-instruct)
                  </p>
                </div>
              }
            </div>

            <!-- Footer Fijo con botones -->
            <div
              style="flex-shrink: 0; margin-top: 22px; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--border); padding-top: 16px;"
            >
              <button
                type="button"
                (click)="closeModal()"
                class="btn-secondary"
                style="font-size: 0.85rem;"
              >
                Cancelar
              </button>

              <button
                type="button"
                (click)="saveAndCloseModal()"
                class="btn-primary"
                style="font-size: 0.85rem; width: auto; margin: 0; padding: 8px 20px;"
              >
                Guardar & Cerrar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .spin {
        animation: spin 1s linear infinite;
      }
      @keyframes spin {
        100% {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class ProviderMarketplaceComponent {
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
    return getOpenAiTtsVoiceOptions();
  }

  get openAiImageModelOptions(): SelectOption[] {
    return getOpenAiImageModelOptions();
  }

  get elevenLabsModelOptions(): SelectOption[] {
    return getElevenLabsModelOptions(this.i18n);
  }

  get elevenLabsVoiceOptions(): SelectOption[] {
    return getElevenLabsVoiceOptions();
  }

  get geminiModelOptions(): SelectOption[] {
    return getGeminiModelOptions(this.i18n);
  }

  get geminiVoiceOptions(): SelectOption[] {
    return getGeminiVoiceOptions();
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
    };

    const keyField = fieldMap[providerId];
    const rawKey = keyField ? (this.config[keyField] as string) : undefined;

    this.testingMap.update((map) => ({ ...map, [providerId]: true }));
    this.onTestKey.emit({ provider: providerId, key: rawKey });

    setTimeout(() => {
      this.testingMap.update((map) => ({ ...map, [providerId]: false }));
    }, 4000);
  }

  openConfigModal(item: ProviderItem | ProviderItemConfig) {
    this.selectedModalProvider.set(item);
  }

  closeModal() {
    this.selectedModalProvider.set(null);
  }

  saveAndCloseModal() {
    this.closeModal();
    this.onSave.emit();
  }
}
