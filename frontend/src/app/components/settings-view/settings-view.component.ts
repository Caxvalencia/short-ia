import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FolderOpen,
  HelpCircle,
  Key,
  Lightbulb,
  LucideAngularModule,
  Plug2,
  RefreshCw,
  Save,
  Settings,
  Sliders,
  WifiOff,
  Youtube,
  Zap,
} from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';

@Component({
  selector: 'app-settings-view',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, ConfigHelpModalComponent],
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
            Configuración Global del Sistema
          </h2>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 4px;">
            Gestiona las credenciales de APIs, proveedores por defecto e integración de YouTube.
          </p>
        </div>

        <button
          class="btn-primary"
          (click)="saveSettings()"
          [disabled]="saving()"
          style="display: flex; align-items: center; gap: 8px; padding: 10px 20px;"
        >
          <lucide-icon [img]="SaveIcon" size="18"></lucide-icon>
          {{ saving() ? 'Guardando...' : 'Guardar Ajustes' }}
        </button>
      </div>

      <!-- Estado de Conexión a Proveedores -->
      <div
        class="card"
        style="margin-bottom: 24px; background: rgba(18, 18, 30, 0.7); border: 1px solid var(--border); padding: 16px 20px;"
      >
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div
            style="position: relative; display: flex; align-items: center; justify-content: center;"
          >
            <span
              [style.background]="serverOnline() ? '#22c55e' : '#ef4444'"
              [style.box-shadow]="serverOnline() ? '0 0 12px rgba(34, 197, 94, 0.8)' : 'none'"
              style="width: 12px; height: 12px; border-radius: 50%; display: inline-block;"
            ></span>
          </div>

          <div>
            <div
              style="font-size: 0.95rem; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 8px;"
            >
              Conexión a Proveedores Activos
            </div>

            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 3px;">
              LLM: <strong style="color: var(--accent-1);">{{ activeLlmProvider() }}</strong>
              <span style="margin: 0 6px; color: var(--border);">•</span>

              TTS (Voz): <strong style="color: var(--accent-1);">{{ activeTtsProvider() }}</strong>
              <span style="margin: 0 6px; color: var(--border);">•</span>

              B-Roll:
              <strong style="color: var(--accent-1);">{{
                (config.IMAGE_PROVIDER || 'pexels').toUpperCase()
              }}</strong>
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
            Licencia Comercial de Producto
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
            {{ licenseStatus().isActivated ? '✓ Licencia Activada' : 'Modo Evaluación / BYOK' }}
          </span>
        </div>

        @if (licenseStatus().isActivated) {
          <div
            style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;"
          >
            <div>
              <div style="font-size: 0.92rem; font-weight: 600; color: var(--text-primary);">
                Licencia vinculada a: <strong>{{ licenseStatus().email }}</strong>
              </div>

              <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 2px;">
                Producto: {{ licenseStatus().productName }}
                <span style="margin: 0 4px;">·</span> Serial: {{ licenseStatus().licenseKey }}
              </div>
            </div>

            <button
              class="btn-secondary"
              (click)="deactivateLicense()"
              style="font-size: 0.78rem; padding: 6px 12px; color: #f87171; border-color: rgba(248, 113, 113, 0.3);"
            >
              Desactivar Licencia
            </button>
          </div>
        } @else {
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 14px;">
            Ingresa la clave de licencia que recibiste al comprar la aplicación en Gumroad para
            registrar tu copia comercial.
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
              {{ verifyingLicense() ? 'Validando...' : 'Activar Licencia' }}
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
            Integración de YouTube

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
          Configura tus credenciales de Google OAuth 2.0 para publicar videos directamente desde la
          aplicación a tu canal de YouTube Shorts.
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
              class="form-input"
              [(ngModel)]="config.YOUTUBE_CLIENT_SECRET"
              placeholder="GOCSPX-..."
            />
          </div>
        </div>

        <div
          style="display: flex; justify-content: space-between; align-items: center; background: rgba(0,0,0,0.2); padding: 12px 16px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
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
            {{ youtubeConnected() ? 'Reconectar Canal' : 'Conectar Canal con OAuth' }}
          </button>
        </div>
      </div>

      <!-- Flow Bridge — Google Flow Chrome Extension (siempre visible) -->
      <div
        class="card"
        style="margin-bottom: 24px; background: rgba(18, 18, 30, 0.75); border: 1px solid rgba(6,182,212,0.25); padding: 18px 22px;"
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
                Generación gratuita de imágenes con IA vía extensión de Chrome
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
                Extensión conectada y activa
              </div>

              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">
                {{ flowBridgeQueue }} tarea(s) en cola
                <span style="margin: 0 6px; opacity: 0.4;">·</span>

                Selecciona <strong>Google Flow Bridge</strong> como proveedor de imágenes para
                usarla
              </div>
            } @else {
              <div style="font-size: 0.87rem; font-weight: 600; color: #ef4444;">
                Extensión no detectada
              </div>

              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 2px;">
                Instala la extensión y abre
                <a
                  href="https://labs.google/fx/tools/flow"
                  target="_blank"
                  style="color: #06b6d4; text-decoration: underline;"
                  >Google Flow</a
                >
                en una pestaña de Chrome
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
            Verificar
          </button>
        </div>

        <!-- Ruta de la extensión -->
        <div
          style="font-size: 0.76rem; color: var(--text-muted); background: rgba(255,255,255,0.04); border-radius: 6px; padding: 8px 12px; font-family: monospace; border: 1px solid var(--border); display: flex; align-items: center; gap: 6px;"
        >
          <lucide-icon [img]="FolderOpenIcon" size="13" style="flex-shrink:0;"></lucide-icon>
          <span style="opacity:0.5;">Carpeta de la extensión:</span>
          &nbsp;tools/chrome-extension/
        </div>
      </div>

      <!-- Proveedores por Defecto -->
      <div class="card" style="margin-bottom: 24px;">
        <h3
          style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: var(--accent-1); border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="CpuIcon" size="20"></lucide-icon>
          Selección de proveedores predeterminados
        </h3>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px;"
        >
          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Proveedor LLM (Redacción)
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

            @if (config.LLM_PROVIDER === 'openrouter') {
              <div style="margin-top: 10px;">
                <label
                  style="display: flex; align-items: center; gap: 6px; font-size: 0.78rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 4px;"
                >
                  Modelo de OpenRouter Predeterminado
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
                  <option value="custom">Otro modelo personalizado...</option>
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
              Proveedor TTS (Voz / Audio)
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
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Proveedor Img/Video B-Roll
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
          </div>
        </div>
      </div>

      <!-- Llaves de APIs (API Keys) -->
      <div class="card" style="margin-bottom: 24px;">
        <h3
          style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: #38bdf8; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="KeyIcon" size="20"></lucide-icon>
          Llaves de API (Claves Secretas)
        </h3>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Gemini API Key
              <button
                type="button"
                (click)="openHelp('gemini')"
                data-tooltip="Paso a paso para obtener Gemini API Key"
                style="background: rgba(66,133,244,0.12); border: 1px solid rgba(66,133,244,0.3); color: #4285f4; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.GEMINI_API_KEY"
                placeholder="AIzaSy..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('gemini', config.GEMINI_API_KEY)"
                [disabled]="testingKey()['gemini']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['gemini'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #38bdf8;"
                ></lucide-icon>
                {{ testingKey()['gemini'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              OpenAI API Key
              <button
                type="button"
                (click)="openHelp('openai')"
                data-tooltip="Paso a paso para obtener OpenAI API Key"
                style="background: rgba(16,163,127,0.12); border: 1px solid rgba(16,163,127,0.3); color: #10a37f; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.OPENAI_API_KEY"
                placeholder="sk-..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('openai', config.OPENAI_API_KEY)"
                [disabled]="testingKey()['openai']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['openai'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #10a37f;"
                ></lucide-icon>

                {{ testingKey()['openai'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              OpenRouter API Key
              <button
                type="button"
                (click)="openHelp('openrouter')"
                style="background: rgba(99,102,241,0.12); border: 1px solid rgba(99,102,241,0.3); color: #818cf8; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
                data-tooltip="Paso a paso para obtener OpenRouter API Key"
              >
                ?
              </button>
            </label>

            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.OPEN_ROUTER_API_KEY"
                placeholder="sk-or-..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('openrouter', config.OPEN_ROUTER_API_KEY)"
                [disabled]="testingKey()['openrouter']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['openrouter'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #818cf8;"
                ></lucide-icon>

                {{ testingKey()['openrouter'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              ElevenLabs API Key
              <button
                type="button"
                (click)="openHelp('elevenlabs')"
                data-tooltip="Paso a paso para obtener ElevenLabs API Key"
                style="background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.3); color: #f59e0b; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.ELEVENLABS_API_KEY"
                placeholder="..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('elevenlabs', config.ELEVENLABS_API_KEY)"
                [disabled]="testingKey()['elevenlabs']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['elevenlabs'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #f59e0b;"
                ></lucide-icon>

                {{ testingKey()['elevenlabs'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Pexels API Key
              <button
                type="button"
                (click)="openHelp('pexels')"
                data-tooltip="Paso a paso para obtener Pexels API Key"
                style="background: rgba(5,150,105,0.12); border: 1px solid rgba(5,150,105,0.3); color: #10b981; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>

            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.PEXELS_API_KEY"
                placeholder="..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('pexels', config.PEXELS_API_KEY)"
                [disabled]="testingKey()['pexels']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['pexels'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #10b981;"
                ></lucide-icon>

                {{ testingKey()['pexels'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Pixabay API Key
              <button
                type="button"
                (click)="openHelp('pixabay')"
                data-tooltip="Paso a paso para obtener Pixabay API Key"
                style="background: rgba(2,132,199,0.12); border: 1px solid rgba(2,132,199,0.3); color: #38bdf8; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>
            <div style="display: flex; gap: 8px;">
              <input
                type="password"
                class="form-input"
                [(ngModel)]="config.PIXABAY_API_KEY"
                placeholder="..."
                style="flex: 1;"
              />

              <button
                type="button"
                class="btn-secondary"
                (click)="testKey('pixabay', config.PIXABAY_API_KEY)"
                [disabled]="testingKey()['pixabay']"
                style="font-size: 0.78rem; padding: 6px 12px; white-space: nowrap; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon
                  [img]="testingKey()['pixabay'] ? RefreshCwIcon : ZapIcon"
                  size="14"
                  style="color: #38bdf8;"
                ></lucide-icon>

                {{ testingKey()['pixabay'] ? 'Probando...' : 'Probar' }}
              </button>
            </div>
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Unsplash API Key
              <button
                type="button"
                (click)="openHelp('unsplash')"
                data-tooltip="Paso a paso para obtener Unsplash Access Key"
                style="background: rgba(156,163,175,0.12); border: 1px solid rgba(156,163,175,0.3); color: #9ca3af; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.UNSPLASH_API_KEY"
              placeholder="..."
            />
          </div>

          <div>
            <label
              style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
            >
              Freesound API Key
              <button
                type="button"
                (click)="openHelp('freesound')"
                data-tooltip="Paso a paso para obtener Freesound API Key"
                style="background: rgba(217,119,6,0.12); border: 1px solid rgba(217,119,6,0.3); color: #f59e0b; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
              >
                ?
              </button>
            </label>
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.FREESOUND_API_KEY"
              placeholder="..."
            />
          </div>
        </div>
      </div>

      <!-- Ajustes de Render & Video -->
      <div class="card" style="margin-bottom: 24px;">
        <h3
          style="font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px; margin: 0 0 16px 0; color: #a855f7; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <lucide-icon [img]="SlidersIcon" size="20"></lucide-icon>
          Parámetros de Video & Render por Defecto
        </h3>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;"
        >
          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Ancho (px)</label
            >
            <input type="number" class="form-input" [(ngModel)]="config.VIDEO_WIDTH" />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Alto (px)</label
            >
            <input type="number" class="form-input" [(ngModel)]="config.VIDEO_HEIGHT" />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >FPS Video</label
            >
            <input type="number" class="form-input" [(ngModel)]="config.VIDEO_FPS" />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Duración Objetivo (s)</label
            >
            <input
              type="number"
              class="form-input"
              [(ngModel)]="config.DEFAULT_TARGET_DURATION_SECONDS"
            />
          </div>
        </div>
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
  SettingsIcon = Settings;
  SaveIcon = Save;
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
  ) {}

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

  testKey(provider: string, key?: string) {
    this.testingKey.update((map) => ({ ...map, [provider]: true }));
    this.http.post<any>('/api/settings/test-key', { provider, key }).subscribe({
      next: (res) => {
        this.testingKey.update((map) => ({ ...map, [provider]: false }));
        if (res.success) {
          this.toast.success(res.message);
        } else {
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.testingKey.update((map) => ({ ...map, [provider]: false }));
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
