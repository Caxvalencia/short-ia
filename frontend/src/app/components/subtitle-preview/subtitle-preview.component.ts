import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, Input, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
        background: rgba(15, 15, 26, 0.7);
        border: 1px solid rgba(168, 85, 247, 0.25);
        border-radius: var(--radius-sm);
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.3);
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
        color: #a855f7;
      }

      .live-badge {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background-color: #22c55e;
        box-shadow: 0 0 8px #22c55e;
        animation: pulse-badge 1.5s infinite;
      }

      @keyframes pulse-badge {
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
        background: rgba(168, 85, 247, 0.12);
        border: 1px solid rgba(168, 85, 247, 0.3);
        color: #d8b4fe;
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 0.7rem;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 4px;
        transition: all 0.2s ease;
      }

      .cycle-btn:hover {
        background: rgba(168, 85, 247, 0.25);
        color: #ffffff;
      }

      .video-screen {
        position: relative;
        width: 100%;
        height: 180px;
        background: #09090e;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .video-bg-layer {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 50% 40%, #1e1b4b 0%, #09090e 80%);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .video-gradient-overlay {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.6) 100%);
      }

      .mock-speaker-avatar {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        opacity: 0.25;
      }

      .avatar-circle {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: linear-gradient(135deg, #a855f7, #06b6d4);
      }

      .sound-wave {
        display: flex;
        align-items: center;
        gap: 3px;
        height: 14px;
      }

      .sound-wave .bar {
        width: 3px;
        background: #a855f7;
        border-radius: 2px;
        animation: sound-bounce 1s infinite ease-in-out alternate;
      }

      .sound-wave .bar-1 {
        height: 60%;
        animation-delay: 0.1s;
      }
      .sound-wave .bar-2 {
        height: 100%;
        animation-delay: 0.3s;
      }
      .sound-wave .bar-3 {
        height: 40%;
        animation-delay: 0.5s;
      }

      @keyframes sound-bounce {
        0% {
          transform: scaleY(0.4);
        }
        100% {
          transform: scaleY(1);
        }
      }

      .subtitle-position-wrapper {
        position: absolute;
        left: 10px;
        right: 10px;
        display: flex;
        justify-content: center;
        align-items: center;
        pointer-events: none;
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

      .subtitle-box {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px 8px;
        text-align: center;
        padding: 4px 12px;
        background: rgba(0, 0, 0, 0.45);
        border-radius: 6px;
        backdrop-filter: blur(4px);
        max-width: 92%;
      }

      .subtitle-word {
        font-weight: 900;
        line-height: 1.15;
        letter-spacing: 0.02em;
        transition:
          color 0.15s ease,
          transform 0.15s ease;
        -webkit-text-stroke: 1px rgba(0, 0, 0, 0.9);
        text-shadow:
          0 2px 4px rgba(0, 0, 0, 0.9),
          1px 1px 0 #000,
          -1px -1px 0 #000,
          1px -1px 0 #000,
          -1px 1px 0 #000;
        display: inline-block;
      }

      .sample-text-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(255, 255, 255, 0.03);
        padding: 6px 10px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.06);
      }

      .sample-label {
        font-size: 0.72rem;
        color: var(--text-muted);
        white-space: nowrap;
      }

      .sample-input {
        background: transparent;
        border: none;
        color: var(--text-primary);
        font-size: 0.75rem;
        width: 100%;
        outline: none;
      }

      .sample-input::placeholder {
        color: rgba(255, 255, 255, 0.25);
      }
    `,
  ],
})
export class SubtitlePreviewComponent implements OnInit, OnDestroy {
  i18n = inject(I18nService);

  @Input() font: string = 'Arial Black';
  @Input() size: number | string = 120;
  @Input() position: string = 'center';
  @Input() primaryColor: string = '#FFFFFF';
  @Input() activeColor: string = '#00FF00';
  @Input() wordsPerBlock: number | string = 3;
  @Input() uppercase: boolean = false;

  readonly PlayIcon = Play;
  readonly PauseIcon = Pause;
  readonly RefreshIcon = RefreshCw;

  sampleText: string = 'Genera videos virales con subtítulos animados';
  wordsList: string[] = [];
  currentBlockWords: string[] = [];
  activeWordIndex: number = 0;
  isPlaying: boolean = true;

  private animationInterval: any = null;
  private cdr = inject(ChangeDetectorRef);

  get fontFamily(): string {
    return this.font || 'Arial Black';
  }

  get calculatedFontSize(): number {
    const numericSize = typeof this.size === 'string' ? parseInt(this.size, 10) || 120 : this.size;
    // Scale font size down proportionally for preview screen height (180px)
    return Math.max(14, Math.min(26, Math.round(numericSize * 0.15)));
  }

  ngOnInit(): void {
    this.updateWords();
    this.startAnimation();
  }

  ngOnDestroy(): void {
    this.stopAnimation();
  }

  getPositionClass(): string {
    switch (this.position) {
      case 'top':
        return 'pos-top';
      case 'bottom':
        return 'pos-bottom';
      case 'center':
      default:
        return 'pos-center';
    }
  }

  onSampleTextChange(): void {
    this.updateWords();
  }

  private updateWords(): void {
    const raw = (this.sampleText || 'Vista previa de subtítulos').trim();
    this.wordsList = raw.split(/\s+/).filter((w) => w.length > 0);
    if (this.wordsList.length === 0) {
      this.wordsList = ['Subtítulos', 'de', 'ejemplo'];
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
