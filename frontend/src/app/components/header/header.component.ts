import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  Film,
  Image,
  List,
  LucideAngularModule,
  Play,
  Settings,
  Sparkles,
  Video,
  Youtube,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink, RouterLinkActive],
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
          <a class="nav-pill" routerLink="/create" routerLinkActive="active">
            <lucide-icon
              [img]="VideoIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>

            {{ i18n.t('header.tabs.create') }}
          </a>

          <a class="nav-pill" routerLink="/gallery" routerLinkActive="active">
            <lucide-icon
              [img]="FilmIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>

            {{ i18n.t('header.tabs.gallery') }}
          </a>

          <a class="nav-pill" routerLink="/jobs" routerLinkActive="active">
            <lucide-icon
              [img]="ListIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>

            {{ i18n.t('header.tabs.jobs') }}
          </a>

          <a class="nav-pill" routerLink="/settings" routerLinkActive="active">
            <lucide-icon
              [img]="SettingsIcon"
              size="15"
              style="display: inline-block; vertical-align: middle; margin-right: 4px;"
            ></lucide-icon>

            {{ i18n.t('header.tabs.settings') }}
          </a>
        </nav>

        <div style="display: flex; align-items: center; gap: 12px;">
          <!-- YouTube Status -->
          <div
            class="youtube-status tooltip-bottom-left"
            [class.online]="youtubeConnected()"
            [class.error]="!youtubeConnected()"
            style="cursor: pointer;"
            (click)="toggleYoutubeAuth()"
            [attr.data-tooltip]="i18n.t('header.youtubeTooltip')"
          >
            <lucide-icon
              [img]="YoutubeIcon"
              size="18"
              strokeWidth="1"
              style="display: inline-block; vertical-align: middle;"
            ></lucide-icon>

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
        background: var(--bg-header);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border-bottom: 1px solid var(--border);
        transform: translateZ(0);
        transition:
          background 0.3s ease,
          border-color 0.3s ease;
      }

      .header-inner {
        max-width: 900px;
        margin: 0 auto;
        padding: 0 24px;
        height: 64px;
        display: flex;
        align-items: center;
        gap: 15px;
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
        margin: 0 auto;
      }
      .nav-pill {
        padding: 6px 16px;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 500;
        text-decoration: none;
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
      .youtube-status {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .youtube-status.online {
        color: #22c55e;
      }
      .youtube-status.error {
        color: #ef4444;
      }
      .status-text {
        font-size: 0.78rem;
      }
    `,
  ],
})
export class HeaderComponent implements OnInit, OnDestroy {
  PlayIcon = Play;
  VideoIcon = Video;
  ImageIcon = Image;
  FilmIcon = Film;
  ListIcon = List;
  YoutubeIcon = Youtube;
  SettingsIcon = Settings;
  SparklesIcon = Sparkles;

  @Output() openOnboarding = new EventEmitter<void>();

  activeTab = signal<'create' | 'gallery' | 'jobs' | 'settings'>('create');
  serverOnline = signal<boolean>(false);
  serverStatusText = signal<string>('Conectando...');
  youtubeConnected = signal<boolean>(false);
  youtubeStatusText = signal<string>('YouTube: Desconectado');

  @Output() tabChange = new EventEmitter<'create' | 'gallery' | 'jobs' | 'settings'>();

  private timer: any = null;

  constructor(
    private jobService: JobService,
    public i18n: I18nService,
  ) {}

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
        this.serverStatusText.set(this.i18n.t('header.serverOffline'));
      },
    });

    this.jobService.getYoutubeAuthStatus().subscribe({
      next: (data) => {
        if (data.authenticated) {
          this.youtubeConnected.set(true);
          this.youtubeStatusText.set(
            `${data.channelName || this.i18n.t('header.youtubeConnected')}`,
          );
        } else {
          this.youtubeConnected.set(false);
          this.youtubeStatusText.set(this.i18n.t('header.youtubeDisconnected'));
        }
      },
      error: () => {
        this.youtubeConnected.set(false);
        this.youtubeStatusText.set(this.i18n.t('header.youtubeError'));
      },
    });
  }

  toggleYoutubeAuth() {
    window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
  }
}
