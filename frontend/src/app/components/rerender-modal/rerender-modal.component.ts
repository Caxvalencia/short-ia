import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Film, LucideAngularModule, Mic, Music, Play, RefreshCw, Type, X } from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-rerender-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div class="modal-overlay" (click)="close()">
        <div
          class="modal-card card"
          style="width: 100%; max-width: 620px; max-height: 90vh; overflow-y: auto; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.2rem; background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0; display: flex; align-items: center; gap: 8px;"
            >
              <lucide-icon [img]="FilmIcon" size="20" style="color: #a855f7;"></lucide-icon>
              Re-render del Video
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <p
            style="color: var(--text-secondary); font-size: 0.875rem; margin: 0 0 20px; padding: 10px 12px; background: rgba(168,85,247,0.08); border: 1px solid rgba(168,85,247,0.2); border-radius: 8px;"
          >
            Vuelve a generar el video final aplicando nuevas opciones de música de fondo y
            subtítulos, sin necesidad de regenerar el audio ni el B-roll.
          </p>

          <!-- Música de fondo -->
          <div style="margin-bottom: 20px;">
            <div
              style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon [img]="MusicIcon" size="14"></lucide-icon> Música de Fondo
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Modo</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmMode"
                  name="bgmMode"
                  (change)="onBgmModeChange()"
                >
                  <option value="none">Sin música</option>
                  <option value="tone">Por tono automático</option>
                  <option value="freesound">Freesound API</option>
                  <option value="random">Aleatoria (local)</option>
                  <option value="specific">Pista específica</option>
                </select>
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Pista / Búsqueda</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmTrack"
                  name="bgmTrack"
                  [disabled]="bgmMode === 'none' || bgmMode === 'tone' || bgmMode === 'random'"
                >
                  <option value="">Auto</option>
                  @for (track of bgmTracks; track track) {
                    <option [value]="track">{{ track }}</option>
                  }
                  @if (bgmMode === 'freesound') {
                    <option value="Chill Lofi">Chill Lofi</option>
                    <option value="Dark Ambient">Dark Ambient</option>
                    <option value="Upbeat Pop">Upbeat Pop</option>
                    <option value="Epic Cinematic">Epic Cinematic</option>
                    <option value="Acoustic Folk">Acoustic Folk</option>
                    <option value="inspiring cinematic">Inspiring Cinematic</option>
                  }
                </select>
              </div>
            </div>
            <div style="margin-top: 10px;">
              <label class="form-label" style="font-size: 0.78rem;"
                >Volumen de música: {{ bgmVolume.toFixed(2) }}</label
              >
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                [(ngModel)]="bgmVolume"
                name="bgmVolume"
                style="width: 100%; accent-color: var(--accent-1);"
              />
            </div>
          </div>

          <div style="border-top: 1px solid var(--border); margin-bottom: 20px;"></div>

          <!-- Subtítulos -->
          <div style="margin-bottom: 20px;">
            <div
              style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon [img]="TypeIcon" size="14"></lucide-icon> Subtítulos
            </div>
            <div
              style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 10px;"
            >
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Fuente</label>
                <select class="form-select" [(ngModel)]="subFont" name="subFont">
                  <option value="Arial Black">Arial Black</option>
                  <option value="Impact">Impact</option>
                  <option value="Courier New">Courier New</option>
                  <option value="Trebuchet MS">Trebuchet MS</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Verdana">Verdana</option>
                  <option value="Helvetica">Helvetica</option>
                </select>
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Tamaño</label>
                <select class="form-select" [(ngModel)]="subSize" name="subSize">
                  <option value="60">Muy Pequeño (60)</option>
                  <option value="80">Pequeño (80)</option>
                  <option value="100">Normal (100)</option>
                  <option value="120">Mediano (120)</option>
                  <option value="150">Grande (150)</option>
                  <option value="180">Extra Grande (180)</option>
                  <option value="200">Muy Grande (200)</option>
                  <option value="240">Gigante (240)</option>
                  <option value="280">Súper Gigante (280)</option>
                </select>
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Posición</label>
                <select class="form-select" [(ngModel)]="subPosition" name="subPosition">
                  <option value="bottom">Abajo</option>
                  <option value="center">Centro</option>
                  <option value="top">Arriba</option>
                </select>
              </div>
            </div>
            <div
              style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 10px;"
            >
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Color base</label>
                <input
                  type="color"
                  class="form-input"
                  [(ngModel)]="subPrimaryColor"
                  name="subPrimaryColor"
                  style="height: 36px; padding: 2px 4px;"
                />
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Color activo</label>
                <input
                  type="color"
                  class="form-input"
                  [(ngModel)]="subActiveColor"
                  name="subActiveColor"
                  style="height: 36px; padding: 2px 4px;"
                />
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Palabras/bloque</label>
                <input
                  type="number"
                  class="form-input"
                  [(ngModel)]="subWords"
                  name="subWords"
                  min="1"
                  max="6"
                  style="margin: 0;"
                />
              </div>
              <div style="display: flex; flex-direction: column; justify-content: flex-end;">
                <label
                  style="font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 4px; display: flex; align-items: center; gap: 6px; cursor: pointer;"
                >
                  <input
                    type="checkbox"
                    [(ngModel)]="subUppercase"
                    name="subUppercase"
                    style="width: auto; margin: 0;"
                  />
                  Mayúsculas
                </label>
              </div>
            </div>
          </div>

          <div style="border-top: 1px solid var(--border); margin-bottom: 20px;"></div>

          <!-- Voz y Narración -->
          <div style="margin-bottom: 20px;">
            <div
              style="font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon [img]="MicIcon" size="14"></lucide-icon> Voz y Narración
            </div>
            <div
              style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;"
            >
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Voz</label>
                <div style="display: flex; gap: 6px; align-items: flex-end;">
                  <select class="form-select" [(ngModel)]="rrVoice" name="rrVoice" style="flex: 1;">
                    <option value="">Auto (config .env)</option>
                    <option value="Zephyr">Zephyr — Bright</option>
                    <option value="Kore">Kore — Firm</option>
                    <option value="Aoede">Aoede — Breezy</option>
                    <option value="Leda">Leda — Youthful</option>
                    <option value="Pulcherrima">Pulcherrima — Forward</option>
                    <option value="Puck">Puck — Upbeat</option>
                    <option value="Charon">Charon — Informative</option>
                    <option value="Fenrir">Fenrir — Excitable</option>
                    <option value="Orus">Orus — Firm/Grave</option>
                    <option value="Schedar">Schedar — Even</option>
                    <option value="Sadaltager">Sadaltager — Knowledgeable</option>
                    <option value="Gacrux">Gacrux — Mature</option>
                  </select>
                  <button
                    class="btn-secondary"
                    type="button"
                    (click)="previewRerenderVoice()"
                    style="padding: 8px; display: flex; align-items: center; height: 38px; width: 38px; justify-content: center;"
                    title="Probar voz"
                  >
                    <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                  </button>
                </div>
                <audio #rrVoicePlayer style="display: none;"></audio>
              </div>
              <div>
                <label class="form-label" style="font-size: 0.78rem;">Estilo Emocional</label>
                <select class="form-select" [(ngModel)]="rrVoiceStyle" name="rrVoiceStyle">
                  <option value="">Normal</option>
                  <option value="excited">Entusiasmado (excited)</option>
                  <option value="whispers">Susurrado (whispers)</option>
                  <option value="shouting">Gritado (shouting)</option>
                  <option value="very fast">Muy Rápido (very fast)</option>
                  <option value="slow">Lento y pausado (slow)</option>
                  <option value="serious">Serio y solemne (serious)</option>
                  <option value="happy">Alegre / Feliz (happy)</option>
                  <option value="sad">Triste / Melancólico (sad)</option>
                  <option value="poetic">Poético / Recital de Poemas</option>
                  <option value="horror">Voz Grave de Terror</option>
                  <option value="funny_female">Voz Graciosa Femenina</option>
                </select>
              </div>
            </div>
            <div style="margin-bottom: 10px;">
              <label class="form-label" style="font-size: 0.78rem;"
                >Instrucciones de Entonación / Acento</label
              >
              <input
                type="text"
                class="form-input"
                [(ngModel)]="rrVoiceInstructions"
                name="rrVoiceInstructions"
                placeholder="Ej: tono misterioso, acento español..."
                style="margin: 0;"
              />
            </div>

            <!-- Opciones de reconstrucción -->
            <div
              style="background: rgba(255,255,255,0.02); padding: 10px 12px; border-radius: var(--radius-sm); border: 1px dashed var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;"
            >
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <label
                  style="font-size: 0.82rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 500;"
                >
                  <input
                    type="checkbox"
                    [(ngModel)]="rrRegenerateAudio"
                    name="rrRegenerateAudio"
                    style="width: auto; margin: 0;"
                    (change)="rrRegenerateAudio && (rrRebuildVideo = false)"
                  />
                  Regenerar voz (conservando material visual actual)
                </label>
                <label
                  style="font-size: 0.82rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 500;"
                >
                  <input
                    type="checkbox"
                    [(ngModel)]="rrRebuildVideo"
                    name="rrRebuildVideo"
                    style="width: auto; margin: 0;"
                    (change)="rrRebuildVideo && (rrRegenerateAudio = false)"
                  />
                  Reconstruir video completo (nueva voz + nuevos visuales)
                </label>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div
            style="display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--border); padding-top: 16px;"
          >
            <button class="btn-secondary" (click)="close()">Cancelar</button>
            <button
              class="btn-primary"
              (click)="submit()"
              [disabled]="submitting"
              style="display: flex; align-items: center; gap: 6px; width: auto; margin: 0;"
            >
              <lucide-icon [img]="submitting ? RefreshIcon : FilmIcon" size="16"></lucide-icon>
              {{ submitting ? 'Procesando...' : 'Re-renderizar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class RerenderModalComponent implements OnChanges, OnInit {
  FilmIcon = Film;
  XIcon = X;
  PlayIcon = Play;
  RefreshIcon = RefreshCw;
  MusicIcon = Music;
  TypeIcon = Type;
  MicIcon = Mic;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() rerenderStarted = new EventEmitter<string>();

  // BGM
  bgmMode = 'tone';
  bgmTrack = '';
  bgmVolume = 0.45;
  bgmTracks: string[] = [];

  // Subtítulos
  subFont = 'Arial Black';
  subSize = '150';
  subPosition = 'bottom';
  subPrimaryColor = '#ffffff';
  subActiveColor = '#ffff00';
  subWords = 3;
  subUppercase = true;

  // Voz re-render
  rrVoice = '';
  rrVoiceStyle = '';
  rrVoiceInstructions = '';
  rrRegenerateAudio = false;
  rrRebuildVideo = false;

  submitting = false;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ngOnInit() {
    this.jobService.getBgmTracks().subscribe({
      next: (res) => {
        this.bgmTracks = res.tracks || [];
      },
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && this.isOpen) {
      this.submitting = false;
      this.rrRegenerateAudio = false;
      this.rrRebuildVideo = false;
    }
  }

  onBgmModeChange() {}

  close() {
    this.closeEvent.emit();
  }

  previewRerenderVoice() {
    const voice = this.rrVoice || 'Puck';
    const audio = document.createElement('audio');
    audio.src = `/audio/voices/${voice.toLowerCase()}.mp3`;
    audio.play().catch(() => {});
  }

  submit() {
    if (!this.jobId) return;
    this.submitting = true;

    const subtitle_style = {
      font_name: this.subFont,
      font_size: parseInt(this.subSize, 10),
      position: this.subPosition,
      primary_color: this.subPrimaryColor,
      active_color: this.subActiveColor,
      words_per_block: this.subWords,
      uppercase: this.subUppercase,
    };

    const bgm = {
      mode: this.bgmMode,
      filename: this.bgmTrack || undefined,
      volume: this.bgmVolume,
    };

    if (this.rrRegenerateAudio || this.rrRebuildVideo) {
      // Regenerar audio o reconstruir completo
      const payload: any = {
        gemini_voice: this.rrVoice || undefined,
        voice_instructions: this.rrVoiceInstructions || undefined,
        voice_style: this.rrVoiceStyle || undefined,
        subtitle_style,
        bgm,
      };

      this.jobService.continuePipeline(this.jobId, payload).subscribe({
        next: () => {
          this.toast.success(
            this.rrRebuildVideo
              ? '¡Reconstrucción completa del video iniciada! 🎬'
              : '¡Relanzada la generación de voz conservando visuales! 🎙️',
          );
          this.rerenderStarted.emit(this.jobId!);
          this.close();
          this.submitting = false;
        },
        error: (err) => {
          this.toast.error(err.error?.error || 'Error al relanzar pipeline');
          this.submitting = false;
        },
      });
    } else {
      // Re-render rápido: solo subtítulos + BGM
      this.jobService.reRenderSubtitles(this.jobId, subtitle_style, bgm).subscribe({
        next: () => {
          this.toast.success('¡Video re-renderizado con éxito! 🎬');
          this.rerenderStarted.emit(this.jobId!);
          this.close();
          this.submitting = false;
        },
        error: (err) => {
          this.toast.error(err.error?.error || 'Error al re-renderizar');
          this.submitting = false;
        },
      });
    }
  }
}
