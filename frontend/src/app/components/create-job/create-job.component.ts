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
  ElevenLabsModels,
  GeminiModels,
  GeminiTtsModels,
  OpenAIModels,
  OpenAITtsModels,
  OpenRouterModels,
  Provider,
} from '@short-ia/shared';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  Lightbulb,
  Loader,
  LucideAngularModule,
  Mic,
  Play,
  Plus,
  Rocket,
  Settings,
  Square,
  Trash2,
  Type,
  Volume2,
  Zap,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ProviderStatusService } from '../../services/provider-status.service';
import { ToastService } from '../../services/toast.service';
import {
  FREESOUND_PRESETS,
  PRESET_OPENROUTER_MODELS,
  SUBTITLE_FONTS,
  TTS_VOICES,
  getBgmModeOptions,
  getElevenLabsModelOptions,
  getGeminiTtsModelOptions,
  getOpenAiTtsModelOptions,
  getSubtitlePositionOptions,
  getSubtitleSizeOptions,
  getTtsStyleOptions,
} from './create-job.config';

const STORAGE_KEY = 'short_ia_create_job_settings';

import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';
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
  ],
  template: `
    <section class="hero">
      <div class="hero-badge" style="display: inline-flex; align-items: center; gap: 6px;">
        <lucide-icon [img]="ZapIcon" size="14"></lucide-icon>
        {{ i18n.t('createJob.aiPowered') }}
      </div>

      <h1 class="hero-title">
        {{ i18n.t('createJob.heroTitleMain') }}<br />
        <span class="gradient-text">{{ i18n.t('createJob.heroTitleAccent') }}</span>
      </h1>

      <p class="hero-subtitle">
        {{ i18n.t('createJob.heroSubtitle') }}
      </p>
    </section>

    <div class="card form-card">
      <form (ngSubmit)="onSubmit()">
        <!-- Selector de Modo de Creación (Tema Único vs Bloques Dinámicos en Lote) -->
        <div
          style="display: flex; gap: 8px; margin-bottom: 16px; background: var(--bg-nested); padding: 4px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
        >
          <button
            type="button"
            (click)="creationMode = 'single'"
            [style.background]="
              creationMode === 'single'
                ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                : 'transparent'
            "
            [style.color]="creationMode === 'single' ? '#ffffff' : 'var(--text-secondary)'"
            [style.box-shadow]="
              creationMode === 'single' ? '0 2px 10px rgba(168,85,247,0.3)' : 'none'
            "
            style="flex: 1; padding: 10px 16px; border: none; border-radius: 6px; font-size: 0.88rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;"
          >
            <lucide-icon [img]="FileTextIcon" size="16"></lucide-icon>
            {{ i18n.t('createJob.modeSingle') }}
          </button>

          <button
            type="button"
            (click)="creationMode = 'batch'"
            [style.background]="
              creationMode === 'batch'
                ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                : 'transparent'
            "
            [style.color]="creationMode === 'batch' ? '#ffffff' : 'var(--text-secondary)'"
            [style.box-shadow]="
              creationMode === 'batch' ? '0 2px 10px rgba(168,85,247,0.3)' : 'none'
            "
            style="flex: 1; padding: 10px 16px; border: none; border-radius: 6px; font-size: 0.88rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;"
          >
            <lucide-icon [img]="LayersIcon" size="16"></lucide-icon>
            {{ i18n.t('createJob.modeBatch') }}
          </button>
        </div>

        @if (creationMode === 'single') {
          <!-- Tema del Video Único -->
          <div class="form-group" style="margin-bottom: 20px">
            <label
              class="form-label"
              for="topic-input"
              style="font-weight: 600; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon
                [img]="LayersIcon"
                size="15"
                style="color: var(--accent-1);"
              ></lucide-icon>
              {{ i18n.t('createJob.topicLabel') }}
            </label>

            <textarea
              id="topic-input"
              class="form-textarea"
              rows="3"
              [placeholder]="i18n.t('createJob.topicPlaceholder')"
              [(ngModel)]="topic"
              name="topic"
              [required]="creationMode === 'single'"
              style="width: 100%; min-height: 80px; padding: 12px; font-size: 0.95rem;"
            ></textarea>
          </div>
        } @else {
          <!-- Bloques Dinámicos de Temas en Lote -->
          <div class="form-group" style="margin-bottom: 20px">
            <div
              style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;"
            >
              <label
                class="form-label"
                style="font-weight: 600; display: flex; align-items: center; gap: 6px; margin: 0;"
              >
                <lucide-icon
                  [img]="LayersIcon"
                  size="15"
                  style="color: var(--accent-1);"
                ></lucide-icon>
                Bloques de Temas para Lote
              </label>

              <span
                style="font-size: 0.78rem; color: #a855f7; font-weight: 700; background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.25); padding: 2px 8px; border-radius: 12px;"
              >
                {{ getActiveBatchBlocksCount() }} / {{ batchTopicBlocks.length }} temas listos
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px;">
              @for (block of batchTopicBlocks; track $index) {
                <div
                  style="background: var(--bg-nested); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 14px; display: flex; gap: 10px; align-items: center; box-shadow: var(--shadow);"
                >
                  <span
                    style="background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.35); color: #c084fc; font-size: 0.75rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; white-space: nowrap;"
                  >
                    Tema #{{ $index + 1 }}
                  </span>

                  <input
                    class="form-input"
                    type="text"
                    [placeholder]="'Escribe la idea o tema #' + ($index + 1) + '...'"
                    [(ngModel)]="batchTopicBlocks[$index]"
                    [name]="'batchBlock_' + $index"
                    style="flex: 1; font-size: 0.9rem; padding: 8px 12px; background: var(--bg-input); border: 1px solid var(--border); color: var(--text-primary);"
                  />

                  @if (batchTopicBlocks.length > 1) {
                    <button
                      type="button"
                      (click)="removeTopicBlock($index)"
                      style="background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; border-radius: 6px; padding: 6px 10px; cursor: pointer; display: flex; align-items: center; gap: 4px; font-size: 0.78rem; font-weight: 600; transition: all 0.2s;"
                      data-tooltip="Quitar este tema"
                    >
                      <lucide-icon [img]="Trash2Icon" size="14"></lucide-icon>
                      Quitar
                    </button>
                  }
                </div>
              }
            </div>

            @if (batchTopicBlocks.length < 5) {
              <button
                type="button"
                (click)="addTopicBlock()"
                style="width: 100%; background: rgba(168, 85, 247, 0.08); border: 1px dashed rgba(168, 85, 247, 0.4); color: #c084fc; padding: 10px; border-radius: var(--radius-sm); font-size: 0.85rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;"
              >
                <lucide-icon [img]="PlusIcon" size="16"></lucide-icon>
                + Agregar Nuevo Bloque de Tema al Lote
              </button>
            }
          </div>
        }

        <!-- Checkbox Search Grounding -->
        <div class="form-group" style="margin-bottom: 20px">
          <label
            class="form-checkbox-label"
            style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer;"
          >
            <input
              type="checkbox"
              [(ngModel)]="webSearch"
              (ngModelChange)="saveSettings()"
              name="webSearch"
              style="width: 18px; height: 18px; margin-top: 2px; accent-color: #a855f7;"
            />

            <span style="font-size: 0.9rem; color: var(--text-primary); font-weight: 500;">
              {{ i18n.t('createJob.webSearchLabel') }}
              <small
                style="color: var(--text-muted); display: block; margin-top: 2px; font-weight: 400;"
                >{{ i18n.t('createJob.webSearchDesc') }}</small
              >
            </span>
          </label>
        </div>

        <!-- Toggle Opciones Avanzadas -->
        <div
          class="advanced-toggle"
          (click)="toggleAdvanced()"
          style="cursor: pointer; color: var(--accent-1); margin-bottom: 15px; display: flex; align-items: center; gap: 6px; font-size: 1.05rem; font-weight: 600;"
        >
          <lucide-icon
            [img]="showAdvanced() ? ChevronUpIcon : ChevronDownIcon"
            size="16"
          ></lucide-icon>
          {{ showAdvanced() ? i18n.t('createJob.hideAdvanced') : i18n.t('createJob.showAdvanced') }}
        </div>

        @if (showAdvanced()) {
          <div
            class="advanced-panel"
            style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 20px; background: var(--bg-nested); padding: 18px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
          >
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Modelo de Texto -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.llmModelLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="llmProvider"
                  (ngModelChange)="saveSettings()"
                  name="llmProvider"
                >
                  <option value="">{{ i18n.t('createJob.autoConfig') }}</option>

                  <option [value]="Provider.GEMINI">
                    Gemini {{ providerStatus.getOptionBadge(Provider.GEMINI, serverConfig()) }}
                  </option>

                  <option [value]="Provider.OPENAI">
                    OpenAI {{ providerStatus.getOptionBadge(Provider.OPENAI, serverConfig()) }}
                  </option>

                  <option [value]="Provider.OPENROUTER">
                    OpenRouter
                    {{ providerStatus.getOptionBadge(Provider.OPENROUTER, serverConfig()) }}
                  </option>
                </select>

                <!-- Sub-selector Modelo Gemini -->
                @if (llmProvider === Provider.GEMINI) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.geminiModelLabel') }}
                    </label>
                    <select
                      class="form-select"
                      [(ngModel)]="geminiModel"
                      (ngModelChange)="saveSettings()"
                      name="geminiModel"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      <option [value]="GeminiModels.FLASH_2_5">
                        ⚡ Gemini 2.5 Flash ({{ i18n.t('createJob.geminiFlashDesc') }})
                      </option>

                      <option [value]="GeminiModels.FLASH_LITE_2_5">
                        🚀 Gemini 2.5 Flash Lite ({{ i18n.t('createJob.geminiFlashLiteDesc') }})
                      </option>

                      <option [value]="GeminiModels.PRO_2_5">
                        🧠 Gemini 2.5 Pro ({{ i18n.t('createJob.geminiProDesc') }})
                      </option>
                    </select>
                  </div>
                }

                <!-- Sub-selector Modelo OpenAI -->
                @if (llmProvider === Provider.OPENAI) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.openaiModelLabel') }}
                    </label>

                    <select
                      class="form-select"
                      [(ngModel)]="openaiModel"
                      (ngModelChange)="saveSettings()"
                      name="openaiModel"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      <option [value]="OpenAIModels.GPT_4O_MINI">
                        ⚡ GPT-4o Mini (Económico y alta calidad - Recomendado)
                      </option>
                      <option [value]="OpenAIModels.GPT_4O">
                        🌟 GPT-4o (Modelo insignia completo)
                      </option>
                      <option [value]="OpenAIModels.O3_MINI">
                        🧠 o3-mini (Razonamiento rápido)
                      </option>
                    </select>
                  </div>
                }

                @if (llmProvider === Provider.OPENROUTER) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.openrouterModelLabel') }}
                    </label>

                    <select
                      class="form-select"
                      [ngModel]="
                        isPresetOpenRouterModel(openrouterModel)
                          ? openrouterModel
                          : OpenRouterModels.CUSTOM
                      "
                      (ngModelChange)="onOpenRouterModelSelect($event)"
                      name="openrouterModelSelect"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      <option value="">{{ i18n.t('createJob.openrouterDefault') }}</option>
                      <option [value]="OpenRouterModels.GEMINI_FLASH_LITE">
                        ⚡ Gemini 2.5 Flash Lite (Ultra económico)
                      </option>
                      <option [value]="OpenRouterModels.DEEPSEEK_V3">
                        🌊 DeepSeek V3 (Excelente costo-beneficio)
                      </option>
                      <option [value]="OpenRouterModels.DEEPSEEK_R1">
                        🧠 DeepSeek R1 (Razonamiento profundo)
                      </option>
                      <option [value]="OpenRouterModels.LLAMA_3_3_70B">
                        🦙 Llama 3.3 70B (Código abierto)
                      </option>
                      <option [value]="OpenRouterModels.GPT_4O_MINI">🤖 GPT-4o Mini</option>
                      <option [value]="OpenRouterModels.GPT_4O">🌟 GPT-4o</option>
                      <option [value]="OpenRouterModels.CUSTOM">
                        {{ i18n.t('createJob.openrouterCustomOption') }}
                      </option>
                    </select>

                    @if (
                      openrouterModel === 'custom' ||
                      (!isPresetOpenRouterModel(openrouterModel) && openrouterModel !== '')
                    ) {
                      <input
                        type="text"
                        class="form-input"
                        [(ngModel)]="openrouterModel"
                        (ngModelChange)="saveSettings()"
                        name="openrouterModelCustom"
                        placeholder="Ej: qwen/qwen-2.5-72b-instruct"
                        style="margin-top: 6px; font-size: 0.8rem; padding: 6px 10px;"
                      />
                    }
                  </div>
                }
              </div>

              <!-- Tono -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.toneLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="tone"
                  (ngModelChange)="saveSettings()"
                  name="tone"
                >
                  <option value="entretenido">{{ i18n.t('createJob.toneEntertainment') }}</option>
                  <option value="educativo y dinámico">
                    {{ i18n.t('createJob.toneEducational') }}
                  </option>
                  <option value="motivacional">{{ i18n.t('createJob.toneMotivational') }}</option>
                  <option value="dramático">{{ i18n.t('createJob.toneDramatic') }}</option>
                  <option value="humorístico">{{ i18n.t('createJob.toneHumorous') }}</option>
                  <option value="misterioso">{{ i18n.t('createJob.toneMystery') }}</option>
                  <option value="informativo">{{ i18n.t('createJob.toneInformative') }}</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Idioma -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.languageLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="language"
                  (ngModelChange)="saveSettings()"
                  name="language"
                >
                  <option value="español">{{ i18n.t('createJob.langEs') }}</option>
                  <option value="ingles">{{ i18n.t('createJob.langEn') }}</option>
                  <option value="portugués">{{ i18n.t('createJob.langPt') }}</option>
                  <option value="francés">{{ i18n.t('createJob.langFr') }}</option>
                  <option value="italiano">{{ i18n.t('createJob.langIt') }}</option>
                  <option value="alemán">{{ i18n.t('createJob.langDe') }}</option>
                </select>
              </div>

              <!-- Voz TTS Provider -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.ttsLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="ttsProvider"
                  (ngModelChange)="saveSettings()"
                  name="ttsProvider"
                >
                  <option value="">{{ i18n.t('createJob.autoConfigEnv') }}</option>
                  <option [value]="Provider.GEMINI">
                    Gemini TTS {{ providerStatus.getOptionBadge(Provider.GEMINI, serverConfig()) }}
                  </option>
                  <option [value]="Provider.ELEVENLABS">
                    ElevenLabs
                    {{ providerStatus.getOptionBadge(Provider.ELEVENLABS, serverConfig()) }}
                  </option>
                  <option [value]="Provider.OPENAI">
                    OpenAI TTS {{ providerStatus.getOptionBadge(Provider.OPENAI, serverConfig()) }}
                  </option>
                </select>

                <!-- Sub-selector Motor Gemini TTS -->
                @if (ttsProvider === Provider.GEMINI) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.geminiTtsEngineLabel') }}
                    </label>
                    <select
                      class="form-select"
                      [(ngModel)]="geminiTtsModel"
                      (ngModelChange)="saveSettings()"
                      name="geminiTtsModel"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      @for (opt of geminiTtsModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                }

                <!-- Sub-selector ElevenLabs -->
                @if (ttsProvider === Provider.ELEVENLABS) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.elevenlabsModelLabel') }}
                    </label>
                    <select
                      class="form-select"
                      [(ngModel)]="elevenlabsModel"
                      (ngModelChange)="saveSettings()"
                      name="elevenlabsModel"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      @for (opt of elevenlabsModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                }

                <!-- Sub-selector OpenAI TTS -->
                @if (ttsProvider === Provider.OPENAI) {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      {{ i18n.t('createJob.openaiTtsModelLabel') }}
                    </label>
                    <select
                      class="form-select"
                      [(ngModel)]="openaiTtsModel"
                      (ngModelChange)="saveSettings()"
                      name="openaiTtsModel"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      @for (opt of openaiTtsModelOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                }
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- B-Roll -->
              <div class="form-group">
                <div
                  style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;"
                >
                  <label class="form-label" style="margin-bottom: 0;">{{
                    i18n.t('createJob.brollLabel')
                  }}</label>

                  <button
                    type="button"
                    (click)="
                      openConfigHelp(
                        imageProvider === 'hybrid' || !imageProvider ? 'hybrid' : imageProvider
                      )
                    "
                    [attr.data-tooltip]="i18n.t('createJob.brollHelpTooltip')"
                    style="background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #a855f7; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
                  >
                    ?
                  </button>
                </div>

                <select
                  class="form-select"
                  [(ngModel)]="imageProvider"
                  (ngModelChange)="saveSettings()"
                  name="imageProvider"
                >
                  <option value="">{{ i18n.t('createJob.autoConfigEnv') }}</option>

                  <option [value]="Provider.HYBRID">
                    {{ i18n.t('createJob.brollHybridOption') }}
                    {{ providerStatus.getOptionBadge(Provider.HYBRID, serverConfig()) }}
                  </option>

                  <option [value]="Provider.GOOGLE_FLOW_ALT">
                    Google Flow Bridge
                    {{ providerStatus.getOptionBadge(Provider.GOOGLE_FLOW_ALT, serverConfig()) }}
                  </option>

                  <option [value]="Provider.GEMINI">
                    {{ i18n.t('createJob.brollGeminiOption') }}
                    {{ providerStatus.getOptionBadge(Provider.GEMINI, serverConfig()) }}
                  </option>

                  <option [value]="Provider.PEXELS">
                    Pexels Stock
                    {{ providerStatus.getOptionBadge(Provider.PEXELS, serverConfig()) }}
                  </option>

                  <option [value]="Provider.PIXABAY">
                    Pixabay Stock
                    {{ providerStatus.getOptionBadge(Provider.PIXABAY, serverConfig()) }}
                  </option>

                  <option [value]="Provider.UNSPLASH">
                    {{ i18n.t('createJob.brollUnsplashOption') }}
                    {{ providerStatus.getOptionBadge(Provider.UNSPLASH, serverConfig()) }}
                  </option>

                  <option [value]="Provider.NASA">{{ i18n.t('createJob.brollNasaOption') }}</option>
                  <option [value]="Provider.COVERR">
                    {{ i18n.t('createJob.brollCoverrOption') }}
                  </option>
                  <option [value]="Provider.LOCAL">
                    {{ i18n.t('createJob.brollLocalOption') }}
                  </option>
                </select>
              </div>

              <!-- Formato -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.formatLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="aspectRatio"
                  (ngModelChange)="saveSettings()"
                  name="aspectRatio"
                >
                  <option value="9:16">{{ i18n.t('createJob.formatVertical') }}</option>
                  <option value="16:9">{{ i18n.t('createJob.formatHorizontal') }}</option>
                  <option value="1:1">{{ i18n.t('createJob.formatSquare') }}</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Duración objetivo -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.targetDurationLabel') }}</label>
                <input
                  class="form-input"
                  type="number"
                  min="15"
                  max="180"
                  [(ngModel)]="targetDuration"
                  (ngModelChange)="saveSettings()"
                  name="targetDuration"
                />
              </div>

              <!-- Escenas -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.numScenesLabel') }}</label>
                <input
                  class="form-input"
                  type="number"
                  min="1"
                  max="20"
                  [(ngModel)]="numScenes"
                  (ngModelChange)="saveSettings()"
                  name="numScenes"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Duración clip -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.clipDurationLabel') }}</label>
                <input
                  class="form-input"
                  type="number"
                  min="2"
                  max="30"
                  [(ngModel)]="clipDuration"
                  (ngModelChange)="saveSettings()"
                  name="clipDuration"
                />
              </div>

              <!-- Variaciones -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.variationsLabel') }}</label>
                <input
                  class="form-input"
                  type="number"
                  min="1"
                  max="5"
                  [(ngModel)]="batchVariations"
                  name="batchVariations"
                />
                <small
                  style="color: var(--text-muted); display: block; margin-top: 4px; font-size: 0.75rem;"
                >
                  {{ i18n.t('createJob.variationsHelp') }}
                </small>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Música -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.musicLabel') }}</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmMode"
                  (ngModelChange)="saveSettings()"
                  name="bgmMode"
                >
                  @for (mode of bgmModes; track mode.key) {
                    <option [value]="mode.key">{{ mode.label }}</option>
                  }
                </select>
              </div>

              <!-- Pista -->
              <div class="form-group">
                <label class="form-label">{{ i18n.t('createJob.trackLabel') }}</label>
                <div style="display: flex; gap: 6px; align-items: center;">
                  <select
                    class="form-select"
                    [(ngModel)]="bgmTrack"
                    (ngModelChange)="saveSettings()"
                    name="bgmTrack"
                    [disabled]="bgmMode === 'none' || bgmMode === 'tone' || bgmMode === 'random'"
                    style="flex: 1;"
                  >
                    <option value="">{{ i18n.t('createJob.trackAuto') }}</option>

                    @if (bgmMode === 'specific') {
                      @for (track of bgmTracks; track track) {
                        <option [value]="track">{{ track }}</option>
                      }
                    }
                    @if (bgmMode === 'freesound') {
                      @for (preset of freesoundPresets; track preset) {
                        <option [value]="preset">{{ preset }}</option>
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
                        ? i18n.t('createJob.bgmPauseTooltip')
                        : i18n.t('createJob.bgmPlayTooltip')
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
              </div>
            </div>

            <!-- Audio hidden element for BGM preview -->
            <audio #bgmAudioPlayer style="display: none;"></audio>

            <div class="form-group">
              <label class="form-label">{{ i18n.t('createJob.bgmVolumeLabel') }}</label>
              <input
                class="form-input"
                type="number"
                min="0"
                max="1"
                step="0.05"
                [(ngModel)]="bgmVolume"
                (ngModelChange)="saveSettings()"
                name="bgmVolume"
              />
            </div>

            <!-- SECCIÓN: CONFIGURACIÓN DE VOZ GEMINI TTS -->
            <div
              class="voice-section"
              style="background: rgba(168,85,247,0.04); border: 1px solid rgba(168,85,247,0.18); border-radius: var(--radius-sm); padding: 16px; margin-top: 8px; display: flex; flex-direction: column; gap: 14px;"
            >
              <div
                style="font-size: 0.82rem; font-weight: 700; color: #a855f7; display: flex; align-items: center; gap: 6px; text-transform: uppercase; letter-spacing: 0.05em;"
              >
                <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                {{ i18n.t('createJob.geminiTtsSectionTitle') }}
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.voiceLabel')
                  }}</label>
                  <div style="display: flex; gap: 6px; align-items: center;">
                    <select
                      class="form-select"
                      [(ngModel)]="geminiVoice"
                      (ngModelChange)="saveSettings()"
                      name="geminiVoice"
                      style="flex: 1;"
                    >
                      <option value="">{{ i18n.t('createJob.autoConfigEnv') }}</option>

                      @for (voice of ttsVoices; track voice.value) {
                        <option [value]="voice.value">{{ voice.label }}</option>
                      }
                    </select>
                    <button
                      type="button"
                      class="btn-secondary"
                      (click)="playVoicePreview()"
                      style="padding: 6px 10px; height: 38px; display: flex; align-items: center; justify-content: center;"
                      [attr.data-tooltip]="i18n.t('createJob.voicePreviewTooltip')"
                    >
                      <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                    </button>
                  </div>
                </div>

                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.voiceStyleLabel')
                  }}</label>
                  <select
                    class="form-select"
                    [(ngModel)]="voiceStyle"
                    (ngModelChange)="saveSettings()"
                    name="voiceStyle"
                  >
                    @for (style of ttsStyles; track style.key) {
                      <option [value]="style.key">{{ style.label }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="form-group" style="margin: 0;">
                <label class="form-label" style="font-size: 0.78rem;">{{
                  i18n.t('createJob.voiceInstructionsLabel')
                }}</label>
                <input
                  type="text"
                  class="form-input"
                  [placeholder]="i18n.t('createJob.voiceInstructionsPlaceholder')"
                  [(ngModel)]="voiceInstructions"
                  (ngModelChange)="saveSettings()"
                  name="voiceInstructions"
                  style="margin: 0;"
                />
              </div>

              <div
                style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); padding: 10px 12px; font-size: 0.78rem; color: var(--text-secondary); display: flex; align-items: flex-start; gap: 8px;"
              >
                <lucide-icon
                  [img]="LightbulbIcon"
                  size="14"
                  style="color: #eab308; flex-shrink: 0; margin-top: 2px;"
                ></lucide-icon>
                <span>
                  {{ i18n.t('createJob.geminiTtsNotice') }}
                </span>
              </div>

              <div>
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="playVoicePreview()"
                  style="width: 100%; padding: 8px 12px; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; gap: 6px;"
                >
                  <lucide-icon [img]="Volume2Icon" size="14"></lucide-icon>
                  {{ i18n.t('createJob.voicePreviewBtn') }}
                </button>
                <audio #voiceAudioPlayer style="display: none;"></audio>
              </div>
            </div>

            <!-- SECCIÓN: ESTILO PREDETERMINADO DE SUBTÍTULOS -->
            <div
              class="subtitles-section"
              style="background: rgba(168,85,247,0.04); border: 1px solid rgba(168,85,247,0.18); border-radius: var(--radius-sm); padding: 16px; margin-top: 12px; display: flex; flex-direction: column; gap: 14px;"
            >
              <div
                style="font-size: 0.82rem; font-weight: 700; color: #a855f7; display: flex; align-items: center; gap: 6px; text-transform: uppercase; letter-spacing: 0.05em;"
              >
                <lucide-icon [img]="TypeIcon" size="14"></lucide-icon>
                {{ i18n.t('createJob.subtitleStyleSectionTitle') }}
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subFontLabel')
                  }}</label>
                  <select
                    class="form-select"
                    [(ngModel)]="subFont"
                    (ngModelChange)="saveSettings()"
                    name="subFont"
                  >
                    @for (font of subtitleFonts; track font.value) {
                      <option [value]="font.value">{{ font.label }}</option>
                    }
                  </select>
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subSizeLabel')
                  }}</label>
                  <select
                    class="form-select"
                    [(ngModel)]="subSize"
                    (ngModelChange)="saveSettings()"
                    name="subSize"
                  >
                    @for (size of subtitleSizes; track size.key) {
                      <option [value]="size.key">{{ size.label }}</option>
                    }
                  </select>
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subPositionLabel')
                  }}</label>
                  <select
                    class="form-select"
                    [(ngModel)]="subPosition"
                    (ngModelChange)="saveSettings()"
                    name="subPosition"
                  >
                    @for (pos of subtitlePositions; track pos.key) {
                      <option [value]="pos.key">{{ pos.label }}</option>
                    }
                  </select>
                </div>
              </div>

              <div
                style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; align-items: flex-end;"
              >
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subPrimaryColorLabel')
                  }}</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subPrimaryColor"
                    (ngModelChange)="saveSettings()"
                    name="subPrimaryColor"
                    style="height: 36px; padding: 2px 4px; margin: 0;"
                  />
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subActiveColorLabel')
                  }}</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subActiveColor"
                    (ngModelChange)="saveSettings()"
                    name="subActiveColor"
                    style="height: 36px; padding: 2px 4px; margin: 0;"
                  />
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">{{
                    i18n.t('createJob.subWordsLabel')
                  }}</label>
                  <input
                    type="number"
                    class="form-input"
                    [(ngModel)]="subWords"
                    (ngModelChange)="saveSettings()"
                    name="subWords"
                    min="1"
                    max="6"
                    style="margin: 0;"
                  />
                </div>
                <div
                  class="form-group"
                  style="margin: 0; display: flex; align-items: center; height: 36px;"
                >
                  <label
                    style="font-size: 0.78rem; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; cursor: pointer; margin: 0;"
                  >
                    <input
                      type="checkbox"
                      [(ngModel)]="subUppercase"
                      (ngModelChange)="saveSettings()"
                      name="subUppercase"
                      style="width: 16px; height: 16px; accent-color: #a855f7; margin: 0;"
                    />
                    {{ i18n.t('createJob.subUppercaseLabel') }}
                  </label>
                </div>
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
          </div>
        }

        <!-- Modo Manual / Checkbox de pausa (Pantallazo 3) -->
        <div style="margin-top: 16px; margin-bottom: 20px;">
          <label
            style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer; user-select: none;"
          >
            <input
              type="checkbox"
              [(ngModel)]="editScript"
              (ngModelChange)="saveSettings()"
              name="editScript"
              style="width: 18px; height: 18px; margin-top: 2px; accent-color: #a855f7;"
            />
            <span style="font-size: 0.88rem; color: var(--text-primary); font-weight: 500;">
              {{ i18n.t('createJob.manualModeLabel') }}
              <small
                style="color: var(--text-muted); display: block; margin-top: 2px; font-weight: 400;"
                >{{ i18n.t('createJob.manualModeDesc') }}</small
              >
            </span>
          </label>
        </div>

        <!-- Botón Generar Video -->
        <button
          type="submit"
          class="btn-primary"
          style="width: 100%; padding: 14px; font-size: 1.05rem; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #a855f7, #5ccdf6ff); box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4); transition: all 0.2s ease;"
          [style.opacity]="canSubmit ? '1' : '0.45'"
          [style.cursor]="canSubmit ? 'pointer' : 'not-allowed'"
          [style.pointerEvents]="canSubmit ? 'auto' : 'none'"
          [disabled]="!canSubmit"
        >
          <lucide-icon [img]="ZapIcon" size="18"></lucide-icon>
          {{ loading() ? i18n.t('createJob.generatingBtn') : i18n.t('createJob.generateBtn') }}
        </button>
      </form>
    </div>

    <!-- Modal de Ayuda Interactivo -->
    <app-config-help-modal
      [guideKey]="activeHelpKey()"
      (closeModal)="closeConfigHelp()"
    ></app-config-help-modal>
  `,
  styles: [
    `
      .hero {
        text-align: center;
        margin-bottom: 40px;
      }
      .hero-badge {
        display: inline-flex;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(168, 85, 247, 0.1);
        border: 1px solid rgba(168, 85, 247, 0.2);
        color: var(--accent-1);
        font-size: 0.8rem;
        font-weight: 600;
        margin-bottom: 20px;
      }
      .hero-title {
        font-family: var(--font-display);
        font-size: 2.5rem;
        font-weight: 800;
        line-height: 1.1;
        margin-bottom: 16px;
      }
      .gradient-text {
        background: linear-gradient(135deg, #38bdf8 0%, #a855f7 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .hero-subtitle {
        font-size: 1.05rem;
        color: var(--text-secondary);
        max-width: 540px;
        margin: 0 auto;
      }
    `,
  ],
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
  GeminiModels = GeminiModels;
  OpenAIModels = OpenAIModels;
  OpenRouterModels = OpenRouterModels;
  GeminiTtsModels = GeminiTtsModels;
  ElevenLabsModels = ElevenLabsModels;
  OpenAITtsModels = OpenAITtsModels;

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
  ChevronDownIcon = ChevronDown;
  ChevronUpIcon = ChevronUp;

  loadingBgmPreview = signal(false);
  isPlayingBgm = signal(false);
  private currentBgmObjectURL: string | null = null;

  creationMode: 'single' | 'batch' = 'single';
  batchTopicBlocks: string[] = ['', ''];

  topic = '';
  webSearch = true;
  llmProvider = '';
  geminiModel = 'gemini-2.5-flash';
  openaiModel = 'gpt-4o-mini';
  openrouterModel = '';
  tone = 'entretenido';
  language = 'español';
  ttsProvider = '';
  geminiTtsModel = 'gemini-2.5-flash-tts';
  elevenlabsModel = 'eleven_multilingual_v2';
  openaiTtsModel = 'tts-1';
  geminiVoice = 'Sadaltager';
  voiceStyle = 'happy';
  voiceInstructions = '';
  imageProvider = '';
  aspectRatio = '9:16';
  targetDuration = 60;
  numScenes = 6;
  clipDuration = 10;

  // Subtitle Style Defaults
  subFont = 'Arial Black';
  subSize = '150';
  subPosition = 'bottom';
  subPrimaryColor = '#ffffff';
  subActiveColor = '#ffff00';
  subWords = 3;
  subUppercase = true;

  batchTopics = '';
  batchVariations = 1;
  bgmMode = 'freesound';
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

  subtitleFonts = SUBTITLE_FONTS;

  get subtitleSizes() {
    return getSubtitleSizeOptions(this.i18n);
  }

  get subtitlePositions() {
    return getSubtitlePositionOptions(this.i18n);
  }

  get ttsVoices() {
    return TTS_VOICES;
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

  freesoundPresets = FREESOUND_PRESETS;

  showAdvanced = signal(false);
  loading = signal(false);
  activeHelpKey = signal<string | null>(null);

  openConfigHelp(key: string) {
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
    const voice = (this.geminiVoice || 'Sadaltager').toLowerCase();

    let langCode: AppLanguage = AppLanguage.SPANISH;
    const selectedLang = (this.language || '').toLowerCase();

    if (selectedLang.includes('ingl') || selectedLang.includes('en')) {
      langCode = AppLanguage.ENGLISH;
    } else if (selectedLang.includes('portu') || selectedLang.includes('pt')) {
      langCode = AppLanguage.PORTUGUESE;
    } else if (this.i18n.currentLanguage()) {
      langCode = this.i18n.currentLanguage();
    }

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

      audio.onerror = () => showErrorToast();
      audio.src = `/audio/voices/${langCode}/${voice}.mp3`;
      audio.play().catch((err) => showErrorToast(err));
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
        const s = JSON.parse(saved);
        if (s.webSearch !== undefined) this.webSearch = s.webSearch;
        if (s.llmProvider !== undefined) this.llmProvider = s.llmProvider;
        if (s.geminiModel !== undefined) this.geminiModel = s.geminiModel;
        if (s.openaiModel !== undefined) this.openaiModel = s.openaiModel;
        if (s.openrouterModel !== undefined) this.openrouterModel = s.openrouterModel;
        if (s.tone) this.tone = s.tone;
        if (s.language) this.language = s.language;
        if (s.ttsProvider !== undefined) this.ttsProvider = s.ttsProvider;
        if (s.geminiTtsModel !== undefined) this.geminiTtsModel = s.geminiTtsModel;
        if (s.elevenlabsModel !== undefined) this.elevenlabsModel = s.elevenlabsModel;
        if (s.openaiTtsModel !== undefined) this.openaiTtsModel = s.openaiTtsModel;
        if (s.geminiVoice !== undefined) this.geminiVoice = s.geminiVoice;
        if (s.voiceStyle !== undefined) this.voiceStyle = s.voiceStyle;
        if (s.voiceInstructions !== undefined) this.voiceInstructions = s.voiceInstructions;
        if (s.imageProvider !== undefined) this.imageProvider = s.imageProvider;
        if (s.aspectRatio) this.aspectRatio = s.aspectRatio;
        if (s.targetDuration) this.targetDuration = s.targetDuration;
        if (s.numScenes) this.numScenes = s.numScenes;
        if (s.clipDuration) this.clipDuration = s.clipDuration;
        if (s.subFont) this.subFont = s.subFont;
        if (s.subSize) this.subSize = s.subSize;
        if (s.subPosition) this.subPosition = s.subPosition;
        if (s.subPrimaryColor) this.subPrimaryColor = s.subPrimaryColor;
        if (s.subActiveColor) this.subActiveColor = s.subActiveColor;
        if (s.subWords) this.subWords = s.subWords;
        if (s.subUppercase !== undefined) this.subUppercase = s.subUppercase;
        if (s.bgmMode) this.bgmMode = s.bgmMode;
        if (s.bgmTrack !== undefined) this.bgmTrack = s.bgmTrack;
        if (s.bgmVolume !== undefined) this.bgmVolume = s.bgmVolume;
        if (s.editScript !== undefined) this.editScript = s.editScript;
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

        if (!localStorage.getItem(STORAGE_KEY)) {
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
    const isBatch = parsedBatchTopics.length > 0 || this.batchVariations > 1;

    const payload: any = {
      topic: this.creationMode === 'single' ? this.topic : parsedBatchTopics[0],
      web_search: this.webSearch,
      llm_provider: this.llmProvider || undefined,
      gemini_text_model: this.llmProvider === Provider.GEMINI ? this.geminiModel : undefined,
      openai_model: this.llmProvider === Provider.OPENAI ? this.openaiModel : undefined,
      openrouter_model:
        this.llmProvider === Provider.OPENROUTER &&
        this.openrouterModel &&
        this.openrouterModel !== OpenRouterModels.CUSTOM
          ? this.openrouterModel
          : undefined,
      tone: this.tone,
      language: this.language,
      tts_provider: this.ttsProvider || undefined,
      gemini_tts_model: this.ttsProvider === Provider.GEMINI ? this.geminiTtsModel : undefined,
      elevenlabs_model: this.ttsProvider === Provider.ELEVENLABS ? this.elevenlabsModel : undefined,
      openai_tts_model: this.ttsProvider === Provider.OPENAI ? this.openaiTtsModel : undefined,
      gemini_voice: this.geminiVoice || undefined,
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
      payload.variations =
        parsedBatchTopics.length > 0 ? parsedBatchTopics.length : this.batchVariations;
    }

    this.generate.emit({
      payload,
      isBatch,
      onComplete: () => this.loading.set(false),
    });
  }
}
