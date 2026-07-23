import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Check,
  Cpu,
  Key,
  LucideAngularModule,
  Music,
  Save,
  Settings,
  Sliders,
  Tv,
  Video,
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
export class SettingsViewComponent implements OnInit {
  SettingsIcon = Settings;
  SaveIcon = Save;
  YoutubeIcon = Youtube;
  CpuIcon = Cpu;
  KeyIcon = Key;
  SlidersIcon = Sliders;

  config: any = {};
  saving = signal(false);
  youtubeConnected = signal(false);
  youtubeStatusText = signal('Comprobando...');

  serverOnline = signal(false);
  activeLlmProvider = signal('GEMINI');
  activeTtsProvider = signal('GEMINI');

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ngOnInit() {
    this.loadSettings();
    this.checkYoutube();
    this.checkServerHealth();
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
}
