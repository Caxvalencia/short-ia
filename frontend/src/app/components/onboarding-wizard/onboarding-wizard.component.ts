import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppLanguage, AppTheme, Provider } from '@short-ia/shared';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  HelpCircle,
  LucideAngularModule,
  Moon,
  Rocket,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-angular';
import { getAppLanguageOptions, SelectOption } from '../../constants/provider-options';
import { I18nService } from '../../services/i18n.service';
import { ThemeService } from '../../services/theme.service';
import { ToastService } from '../../services/toast.service';
import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';
import { AppConfig } from '../provider-marketplace/provider-marketplace.component';
import { ONBOARDING_STEPS, OnboardingStep } from './onboarding-wizard.config';

@Component({
  selector: 'app-onboarding-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, ConfigHelpModalComponent],
  template: `
    @if (isOpen) {
      <div
        class="onboarding-overlay"
        style="position: fixed; inset: 0; z-index: 9999; background: rgba(8, 8, 16, 0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; padding: 20px;"
      >
        <div
          class="onboarding-modal"
          style="background: var(--bg-card); border: 1px solid var(--border); border-radius: 24px; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); padding: 32px; display: flex; flex-direction: column; justify-content: space-between;"
        >
          <!-- Header del Onboarding (Stepper Bar) -->
          <div>
            <div
              style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px;"
            >
              <div style="display: flex; align-items: center; gap: 10px;">
                <div
                  style="width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, var(--accent-1), var(--accent-2)); display: flex; align-items: center; justify-content: center; color: white;"
                >
                  <lucide-icon [img]="SparklesIcon" size="20"></lucide-icon>
                </div>
                <div>
                  <h3
                    style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--text-primary);"
                  >
                    {{ i18n.t('onboarding.wizardTitle') }}
                  </h3>

                  <span style="font-size: 0.78rem; color: var(--text-muted);">
                    {{
                      i18n.t('onboarding.stepCount', {
                        current: currentStep(),
                        total: steps.length,
                      })
                    }}
                  </span>
                </div>
              </div>

              <button
                type="button"
                (click)="skipAndClose()"
                style="background: transparent; border: none; color: var(--text-muted); font-size: 0.82rem; cursor: pointer; text-decoration: underline;"
              >
                {{ i18n.t('onboarding.skipForNow') }}
              </button>
            </div>

            <!-- Indicador Visual de Progreso (Barra) -->
            <div
              style="display: flex; gap: 6px; margin-bottom: 28px; background: rgba(255, 255, 255, 0.04); padding: 4px; border-radius: 12px; border: 1px solid var(--border);"
            >
              @for (s of steps; track s.id) {
                <div
                  [style.background]="
                    s.id === currentStep()
                      ? 'linear-gradient(90deg, var(--accent-1), var(--accent-2))'
                      : s.id < currentStep()
                        ? 'rgba(34, 197, 94, 0.8)'
                        : 'rgba(255, 255, 255, 0.08)'
                  "
                  style="flex: 1; height: 6px; border-radius: 4px; transition: all 0.3s ease;"
                ></div>
              }
            </div>
          </div>

          <!-- Cuerpo dinámico por Paso -->
          <div style="flex: 1; margin-bottom: 24px;">
            <!-- PASO 1: Bienvenida e Idioma/Tema -->
            @if (currentStep() === 1) {
              <div style="text-align: center; padding: 12px 0;">
                <div
                  style="width: 56px; height: 56px; border-radius: 16px; background: rgba(168, 85, 247, 0.12); color: var(--accent-1); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;"
                >
                  <lucide-icon [img]="RocketIcon" size="32"></lucide-icon>
                </div>
                <h2
                  style="font-size: 1.6rem; font-weight: 800; color: var(--text-primary); margin-bottom: 8px;"
                >
                  {{ i18n.t('onboarding.welcomeTitle') }}
                </h2>
                <p
                  style="font-size: 0.92rem; color: var(--text-secondary); max-width: 520px; margin: 0 auto 28px;"
                >
                  {{ i18n.t('onboarding.welcomeSubtitle') }}
                </p>

                <div
                  style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; text-align: left; background: var(--bg-hover); padding: 20px; border-radius: 16px; border: 1px solid var(--border);"
                >
                  <!-- Selector de Idioma -->
                  <div>
                    <label
                      style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 6px; margin-bottom: 8px;"
                    >
                      <lucide-icon [img]="GlobeIcon" size="16"></lucide-icon>
                      {{ i18n.t('onboarding.appLanguageLabel') }}
                    </label>
                    <select
                      [ngModel]="i18n.currentLanguage()"
                      (ngModelChange)="onLanguageChange($event)"
                      class="form-select"
                      style="width: 100%;"
                    >
                      @for (opt of appLanguageOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>

                  <!-- Selector de Tema -->
                  <div>
                    <label
                      style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 6px; margin-bottom: 8px;"
                    >
                      <lucide-icon [img]="MoonIcon" size="16"></lucide-icon>
                      {{ i18n.t('onboarding.visualThemeLabel') }}
                    </label>
                    <div style="display: flex; gap: 8px;">
                      <button
                        type="button"
                        (click)="setTheme(AppTheme.LIGHT)"
                        [style.border-color]="
                          localTheme === AppTheme.LIGHT ? 'var(--accent-1)' : 'var(--border)'
                        "
                        [style.background]="
                          localTheme === AppTheme.LIGHT ? 'rgba(168, 85, 247, 0.15)' : 'transparent'
                        "
                        class="btn-secondary"
                        style="flex: 1; justify-content: center; font-size: 0.82rem; display: flex; align-items: center; gap: 6px;"
                      >
                        <lucide-icon [img]="SunIcon" size="14"></lucide-icon>
                        {{ i18n.t('onboarding.themeLight') }}
                      </button>
                      <button
                        type="button"
                        (click)="setTheme(AppTheme.DARK)"
                        [style.border-color]="
                          localTheme === AppTheme.DARK ? 'var(--accent-1)' : 'var(--border)'
                        "
                        [style.background]="
                          localTheme === AppTheme.DARK ? 'rgba(168, 85, 247, 0.15)' : 'transparent'
                        "
                        class="btn-secondary"
                        style="flex: 1; justify-content: center; font-size: 0.82rem; display: flex; align-items: center; gap: 6px;"
                      >
                        <lucide-icon [img]="MoonIcon" size="14"></lucide-icon>
                        {{ i18n.t('onboarding.themeDark') }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            }

            <!-- PASO 2: Proveedor de Guión (LLM) -->
            @if (currentStep() === 2) {
              <div>
                <div
                  style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;"
                >
                  <h3
                    style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary); margin: 0;"
                  >
                    {{ i18n.t('onboarding.llmTitle') }}
                  </h3>

                  <button
                    type="button"
                    (click)="openHelpGuide(selectedLlmProvider)"
                    class="onboarding-guide-badge"
                    style="font-size: 0.78rem; padding: 4px 12px;"
                  >
                    <lucide-icon [img]="HelpCircleIcon" size="14"></lucide-icon>
                    {{ i18n.t('onboarding.howToGetKey') }}
                  </button>
                </div>

                <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 20px;">
                  {{ i18n.t('onboarding.llmDesc') }}
                </p>

                <!-- Tarjetas de Selección LLM -->
                <div
                  style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px;"
                >
                  <div
                    (click)="selectedLlmProvider = Provider.GEMINI"
                    [style.border-color]="
                      selectedLlmProvider === Provider.GEMINI ? 'var(--accent-1)' : 'var(--border)'
                    "
                    [style.background]="
                      selectedLlmProvider === Provider.GEMINI
                        ? 'rgba(6, 182, 212, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 12px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.92rem; margin-bottom: 4px;"
                    >
                      Gemini API
                    </div>

                    <span style="font-size: 0.72rem; color: #06b6d4; font-weight: 600;">{{
                      i18n.t('onboarding.recommended')
                    }}</span>
                  </div>

                  <div
                    (click)="
                      selectedLlmProvider =
                        selectedLlmProvider === Provider.GEMINI_WEB
                          ? Provider.GEMINI_WEB
                          : Provider.CHATGPT_WEB
                    "
                    [style.border-color]="
                      selectedLlmProvider === Provider.CHATGPT_WEB ||
                      selectedLlmProvider === Provider.GEMINI_WEB
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedLlmProvider === Provider.CHATGPT_WEB ||
                      selectedLlmProvider === Provider.GEMINI_WEB
                        ? 'rgba(168, 85, 247, 0.15)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 12px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.86rem; margin-bottom: 4px;"
                    >
                      {{ i18n.t('onboarding.chromeExtension') }}
                    </div>

                    <span style="font-size: 0.72rem; color: #a855f7; font-weight: 600;">
                      {{ i18n.t('onboarding.extensionFree') }}
                    </span>
                  </div>

                  <div
                    (click)="selectedLlmProvider = Provider.OPENAI"
                    [style.border-color]="
                      selectedLlmProvider === Provider.OPENAI ? 'var(--accent-1)' : 'var(--border)'
                    "
                    [style.background]="
                      selectedLlmProvider === Provider.OPENAI
                        ? 'rgba(16, 185, 129, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 12px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.92rem; margin-bottom: 4px;"
                    >
                      OpenAI API
                    </div>

                    <span style="font-size: 0.72rem; color: #10b981; font-weight: 600;"
                      >GPT-4o</span
                    >
                  </div>

                  <div
                    (click)="selectedLlmProvider = Provider.OPENROUTER"
                    [style.border-color]="
                      selectedLlmProvider === Provider.OPENROUTER
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedLlmProvider === Provider.OPENROUTER
                        ? 'rgba(168, 85, 247, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 12px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.92rem; margin-bottom: 4px;"
                    >
                      OpenRouter
                    </div>

                    <span style="font-size: 0.72rem; color: #a855f7; font-weight: 600;"
                      >DeepSeek / +100</span
                    >
                  </div>
                </div>

                <!-- Si es proveedor Web Extension -->
                @if (
                  selectedLlmProvider === Provider.CHATGPT_WEB ||
                  selectedLlmProvider === Provider.GEMINI_WEB
                ) {
                  <div
                    style="background: var(--bg-hover); padding: 18px; border-radius: 14px; border: 1px solid var(--border); text-align: left;"
                  >
                    <div
                      style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;"
                    >
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span
                          style="background: rgba(34, 197, 94, 0.15); color: #22c55e; padding: 3px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;"
                        >
                          {{ i18n.t('onboarding.noApiKeyRequired') }}
                        </span>

                        <span
                          style="font-size: 0.88rem; font-weight: 700; color: var(--text-primary);"
                        >
                          {{ i18n.t('onboarding.chromeExtension') }} (Web Bridge)
                        </span>
                      </div>
                    </div>

                    <!-- Selector de servicio web (ChatGPT Web vs Gemini Web) -->
                    <div
                      style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px;"
                    >
                      <button
                        type="button"
                        (click)="selectedLlmProvider = Provider.CHATGPT_WEB"
                        [style.border-color]="
                          selectedLlmProvider === Provider.CHATGPT_WEB ? '#10a37f' : 'var(--border)'
                        "
                        [style.background]="
                          selectedLlmProvider === Provider.CHATGPT_WEB
                            ? 'rgba(16, 163, 127, 0.15)'
                            : 'transparent'
                        "
                        style="padding: 10px 14px; border: 2px solid; border-radius: 10px; cursor: pointer; text-align: left; display: flex; align-items: center; justify-content: space-between; transition: all 0.2s;"
                      >
                        <div>
                          <div
                            style="font-weight: 700; color: var(--text-primary); font-size: 0.88rem;"
                          >
                            ChatGPT Web
                          </div>

                          <div style="font-size: 0.74rem; color: var(--text-secondary);">
                            chatgpt.com
                          </div>
                        </div>

                        @if (selectedLlmProvider === Provider.CHATGPT_WEB) {
                          <span style="color: #10a37f; font-weight: 700; font-size: 1rem;">✓</span>
                        }
                      </button>

                      <button
                        type="button"
                        (click)="selectedLlmProvider = Provider.GEMINI_WEB"
                        [style.border-color]="
                          selectedLlmProvider === Provider.GEMINI_WEB ? '#3b82f6' : 'var(--border)'
                        "
                        [style.background]="
                          selectedLlmProvider === Provider.GEMINI_WEB
                            ? 'rgba(59, 130, 246, 0.15)'
                            : 'transparent'
                        "
                        style="padding: 10px 14px; border: 2px solid; border-radius: 10px; cursor: pointer; text-align: left; display: flex; align-items: center; justify-content: space-between; transition: all 0.2s;"
                      >
                        <div>
                          <div
                            style="font-weight: 700; color: var(--text-primary); font-size: 0.88rem;"
                          >
                            Gemini Web
                          </div>

                          <div style="font-size: 0.74rem; color: var(--text-secondary);">
                            gemini.google.com
                          </div>
                        </div>

                        @if (selectedLlmProvider === Provider.GEMINI_WEB) {
                          <span style="color: #3b82f6; font-weight: 700; font-size: 1rem;">✓</span>
                        }
                      </button>
                    </div>

                    <p
                      style="font-size: 0.84rem; color: var(--text-secondary); margin: 0 0 14px 0; line-height: 1.4;"
                    >
                      {{ i18n.t('onboarding.extensionBridgeInfo') }}
                    </p>

                    <button
                      type="button"
                      (click)="openHelpGuide(selectedLlmProvider)"
                      class="onboarding-guide-badge"
                      style="font-size: 0.82rem; padding: 6px 14px; gap: 6px;"
                    >
                      <lucide-icon [img]="HelpCircleIcon" size="14"></lucide-icon>
                      {{ i18n.t('onboarding.installExtensionBtn') }}
                    </button>
                  </div>
                } @else {
                  <!-- Input de API Key según selección -->
                  <div
                    style="background: var(--bg-hover); padding: 18px; border-radius: 14px; border: 1px solid var(--border);"
                  >
                    <div
                      style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;"
                    >
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <label
                          style="font-size: 0.86rem; font-weight: 700; color: var(--text-primary); margin: 0;"
                        >
                          {{
                            i18n.t('onboarding.apiKeyFor', {
                              provider: getProviderName(selectedLlmProvider),
                            })
                          }}
                        </label>

                        <button
                          type="button"
                          (click)="openHelpGuide(selectedLlmProvider)"
                          class="onboarding-guide-badge"
                          title="Ver guía paso a paso"
                        >
                          <lucide-icon [img]="HelpCircleIcon" size="13"></lucide-icon>
                          {{ i18n.t('onboarding.obtainingGuide') }}
                        </button>
                      </div>
                    </div>

                    <div style="display: flex; gap: 8px;">
                      <input
                        type="password"
                        autocomplete="new-password"
                        name="api_key_llm_input"
                        data-lpignore="true"
                        data-1p-ignore="true"
                        [(ngModel)]="tempKeys[getApiKeyField(selectedLlmProvider)]"
                        [placeholder]="i18n.t('onboarding.apiKeyPlaceholder')"
                        class="form-input"
                        style="flex: 1;"
                      />
                      <button
                        type="button"
                        (click)="testKey(selectedLlmProvider)"
                        [disabled]="testingKey() || !hasKey(selectedLlmProvider)"
                        class="btn-test-key"
                        style="white-space: nowrap;"
                      >
                        <lucide-icon
                          [img]="ZapIcon"
                          size="15"
                          [style.color]="'#facc15'"
                        ></lucide-icon>
                        {{
                          testingKey() ? i18n.t('onboarding.testing') : i18n.t('onboarding.testBtn')
                        }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- PASO 3: Voces y TTS -->
            @if (currentStep() === 3) {
              <div>
                <div
                  style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;"
                >
                  <h3
                    style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary); margin: 0;"
                  >
                    {{ i18n.t('onboarding.ttsTitle') }}
                  </h3>

                  <button
                    type="button"
                    (click)="openHelpGuide(selectedTtsProvider)"
                    class="onboarding-guide-badge"
                    style="font-size: 0.78rem; padding: 4px 12px;"
                  >
                    <lucide-icon [img]="HelpCircleIcon" size="14"></lucide-icon>
                    {{ i18n.t('onboarding.howToGetKey') }}
                  </button>
                </div>

                <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 20px;">
                  {{ i18n.t('onboarding.ttsDesc') }}
                </p>

                <div
                  style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;"
                >
                  <div
                    (click)="selectedTtsProvider = Provider.GEMINI"
                    [style.border-color]="
                      selectedTtsProvider === Provider.GEMINI ? 'var(--accent-1)' : 'var(--border)'
                    "
                    [style.background]="
                      selectedTtsProvider === Provider.GEMINI
                        ? 'rgba(6, 182, 212, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      Gemini TTS
                    </div>

                    <span style="font-size: 0.72rem; color: #06b6d4; font-weight: 600;">{{
                      i18n.t('onboarding.naturalVoice')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.ttsGeminiDesc') }}
                    </p>
                  </div>

                  <div
                    (click)="selectedTtsProvider = Provider.ELEVENLABS"
                    [style.border-color]="
                      selectedTtsProvider === Provider.ELEVENLABS
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedTtsProvider === Provider.ELEVENLABS
                        ? 'rgba(245, 158, 11, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      ElevenLabs
                    </div>

                    <span style="font-size: 0.72rem; color: #f59e0b; font-weight: 600;">{{
                      i18n.t('onboarding.hdCloning')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.ttsElevenlabsDesc') }}
                    </p>
                  </div>

                  <div
                    (click)="selectedTtsProvider = Provider.OPENAI"
                    [style.border-color]="
                      selectedTtsProvider === Provider.OPENAI ? 'var(--accent-1)' : 'var(--border)'
                    "
                    [style.background]="
                      selectedTtsProvider === Provider.OPENAI
                        ? 'rgba(16, 185, 129, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      OpenAI TTS
                    </div>

                    <span style="font-size: 0.72rem; color: #10b981; font-weight: 600;">{{
                      i18n.t('onboarding.ttsStandard')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.ttsOpenaiDesc') }}
                    </p>
                  </div>
                </div>

                <div
                  style="background: var(--bg-hover); padding: 18px; border-radius: 14px; border: 1px solid var(--border);"
                >
                  <div
                    style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;"
                  >
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                      <label
                        style="font-size: 0.86rem; font-weight: 700; color: var(--text-primary); margin: 0;"
                      >
                        {{
                          i18n.t('onboarding.apiKeyFor', {
                            provider: getProviderName(selectedTtsProvider),
                          })
                        }}
                      </label>

                      <button
                        type="button"
                        (click)="openHelpGuide(selectedTtsProvider)"
                        class="onboarding-guide-badge"
                        title="Ver guía paso a paso"
                      >
                        <lucide-icon [img]="HelpCircleIcon" size="13"></lucide-icon>
                        {{ i18n.t('onboarding.obtainingGuide') }}
                      </button>
                    </div>
                  </div>

                  <div style="display: flex; gap: 8px;">
                    <input
                      type="password"
                      autocomplete="new-password"
                      name="api_key_tts_input"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      [(ngModel)]="tempKeys[getApiKeyField(selectedTtsProvider)]"
                      [placeholder]="i18n.t('onboarding.apiKeyPlaceholder')"
                      class="form-input"
                      style="flex: 1;"
                    />
                    <button
                      type="button"
                      (click)="testKey(selectedTtsProvider)"
                      [disabled]="testingKey() || !hasKey(selectedTtsProvider)"
                      class="btn-test-key"
                      style="white-space: nowrap;"
                    >
                      <lucide-icon
                        [img]="ZapIcon"
                        size="15"
                        [style.color]="'#facc15'"
                      ></lucide-icon>
                      {{
                        testingKey() ? i18n.t('onboarding.testing') : i18n.t('onboarding.testBtn')
                      }}
                    </button>
                  </div>
                </div>
              </div>
            }

            <!-- PASO 4: Visuales y B-Roll -->
            @if (currentStep() === 4) {
              <div>
                <h3
                  style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary); margin-bottom: 6px;"
                >
                  {{ i18n.t('onboarding.visualsTitle') }}
                </h3>
                <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 20px;">
                  {{ i18n.t('onboarding.visualsDesc') }}
                </p>

                <div
                  style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;"
                >
                  <div
                    (click)="selectedImageProvider = Provider.HYBRID"
                    [style.border-color]="
                      selectedImageProvider === Provider.HYBRID
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedImageProvider === Provider.HYBRID
                        ? 'rgba(168, 85, 247, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      {{ i18n.t('onboarding.hybridOption') }}
                    </div>

                    <span style="font-size: 0.72rem; color: #a855f7; font-weight: 600;">{{
                      i18n.t('onboarding.recommended')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.visualsHybridDesc') }}
                    </p>
                  </div>

                  <div
                    (click)="selectedImageProvider = Provider.PEXELS"
                    [style.border-color]="
                      selectedImageProvider === Provider.PEXELS
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedImageProvider === Provider.PEXELS
                        ? 'rgba(5, 150, 105, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      Pexels Video
                    </div>

                    <span style="font-size: 0.72rem; color: #059669; font-weight: 600;">{{
                      i18n.t('onboarding.stockHd')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.visualsPexelsDesc') }}
                    </p>
                  </div>

                  <div
                    (click)="selectedImageProvider = Provider.GOOGLE_FLOW"
                    [style.border-color]="
                      selectedImageProvider === Provider.GOOGLE_FLOW
                        ? 'var(--accent-1)'
                        : 'var(--border)'
                    "
                    [style.background]="
                      selectedImageProvider === Provider.GOOGLE_FLOW
                        ? 'rgba(236, 72, 153, 0.1)'
                        : 'var(--bg-hover)'
                    "
                    style="border: 2px solid; border-radius: 12px; padding: 14px; cursor: pointer; text-align: center; transition: all 0.2s;"
                  >
                    <div
                      style="font-weight: 700; color: var(--text-primary); font-size: 0.95rem; margin-bottom: 4px;"
                    >
                      Google Flow
                    </div>

                    <span style="font-size: 0.72rem; color: #ec4899; font-weight: 600;">{{
                      i18n.t('onboarding.chromeExtension')
                    }}</span>

                    <p
                      style="font-size: 0.76rem; color: var(--text-muted); margin: 8px 0 0 0; line-height: 1.25;"
                    >
                      {{ i18n.t('onboarding.visualsFlowDesc') }}
                    </p>
                  </div>
                </div>

                @if (selectedImageProvider === Provider.PEXELS) {
                  <div
                    style="background: var(--bg-hover); padding: 18px; border-radius: 14px; border: 1px solid var(--border);"
                  >
                    <div
                      style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;"
                    >
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <label
                          style="font-size: 0.86rem; font-weight: 700; color: var(--text-primary); margin: 0;"
                        >
                          PEXELS_API_KEY
                        </label>

                        <button
                          type="button"
                          (click)="openHelpGuide('pexels')"
                          class="onboarding-guide-badge"
                          title="Ver guía paso a paso"
                        >
                          <lucide-icon [img]="HelpCircleIcon" size="13"></lucide-icon>
                          {{ i18n.t('onboarding.obtainingGuide') }}
                        </button>
                      </div>
                    </div>

                    <div style="display: flex; gap: 8px;">
                      <input
                        type="password"
                        autocomplete="new-password"
                        name="api_key_pexels_input"
                        data-lpignore="true"
                        data-1p-ignore="true"
                        [(ngModel)]="tempKeys['PEXELS_API_KEY']"
                        [placeholder]="i18n.t('onboarding.pexelsKeyPlaceholder')"
                        class="form-input"
                        style="flex: 1;"
                      />
                      <button
                        type="button"
                        (click)="testKey('pexels')"
                        [disabled]="testingKey() || !hasKey('pexels')"
                        class="btn-test-key"
                        style="white-space: nowrap;"
                      >
                        <lucide-icon
                          [img]="ZapIcon"
                          size="15"
                          [style.color]="'#facc15'"
                        ></lucide-icon>
                        {{ i18n.t('onboarding.testBtn') }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- PASO 5: Resumen y Finalización -->
            @if (currentStep() === 5) {
              <div style="text-align: center; padding: 20px 0;">
                <div
                  style="width: 64px; height: 64px; border-radius: 50%; background: rgba(34, 197, 94, 0.15); border: 2px solid #22c55e; color: #22c55e; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;"
                >
                  <lucide-icon [img]="CheckCircleIcon" size="32"></lucide-icon>
                </div>

                <h2
                  style="font-size: 1.5rem; font-weight: 800; color: var(--text-primary); margin-bottom: 8px;"
                >
                  {{ i18n.t('onboarding.setupCompletedTitle') }}
                </h2>

                <p
                  style="font-size: 0.92rem; color: var(--text-secondary); max-width: 480px; margin: 0 auto 24px;"
                >
                  {{ i18n.t('onboarding.setupCompletedDesc') }}
                </p>

                <div
                  style="background: var(--bg-hover); padding: 16px; border-radius: 14px; border: 1px solid var(--border); text-align: left; font-size: 0.85rem; max-width: 440px; margin: 0 auto 24px; color: var(--text-primary);"
                >
                  <div style="margin-bottom: 6px; color: var(--text-primary); font-weight: 400;">
                    • {{ i18n.t('onboarding.summaryScript') }}:

                    <strong style="color: var(--accent-1); font-weight: 700; margin-left: 4px;">
                      {{ getProviderName(selectedLlmProvider) }}
                    </strong>
                  </div>

                  <div style="margin-bottom: 6px; color: var(--text-primary); font-weight: 500;">
                    • {{ i18n.t('onboarding.summaryVoice') }}:

                    <strong style="color: var(--accent-1); font-weight: 700; margin-left: 4px;">
                      {{ getProviderName(selectedTtsProvider) }}
                    </strong>
                  </div>

                  <div style="color: var(--text-primary); font-weight: 500;">
                    • {{ i18n.t('onboarding.summaryBroll') }}:

                    <strong style="color: var(--accent-1); font-weight: 700; margin-left: 4px;">
                      {{ getProviderName(selectedImageProvider) }}
                    </strong>
                  </div>
                </div>
              </div>
            }
          </div>

          <!-- Footer con Botones de Navegación -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 20px;"
          >
            @if (currentStep() > 1) {
              <button
                type="button"
                (click)="prevStep()"
                class="btn-secondary"
                style="font-size: 0.85rem; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="ChevronLeftIcon" size="16"></lucide-icon>
                {{ i18n.t('onboarding.prevBtn') }}
              </button>
            } @else {
              <div></div>
            }

            @if (currentStep() < steps.length) {
              <button
                type="button"
                (click)="nextStep()"
                class="btn-primary"
                style="font-size: 0.85rem; width: auto; margin: 0; padding: 10px 24px; display: flex; align-items: center; gap: 6px;"
              >
                {{ i18n.t('onboarding.nextBtn') }}
                <lucide-icon [img]="ChevronRightIcon" size="16"></lucide-icon>
              </button>
            } @else {
              <button
                type="button"
                (click)="completeOnboarding()"
                [disabled]="saving()"
                class="btn-primary"
                style="font-size: 0.88rem; width: auto; margin: 0; padding: 10px 28px; background: linear-gradient(135deg, #10b981, #059669);"
              >
                {{ saving() ? i18n.t('onboarding.saving') : i18n.t('onboarding.startCreating') }}
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- Modal Global de Guía de Ayuda de Credenciales -->
    <app-config-help-modal
      [isOpen]="isHelpOpen"
      [guideKey]="activeHelpKey"
      (closeEvent)="closeHelpGuide()"
      (closeModal)="closeHelpGuide()"
    ></app-config-help-modal>
  `,
  styles: [
    `
      .onboarding-guide-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(6, 182, 212, 0.12);
        border: 1px solid rgba(6, 182, 212, 0.35);
        color: #06b6d4;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 0.76rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
        text-decoration: none;
      }

      :host-context([data-theme='dark']) .onboarding-guide-badge {
        color: #38bdf8;
        background: rgba(56, 189, 248, 0.12);
        border-color: rgba(56, 189, 248, 0.35);
      }

      .onboarding-guide-badge:hover {
        background: rgba(6, 182, 212, 0.22);
        border-color: #06b6d4;
        transform: translateY(-1px);
      }

      :host-context([data-theme='dark']) .onboarding-guide-badge:hover {
        background: rgba(56, 189, 248, 0.22);
        border-color: #38bdf8;
        color: #7dd3fc;
      }

      .btn-test-key {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 9px 18px;
        background: linear-gradient(135deg, #a855f7 0%, #06b6d4 100%);
        border: none;
        border-radius: 10px;
        color: #ffffff !important;
        font-weight: 700;
        font-size: 0.84rem;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(168, 85, 247, 0.35);
        transition: all 0.25s ease;
      }

      .btn-test-key:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow:
          0 6px 20px rgba(168, 85, 247, 0.5),
          0 0 12px rgba(6, 182, 212, 0.4);
      }

      .btn-test-key:disabled {
        opacity: 0.65;
        cursor: not-allowed;
        box-shadow: none;
        transform: none;
      }
    `,
  ],
})
export class OnboardingWizardComponent implements OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Input() config: AppConfig = {} as AppConfig;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() completed = new EventEmitter<void>();

  http = inject(HttpClient);
  i18n = inject(I18nService);
  toast = inject(ToastService);
  theme = inject(ThemeService);

  Provider = Provider;
  AppLanguage = AppLanguage;
  AppTheme = AppTheme;

  get appLanguageOptions(): SelectOption<AppLanguage>[] {
    return getAppLanguageOptions(this.i18n);
  }

  SparklesIcon = Sparkles;
  GlobeIcon = Globe;
  MoonIcon = Moon;
  SunIcon = Sun;
  ZapIcon = Zap;
  CheckCircleIcon = CheckCircle2;
  ChevronLeftIcon = ChevronLeft;
  ChevronRightIcon = ChevronRight;
  HelpCircleIcon = HelpCircle;
  RocketIcon = Rocket;

  steps: OnboardingStep[] = ONBOARDING_STEPS;
  currentStep = signal(1);

  localTheme = AppTheme.LIGHT;
  selectedLlmProvider: string = Provider.GEMINI;
  selectedTtsProvider: string = Provider.GEMINI;
  selectedImageProvider: string = Provider.HYBRID;

  tempKeys: Record<string, string> = {};
  testingKey = signal(false);

  saving = signal(false);

  isHelpOpen = false;
  activeHelpKey: string | null = null;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }

    if (changes['config'] || changes['isOpen']) {
      if (this.config) {
        const config = this.config as any;

        if (config['APP_THEME']) {
          this.localTheme = config['APP_THEME'];
          this.theme.setTheme(this.localTheme as AppTheme);
        } else {
          this.localTheme = this.theme.themeMode();
        }

        if (config['LLM_PROVIDER']) {
          this.selectedLlmProvider = config['LLM_PROVIDER'];
        }
        if (config['TTS_PROVIDER']) {
          this.selectedTtsProvider = config['TTS_PROVIDER'];
        }
        if (config['IMAGE_PROVIDER']) {
          this.selectedImageProvider = config['IMAGE_PROVIDER'];
        }

        if (config['GEMINI_API_KEY']) {
          this.tempKeys['GEMINI_API_KEY'] = config['GEMINI_API_KEY'];
        }

        if (config['OPENAI_API_KEY']) {
          this.tempKeys['OPENAI_API_KEY'] = config['OPENAI_API_KEY'];
        }

        if (config['OPEN_ROUTER_API_KEY']) {
          this.tempKeys['OPEN_ROUTER_API_KEY'] = config['OPEN_ROUTER_API_KEY'];
        }

        if (config['ELEVENLABS_API_KEY']) {
          this.tempKeys['ELEVENLABS_API_KEY'] = config['ELEVENLABS_API_KEY'];
        }

        if (config['PEXELS_API_KEY']) {
          this.tempKeys['PEXELS_API_KEY'] = config['PEXELS_API_KEY'];
        }

        if (config['PIXABAY_API_KEY']) {
          this.tempKeys['PIXABAY_API_KEY'] = config['PIXABAY_API_KEY'];
        }

        if (config['UNSPLASH_API_KEY']) {
          this.tempKeys['UNSPLASH_API_KEY'] = config['UNSPLASH_API_KEY'];
        }

        if (config['FREESOUND_API_KEY']) {
          this.tempKeys['FREESOUND_API_KEY'] = config['FREESOUND_API_KEY'];
        }
      }
    }
  }

  closeHelpGuide() {
    this.isHelpOpen = false;
    this.activeHelpKey = null;
  }

  setTheme(theme: AppTheme | string) {
    this.localTheme = theme as AppTheme;
    this.theme.setTheme(this.localTheme);
  }

  onLanguageChange(lang: AppLanguage) {
    this.i18n.setLanguage(lang);
  }

  openHelpGuide(providerId: string) {
    this.activeHelpKey = providerId;
    this.isHelpOpen = true;
  }

  getProviderName(providerId: string): string {
    const names: Record<string, string> = {
      [Provider.GEMINI]: 'Google Gemini AI',
      [Provider.CHATGPT_WEB]: 'ChatGPT Web (Extensión)',
      [Provider.GEMINI_WEB]: 'Gemini Web (Extensión)',
      [Provider.OPENAI]: 'OpenAI (GPT-4o)',
      [Provider.OPENROUTER]: 'OpenRouter.ai',
      [Provider.ELEVENLABS]: 'ElevenLabs Voices',
      [Provider.PEXELS]: 'Pexels Stock',
      [Provider.PIXABAY]: 'Pixabay Media',
      [Provider.HYBRID]: this.i18n.t('onboarding.hybridOption'),
      [Provider.GOOGLE_FLOW]: 'Google Flow Bridge',
    };

    return names[providerId] || providerId;
  }

  getApiKeyField(providerId: string): string {
    const fields: Record<string, string> = {
      [Provider.GEMINI]: 'GEMINI_API_KEY',
      [Provider.OPENAI]: 'OPENAI_API_KEY',
      [Provider.OPENROUTER]: 'OPEN_ROUTER_API_KEY',
      [Provider.ELEVENLABS]: 'ELEVENLABS_API_KEY',
      [Provider.PEXELS]: 'PEXELS_API_KEY',
      [Provider.PIXABAY]: 'PIXABAY_API_KEY',
    };

    return fields[providerId] || '';
  }

  hasKey(providerId: string): boolean {
    const field = this.getApiKeyField(providerId);

    return !!this.tempKeys[field]?.trim();
  }

  testKey(providerId: string) {
    const field = this.getApiKeyField(providerId);
    const key = this.tempKeys[field];

    this.testingKey.set(true);

    this.http.post<any>('/api/settings/test-key', { provider: providerId, key }).subscribe({
      next: (res) => {
        this.testingKey.set(false);

        if (res.success) {
          this.toast.success(res.message);
        } else {
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.testingKey.set(false);
        this.toast.error(err.error?.message || this.i18n.t('onboarding.testConnectionError'));
      },
    });
  }

  nextStep() {
    if (this.currentStep() < this.steps.length) {
      this.currentStep.update((s) => s + 1);
    }
  }

  prevStep() {
    if (this.currentStep() > 1) {
      this.currentStep.update((s) => s - 1);
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
  }

  skipAndClose() {
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  completeOnboarding() {
    this.saving.set(true);

    const payload: Partial<AppConfig> = {
      LLM_PROVIDER: this.selectedLlmProvider,
      TTS_PROVIDER: this.selectedTtsProvider,
      IMAGE_PROVIDER: this.selectedImageProvider,
      APP_LANGUAGE: this.i18n.currentLanguage(),
      APP_THEME: this.localTheme as any,
      ONBOARDING_COMPLETED: true,
      ...this.tempKeys,
    };

    this.http.post<any>('/api/settings', payload).subscribe({
      next: () => {
        document.body.style.overflow = '';
        this.saving.set(false);
        this.toast.success(this.i18n.t('onboarding.onboardingCompletedSuccess'));
        this.completed.emit();
        this.closeEvent.emit();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err.error?.error || this.i18n.t('onboarding.onboardingSaveError'));
      },
    });
  }
}
