import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SubtitlePosition } from '@short-ia/shared';
import { LucideAngularModule, Pause, Play, RefreshCw } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-subtitle-preview',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="subtitle-preview-container">
      <div class="preview-header">
        <div class="preview-title">
          <span class="live-badge"></span> {{ i18n.t('subtitlePreview.livePreview') }}
        </div>
        <div class="preview-actions">
          <button
            type="button"
            class="cycle-btn"
            (click)="toggleAnimation()"
            [title]="
              isPlaying ? i18n.t('subtitlePreview.pause') : i18n.t('subtitlePreview.animate')
            "
          >
            <lucide-icon [img]="isPlaying ? PauseIcon : PlayIcon" size="13"></lucide-icon>
            {{ isPlaying ? i18n.t('subtitlePreview.pause') : i18n.t('subtitlePreview.animate') }}
          </button>
        </div>
      </div>

      <!-- Simulator Mock Video Screen -->
      <div class="video-screen">
        <!-- Background Grid & Gradient to simulate video frame -->
        <div class="video-bg-layer">
          <div class="video-gradient-overlay"></div>
          <div class="mock-speaker-avatar">
            <div class="avatar-circle"></div>
            <div class="sound-wave">
              <span class="bar bar-1"></span>
              <span class="bar bar-2"></span>
              <span class="bar bar-3"></span>
            </div>
          </div>
        </div>

        <!-- Subtitle Container Positioned according to position setting -->
        <div class="subtitle-position-wrapper" [ngClass]="getPositionClass()">
          <div class="subtitle-box" [style.font-family]="fontFamily">
            <span
              *ngFor="let word of currentBlockWords; let i = index"
              class="subtitle-word"
              [style.color]="i === activeWordIndex ? activeColor : primaryColor"
              [style.font-size.px]="calculatedFontSize"
              [style.text-transform]="uppercase ? 'uppercase' : 'none'"
            >
              {{ word }}
            </span>
          </div>
        </div>
      </div>

      <!-- Quick sample text switcher -->
      <div class="sample-text-bar">
        <span class="sample-label">{{ i18n.t('subtitlePreview.sampleLabel') }}</span>
        <input
          type="text"
          class="sample-input"
          [(ngModel)]="sampleText"
          (ngModelChange)="onSampleTextChange()"
          [placeholder]="i18n.t('subtitlePreview.samplePlaceholder')"
        />
      </div>
    </div>
  `,
  styles: [
    `
      .subtitle-preview-container {
        background: transparent;
        border: 1px solid rgba(168, 85, 247, 0.25);
        border-radius: var(--radius-sm);
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .preview-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 0.75rem;
        font-weight: 700;
        color: var(--text-secondary);
        letter-spacing: 0.04em;
      }

      .preview-title {
        display: flex;
        align-items: center;
        gap: 6px;
        text-transform: uppercase;
      }

      .live-badge {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: #22c55e;
        box-shadow: 0 0 8px #22c55e;
        animation: pulse-live 1.8s infinite;
      }

      @keyframes pulse-live {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.4;
          transform: scale(0.85);
        }
      }

      .cycle-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: var(--text-secondary);
        font-size: 0.72rem;
        padding: 3px 8px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .cycle-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }

      /* Mock Video Screen (16:9 aspect scaled down for compact widget) */
      .video-screen {
        position: relative;
        width: 100%;
        height: 180px;
        background-color: #0d0d15;
        border-radius: var(--radius-sm);
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid rgba(255, 255, 255, 0.06);
        box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.8);
      }

      .video-bg-layer {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background-image:
          linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
        background-size: 16px 16px;
      }

      .video-gradient-overlay {
        position: absolute;
        inset: 0;
        background: radial-gradient(
          circle at center,
          rgba(168, 85, 247, 0.12) 0%,
          rgba(13, 13, 21, 0.95) 75%
        );
      }

      .mock-speaker-avatar {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        opacity: 0.3;
      }

      .avatar-circle {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: linear-gradient(135deg, #a855f7, #6366f1);
      }

      .sound-wave {
        display: flex;
        gap: 3px;
        height: 12px;
        align-items: center;
      }

      .sound-wave .bar {
        width: 2px;
        background: #a855f7;
        border-radius: 1px;
        animation: wave 1.2s infinite ease-in-out;
      }

      .sound-wave .bar-1 {
        height: 6px;
        animation-delay: 0.1s;
      }
      .sound-wave .bar-2 {
        height: 12px;
        animation-delay: 0.3s;
      }
      .sound-wave .bar-3 {
        height: 8px;
        animation-delay: 0.2s;
      }

      @keyframes wave {
        0%,
        100% {
          transform: scaleY(0.4);
        }
        50% {
          transform: scaleY(1);
        }
      }

      /* Position Wrappers */
      .subtitle-position-wrapper {
        position: absolute;
        left: 0;
        right: 0;
        padding: 0 16px;
        display: flex;
        justify-content: center;
        pointer-events: none;
        z-index: 10;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }

      .pos-top {
        top: 15px;
      }

      .pos-center {
        top: 50%;
        transform: translateY(-50%);
      }

      .pos-bottom {
        bottom: 15px;
      }

      /* Subtitle Box & Typography */
      .subtitle-box {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: center;
        align-items: center;
        text-align: center;
        max-width: 90%;
      }

      .subtitle-word {
        font-weight: 900;
        line-height: 1.15;
        letter-spacing: -0.01em;
        text-shadow:
          -2px -2px 0 #000,
          2px -2px 0 #000,
          -2px 2px 0 #000,
          2px 2px 0 #000,
          0px 3px 6px rgba(0, 0, 0, 0.9);
        transition:
          color 0.15s ease,
          transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
        display: inline-block;
      }

      /* Sample text switcher bar */
      .sample-text-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(0, 0, 0, 0.25);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 4px;
        padding: 4px 8px;
      }

      .sample-label {
        font-size: 0.72rem;
        color: var(--text-muted);
        white-space: nowrap;
      }

      .sample-input {
        flex: 1;
        background: transparent;
        border: none;
        color: var(--text-primary);
        font-size: 0.75rem;
        outline: none;
        padding: 2px 0;
      }

      .sample-input:focus {
        color: #ffffff;
      }
    `,
  ],
})
export class SubtitlePreviewComponent implements OnInit, OnDestroy {
  i18n = inject(I18nService);

  @Input() font: string = 'Arial Black';
  @Input() size: number | string = 120;
  @Input() position: SubtitlePosition | string = SubtitlePosition.CENTER;
  @Input() primaryColor: string = '#FFFFFF';
  @Input() activeColor: string = '#00FF00';
  @Input() wordsPerBlock: number | string = 3;
  @Input() uppercase: boolean = false;

  readonly PlayIcon = Play;
  readonly PauseIcon = Pause;
  readonly RefreshIcon = RefreshCw;

  sampleText: string = '';
  private userEditedSample: boolean = false;
  wordsList: string[] = [];
  currentBlockWords: string[] = [];
  activeWordIndex: number = 0;
  isPlaying: boolean = true;

  private animationInterval: any = null;
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    effect(() => {
      // Reaccionar dinámicamente si cambia el idioma seleccionado
      this.i18n.currentLanguage();
      if (!this.userEditedSample) {
        this.sampleText = this.i18n.t('subtitlePreview.sampleDefault');
        this.updateWords();
      }
    });
  }

  get fontFamily(): string {
    return this.font || 'Arial Black';
  }

  get calculatedFontSize(): number {
    const numericSize = typeof this.size === 'string' ? parseInt(this.size, 10) || 120 : this.size;
    // Scale font size down proportionally for preview screen height (180px)
    return Math.max(14, Math.min(26, Math.round(numericSize * 0.15)));
  }

  ngOnInit(): void {
    if (!this.sampleText) {
      this.sampleText = this.i18n.t('subtitlePreview.sampleDefault');
    }

    this.updateWords();
    this.startAnimation();
  }

  ngOnDestroy(): void {
    this.stopAnimation();
  }

  getPositionClass(): string {
    switch (this.position) {
      case SubtitlePosition.TOP:
        return 'pos-top';
      case SubtitlePosition.BOTTOM:
        return 'pos-bottom';
      case SubtitlePosition.CENTER:
      default:
        return 'pos-center';
    }
  }

  onSampleTextChange(): void {
    this.userEditedSample = true;
    this.updateWords();
  }

  private updateWords(): void {
    const defaultText = this.i18n.t('subtitlePreview.sampleDefault');
    const raw = (this.sampleText || defaultText).trim();
    this.wordsList = raw.split(/\s+/).filter((w) => w.length > 0);

    if (this.wordsList.length === 0) {
      this.wordsList = defaultText.split(/\s+/);
    }

    const maxWords = Math.max(
      1,
      typeof this.wordsPerBlock === 'string'
        ? parseInt(this.wordsPerBlock, 10) || 3
        : this.wordsPerBlock,
    );
    this.currentBlockWords = this.wordsList.slice(0, maxWords);
    this.activeWordIndex = 0;
  }

  toggleAnimation(): void {
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      this.startAnimation();
    } else {
      this.stopAnimation();
    }
  }

  private startAnimation(): void {
    this.stopAnimation();
    this.animationInterval = setInterval(() => {
      if (!this.wordsList.length) return;

      const maxWords = Math.max(
        1,
        typeof this.wordsPerBlock === 'string'
          ? parseInt(this.wordsPerBlock, 10) || 3
          : this.wordsPerBlock,
      );

      this.activeWordIndex++;

      if (this.activeWordIndex >= this.currentBlockWords.length) {
        // Move to next block or loop
        this.activeWordIndex = 0;
      }
      this.cdr.markForCheck();
    }, 450);
  }

  private stopAnimation(): void {
    if (this.animationInterval) {
      clearInterval(this.animationInterval);
      this.animationInterval = null;
    }
  }
}
