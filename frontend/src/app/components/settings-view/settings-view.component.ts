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
} from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-settings-view',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div style="margin-top: 24px; max-width: 900px; margin-left: auto; margin-right: auto;">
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
          <span style="font-size: 0.82rem; color: var(--text-muted); font-family: monospace;"
            >Redirect URI:
            {{
              config.YOUTUBE_REDIRECT_URI || 'http://localhost:3030/api/publish/youtube/callback'
            }}</span
          >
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
            (click)="showFlowHelp.set(true)"
            class="btn-secondary"
            style="display: flex; align-items: center; gap: 6px; font-size: 0.8rem; padding: 6px 12px; border-radius: 8px; white-space: nowrap;"
          >
            <lucide-icon [img]="HelpCircleIcon" size="14"></lucide-icon>
            Cómo instalar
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
          Selección de Proveedores Activos
        </h3>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px;"
        >
          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Proveedor LLM (Redacción)</label
            >
            <select class="form-select" [(ngModel)]="config.LLM_PROVIDER">
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI (ChatGPT)</option>
              <option value="openrouter">OpenRouter</option>
            </select>
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Proveedor TTS (Voz / Audio)</label
            >
            <select class="form-select" [(ngModel)]="config.TTS_PROVIDER">
              <option value="gemini">Google Gemini Live TTS</option>
              <option value="elevenlabs">ElevenLabs</option>
              <option value="openai">OpenAI Speech</option>
            </select>
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Proveedor Img/Video B-Roll</label
            >
            <select class="form-select" [(ngModel)]="config.IMAGE_PROVIDER">
              <option value="pexels">Pexels Stock</option>
              <option value="pixabay">Pixabay Stock</option>
              <option value="gemini">Gemini Image (Generativo)</option>
              <option value="google-flow">Google Flow Bridge (Chrome Ext)</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Modal de ayuda de instalación -->
      @if (showFlowHelp()) {
        <div class="modal-overlay" (click)="showFlowHelp.set(false)" style="z-index: 99999;">
          <div
            class="card"
            style="width: 100%; max-width: 620px; background: var(--bg-card); border: 1px solid rgba(6,182,212,0.3); border-radius: 16px; padding: 28px; box-shadow: 0 20px 60px rgba(0,0,0,0.7); max-height: 90vh; overflow-y: auto;"
            (click)="$event.stopPropagation()"
          >
            <!-- Header modal -->
            <div
              style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; padding-bottom: 14px; border-bottom: 1px solid var(--border);"
            >
              <h3
                style="margin:0; font-size: 1.15rem; background: linear-gradient(135deg, #06b6d4, #a855f7); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-family: var(--font-display);"
              >
                🔌 Instalar Google Flow Bridge
              </h3>
              <button
                (click)="showFlowHelp.set(false)"
                class="btn-secondary"
                style="padding: 6px; border-radius: 50%;"
              >
                ✕
              </button>
            </div>

            <!-- Intro -->
            <p
              style="font-size: 0.87rem; color: var(--text-secondary); margin: 0 0 20px 0; line-height: 1.6;"
            >
              La extensión de Chrome actúa como puente entre Short-IA y Google Flow, permitiendo
              generar imágenes con los modelos de Google de forma gratuita. Sigue estos pasos para
              instalarla:
            </p>

            <!-- Pasos -->
            <div style="display: flex; flex-direction: column; gap: 14px;">
              <!-- Paso 1 -->
              <div style="display: flex; gap: 14px; align-items: flex-start;">
                <div
                  style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;"
                >
                  1
                </div>

                <div>
                  <div
                    style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                  >
                    Abre Chrome y navega a las extensiones
                  </div>

                  <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
                    En la barra de direcciones escribe:
                  </div>

                  <code
                    style="display: inline-block; margin-top: 6px; background: rgba(255,255,255,0.08); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; font-size: 0.83rem; color: #06b6d4;"
                    >chrome://extensions</code
                  >
                </div>
              </div>

              <!-- Paso 2 -->
              <div style="display: flex; gap: 14px; align-items: flex-start;">
                <div
                  style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;"
                >
                  2
                </div>
                <div>
                  <div
                    style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                  >
                    Activa el Modo Desarrollador
                  </div>

                  <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
                    En la esquina superior derecha verás un toggle — actívalo. Aparecerán tres
                    botones nuevos en la parte superior.
                  </div>
                </div>
              </div>

              <!-- Paso 3 -->
              <div style="display: flex; gap: 14px; align-items: flex-start;">
                <div
                  style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;"
                >
                  3
                </div>
                <div>
                  <div
                    style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                  >
                    Clic en "Cargar extensión sin empaquetar"
                  </div>
                  <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
                    Se abrirá un selector de carpetas. Navega hasta la carpeta del proyecto y
                    selecciona:
                  </div>
                  <code
                    style="display: inline-block; margin-top: 6px; background: rgba(255,255,255,0.08); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; font-size: 0.83rem; color: #06b6d4;"
                    >short-ia/tools/chrome-extension/</code
                  >
                </div>
              </div>

              <!-- Paso 4 -->
              <div style="display: flex; gap: 14px; align-items: flex-start;">
                <div
                  style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;"
                >
                  4
                </div>
                <div>
                  <div
                    style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                  >
                    Verifica que la extensión esté instalada
                  </div>
                  <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
                    Debe aparecer
                    <strong style="color: var(--text-primary);">"Short-IA Flow Bridge"</strong> en
                    la lista de extensiones con estado activo.
                  </div>
                </div>
              </div>

              <!-- Paso 5 -->
              <div style="display: flex; gap: 14px; align-items: flex-start;">
                <div
                  style="background: linear-gradient(135deg, #22c55e, #16a34a); color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;"
                >
                  5
                </div>
                <div>
                  <div
                    style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                  >
                    Abre Google Flow en una pestaña
                  </div>
                  <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
                    Navega a Google Flow — la extensión se activa automáticamente y verás el overlay
                    morado <strong style="color: #a855f7;">"Short-IA Bridge"</strong> en la esquina
                    inferior derecha de la pantalla.
                  </div>
                  <a
                    href="https://labs.google/fx/tools/flow"
                    target="_blank"
                    style="display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 0.82rem; color: #06b6d4; text-decoration: none; border: 1px solid rgba(6,182,212,0.3); border-radius: 6px; padding: 5px 12px; background: rgba(6,182,212,0.08);"
                    >Abrir Google Flow
                    <lucide-icon [img]="ExternalLinkIcon" size="12"></lucide-icon>
                  </a>
                </div>
              </div>
            </div>

            <!-- Nota sobre Short-IA -->
            <div
              style="margin-top: 20px; padding: 12px 16px; background: rgba(168,85,247,0.08); border: 1px solid rgba(168,85,247,0.2); border-radius: 10px; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.6; display: flex; align-items: flex-start; gap: 8px;"
            >
              <lucide-icon
                [img]="LightbulbIcon"
                size="15"
                style="color: #a855f7; flex-shrink: 0; margin-top: 2px;"
              ></lucide-icon>
              <span
                ><strong style="color: var(--text-primary);">Importante:</strong> La extensión
                requiere que el servidor de Short-IA esté corriendo en el puerto 3030. Una vez
                instalada, selecciona
                <strong style="color: var(--text-primary);">"Google Flow Bridge"</strong> como
                proveedor de imágenes al crear un video.
              </span>
            </div>

            <!-- Footer -->
            <div style="margin-top: 20px; display: flex; justify-content: flex-end; gap: 10px;">
              <button
                (click)="checkFlowBridge()"
                class="btn-secondary"
                style="font-size: 0.85rem; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="RefreshCwIcon" size="13"></lucide-icon>
                Verificar conexión
              </button>
              <button
                (click)="showFlowHelp.set(false)"
                class="btn-primary"
                style="font-size: 0.85rem; width: auto; margin: 0;"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      }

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
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Gemini API Key</label
            >
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.GEMINI_API_KEY"
              placeholder="AIzaSy..."
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >OpenAI API Key</label
            >
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.OPENAI_API_KEY"
              placeholder="sk-..."
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >OpenRouter API Key</label
            >
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.OPEN_ROUTER_API_KEY"
              placeholder="sk-or-..."
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >ElevenLabs API Key</label
            >
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.ELEVENLABS_API_KEY"
              placeholder="..."
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Pexels API Key</label
            >
            <input
              type="password"
              class="form-input"
              [(ngModel)]="config.PEXELS_API_KEY"
              placeholder="..."
            />
          </div>

          <div>
            <label
              style="display: block; font-size: 0.82rem; color: var(--text-secondary); font-weight: 600; margin-bottom: 6px;"
              >Freesound API Key</label
            >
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

  config: any = {};
  saving = signal(false);
  youtubeConnected = signal(false);
  youtubeStatusText = signal('Comprobando...');

  serverOnline = signal(false);
  activeLlmProvider = signal('GEMINI');
  activeTtsProvider = signal('GEMINI');

  flowBridgeOnline = signal(false);
  flowBridgeQueue = 0;
  showFlowHelp = signal(false);

  constructor(
    private jobService: JobService,
    private toast: ToastService,
    private http: HttpClient,
  ) {}

  private flowBridgeInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    this.loadSettings();
    this.checkYoutube();
    this.checkServerHealth();
    this.checkFlowBridge();
    // Polling automático cada 5 segundos para actualizar estado de la extensión
    this.flowBridgeInterval = setInterval(() => this.checkFlowBridge(), 5000);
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
