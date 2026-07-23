import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { Image, List, LucideAngularModule, Play, Settings, Video, Youtube } from 'lucide-angular';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <header class="header">
      <div class="header-inner">
        <a href="#" class="logo">
          <div class="logo-icon">
            <lucide-icon [img]="PlayIcon" size="18"></lucide-icon>
          </div>

          <div class="logo-text">Short<span class="logo-accent">IA</span></div>
        </a>

        <nav class="nav-pills">
          <button
            class="nav-pill"
            [class.active]="activeTab() === 'create'"
            (click)="selectTab('create')"
          >
            <lucide-icon
              [img]="VideoIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>
            Crear
          </button>

          <button
            class="nav-pill"
            [class.active]="activeTab() === 'gallery'"
            (click)="selectTab('gallery')"
          >
            <lucide-icon
              [img]="ImageIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>
            Galería
          </button>

          <button
            class="nav-pill"
            [class.active]="activeTab() === 'jobs'"
            (click)="selectTab('jobs')"
          >
            <lucide-icon
              [img]="ListIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>
            Mis Jobs
          </button>

          <button
            class="nav-pill"
            [class.active]="activeTab() === 'settings'"
            (click)="selectTab('settings')"
          >
            <lucide-icon
              [img]="SettingsIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>
            Configuración
          </button>
        </nav>

        <div style="display: flex; gap: 14px; align-items: center; margin-left: 16px;">
          <!-- YouTube Status -->
          <div
            class="header-status tooltip-bottom-left"
            style="cursor: pointer;"
            (click)="toggleYoutubeAuth()"
            data-tooltip="Haz clic para conectar tu canal de YouTube"
          >
            <span
              class="status-dot"
              [style.background]="youtubeConnected() ? '#22c55e' : '#ef4444'"
            ></span>
            <span class="status-text">{{ youtubeStatusText() }}</span>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      .header {
        position: sticky;
        top: 0;
        z-index: 100;
        background: rgba(5, 5, 8, 0.8);
        backdrop-filter: blur(20px);
        border-bottom: 1px solid var(--border);
      }
      .header-inner {
        max-width: 900px;
        margin: 0 auto;
        padding: 0 24px;
        height: 64px;
        display: flex;
        align-items: center;
        gap: 24px;
      }
      .logo {
        display: flex;
        align-items: center;
        gap: 10px;
        text-decoration: none;
      }
      .logo-icon {
        width: 36px;
        height: 36px;
        background: linear-gradient(135deg, var(--accent-1), var(--accent-2));
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        box-shadow: 0 0 20px rgba(168, 85, 247, 0.4);
      }
      .logo-icon lucide-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-left: 2px;
        fill: white;
      }
      .logo-text {
        font-family: var(--font-display);
        font-size: 1.2rem;
        font-weight: 700;
        color: var(--text-primary);
      }
      .logo-accent {
        color: var(--accent-1);
      }
      .nav-pills {
        display: flex;
        gap: 4px;
        margin-left: auto;
      }
      .nav-pill {
        padding: 6px 16px;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 500;
        color: var(--text-secondary);
        cursor: pointer;
        background: transparent;
        border: none;
        transition: all 0.2s;
      }
      .nav-pill:hover {
        color: var(--text-primary);
        background: var(--bg-card);
      }
      .nav-pill.active {
        background: rgba(168, 85, 247, 0.15);
        color: var(--accent-1);
      }
      .header-status {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--text-muted);
      }
      .status-dot.online {
        background: #22c55e;
        box-shadow: 0 0 8px rgba(34, 197, 94, 0.5);
      }
      .status-dot.error {
        background: #ef4444;
      }
      .status-text {
        font-size: 0.78rem;
        color: var(--text-muted);
      }
    `,
  ],
})
export class HeaderComponent implements OnInit, OnDestroy {
  PlayIcon = Play;
  VideoIcon = Video;
  ImageIcon = Image;
  ListIcon = List;
  YoutubeIcon = Youtube;
  SettingsIcon = Settings;

  activeTab = signal<'create' | 'gallery' | 'jobs' | 'settings'>('create');
  serverOnline = signal<boolean>(false);
  serverStatusText = signal<string>('Conectando...');
  youtubeConnected = signal<boolean>(false);
  youtubeStatusText = signal<string>('YouTube: Desconectado');

  @Output() tabChange = new EventEmitter<'create' | 'gallery' | 'jobs' | 'settings'>();

  private timer: any = null;

  constructor(private jobService: JobService) {}

  ngOnInit() {
    this.checkStatus();
    this.timer = setInterval(() => this.checkStatus(), 20000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  selectTab(tab: 'create' | 'gallery' | 'jobs' | 'settings') {
    this.activeTab.set(tab);
    this.tabChange.emit(tab);
  }

  checkStatus() {
    this.jobService.checkHealth().subscribe({
      next: (data) => {
        this.serverOnline.set(true);
        const provider = (data.providers?.llm || 'gemini').toUpperCase();
        this.serverStatusText.set(`Online · ${provider}`);
      },
      error: () => {
        this.serverOnline.set(false);
        this.serverStatusText.set('Sin conexión');
      },
    });

    this.jobService.getYoutubeAuthStatus().subscribe({
      next: (data) => {
        if (data.authenticated) {
          this.youtubeConnected.set(true);
          this.youtubeStatusText.set(`YouTube: ${data.channelName || 'Conectado'}`);
        } else {
          this.youtubeConnected.set(false);
          this.youtubeStatusText.set('YouTube: Desconectado');
        }
      },
      error: () => {
        this.youtubeConnected.set(false);
        this.youtubeStatusText.set('YouTube: Error');
      },
    });
  }

  toggleYoutubeAuth() {
    window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
  }
}
