import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  OnInit,
  Output,
  ViewChild,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Rocket, Settings, Zap } from 'lucide-angular';

const STORAGE_KEY = 'short_ia_create_job_settings';

@Component({
  selector: 'app-create-job',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <section class="hero">
      <div class="hero-badge" style="display: inline-flex; align-items: center; gap: 6px;">
        <lucide-icon [img]="ZapIcon" size="14"></lucide-icon>
        Generador IA Autónomo
      </div>

      <h1 class="hero-title">
        Crea Videos Virales Cortos<br />
        con <span class="gradient-text">Inteligencia Artificial</span>
      </h1>

      <p class="hero-subtitle">
        Genera guiones, voz en off (TTS), selección de B-roll y subtítulos animados en un solo clic.
      </p>
    </section>

    <div class="card form-card">
      <form (ngSubmit)="onSubmit()">
        <div class="form-group" style="margin-bottom: 20px">
          <label class="form-label" for="topic-input">Tema principal del video</label>
          <input
            type="text"
            id="topic-input"
            class="form-input"
            placeholder="Ej. '3 curiosidades del pez piedra' o 'Historia de la misión Artemis II'"
            [(ngModel)]="topic"
            name="topic"
            [required]="batchTopics.trim() === ''"
          />
        </div>

        <div class="form-group" style="margin-bottom: 20px">
          <label
            class="form-checkbox-label"
            style="display: flex; align-items: center; gap: 10px; cursor: pointer;"
          >
            <input
              type="checkbox"
              [(ngModel)]="webSearch"
              (ngModelChange)="saveSettings()"
              name="webSearch"
              style="width: 18px; height: 18px; accent-color: #a855f7;"
            />

            <span style="font-size: 0.9rem; color: var(--text-secondary);">
              Investigar en Internet (Google Search Grounding)
              <small style="color: var(--text-muted); display: block;"
                >Permite a Gemini realizar búsquedas web en tiempo real para respaldar los
                datos.</small
              >
            </span>
          </label>
        </div>

        <div
          class="advanced-toggle"
          (click)="toggleAdvanced()"
          style="cursor: pointer; color: var(--accent-1); margin-bottom: 15px; display: flex; align-items: center; gap: 6px;"
        >
          <lucide-icon [img]="SettingsIcon" size="16"></lucide-icon>
          {{ showAdvanced() ? 'Ocultar Opciones Avanzadas' : 'Opciones Avanzadas' }}
        </div>

        @if (showAdvanced()) {
          <div
            class="advanced-panel"
            style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 20px; background: rgba(0,0,0,0.2); padding: 18px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
          >
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Tono</label>
                <select
                  class="form-select"
                  [(ngModel)]="tone"
                  (ngModelChange)="saveSettings()"
                  name="tone"
                >
                  <option value="educativo y dinámico">Educativo y dinámico</option>
                  <option value="entretenido y viral">Entretenido y viral</option>
                  <option value="motivacional">Motivacional</option>
                  <option value="informativo">Informativo</option>
                  <option value="humorístico">Humorístico</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Idioma</label>
                <select
                  class="form-select"
                  [(ngModel)]="language"
                  (ngModelChange)="saveSettings()"
                  name="language"
                >
                  <option value="español">Español</option>
                  <option value="ingles">Inglés</option>
                  <option value="portugués">Portugués</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Voz (TTS Provider)</label>
                <select
                  class="form-select"
                  [(ngModel)]="ttsProvider"
                  (ngModelChange)="saveSettings()"
                  name="ttsProvider"
                >
                  <option value="">Auto (config .env)</option>
                  <option value="gemini">Gemini TTS</option>
                  <option value="elevenlabs">ElevenLabs</option>
                  <option value="openai">OpenAI TTS</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Voz Gemini Específica</label>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <select
                    class="form-select"
                    [(ngModel)]="geminiVoice"
                    (ngModelChange)="saveSettings()"
                    name="geminiVoice"
                    style="flex: 1;"
                  >
                    <option value="">Auto (config .env)</option>
                    <option value="Zephyr">Zephyr — Bright / clara</option>
                    <option value="Kore">Kore — Firm / firme</option>
                    <option value="Aoede">Aoede — Breezy / suave</option>
                    <option value="Leda">Leda — Youthful / juvenil</option>
                    <option value="Pulcherrima">Pulcherrima — Enérgica</option>
                    <option value="Puck">Puck — Upbeat / dinámica</option>
                    <option value="Charon">Charon — Informative</option>
                    <option value="Fenrir">Fenrir — Excitable / intensa</option>
                    <option value="Orus">Orus — Firm / grave</option>
                    <option value="Schedar">Schedar — Neutra</option>
                    <option value="Sadaltager">Sadaltager — Informada</option>
                    <option value="Gacrux">Gacrux — Mature / madura</option>
                  </select>
                  <button
                    type="button"
                    class="btn-secondary"
                    (click)="playVoicePreview()"
                    style="padding: 8px 12px; height: 38px; display: flex; align-items: center; justify-content: center;"
                    title="Escuchar muestra de esta voz"
                  >
                    🔊
                  </button>
                </div>
                <audio #voiceAudioPlayer style="display: none;"></audio>
              </div>
            </div>

            <!-- Ajustes emocionales e instrucciones Gemini -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Estilo Emocional (Audio Tag)</label>
                <select
                  class="form-select"
                  [(ngModel)]="voiceStyle"
                  (ngModelChange)="saveSettings()"
                  name="voiceStyle"
                >
                  <option value="">Normal</option>
                  <option value="excited">Entusiasmado (excited)</option>
                  <option value="whispers">Susurrado (whispers)</option>
                  <option value="shouting">Gritado (shouting)</option>
                  <option value="very fast">Muy Rápido (very fast)</option>
                  <option value="slow">Lento y pausado (slow)</option>
                  <option value="serious">Serio y solemne (serious)</option>
                  <option value="happy">Alegre / Feliz (happy)</option>
                  <option value="sad">Triste / Melancólico (sad)</option>
                  <option value="poetic">Poético / Recital</option>
                  <option value="horror">Voz Grave de Terror</option>
                  <option value="funny_female">Voz Graciosa Femenina</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Instrucciones de Voz (Director's Notes)</label>
                <input
                  type="text"
                  class="form-input"
                  placeholder="Ej: Tono dramático, acento español..."
                  [(ngModel)]="voiceInstructions"
                  (ngModelChange)="saveSettings()"
                  name="voiceInstructions"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">B-Roll (Proveedor de Visuales)</label>
                <select
                  class="form-select"
                  [(ngModel)]="imageProvider"
                  (ngModelChange)="saveSettings()"
                  name="imageProvider"
                >
                  <option value="">Auto (config .env)</option>
                  <option value="hybrid">Híbrido (Stock video, fallback IA imágenes)</option>
                  <option value="gemini">Gemini IA — generar imágenes</option>
                  <option value="pexels">Pexels + Pixabay</option>
                  <option value="pixabay">Pixabay</option>
                  <option value="local">Local manual</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Formato (Aspect Ratio)</label>
                <select
                  class="form-select"
                  [(ngModel)]="aspectRatio"
                  (ngModelChange)="saveSettings()"
                  name="aspectRatio"
                >
                  <option value="9:16">Vertical 9:16 (Shorts/Reels/TikTok)</option>
                  <option value="16:9">Horizontal 16:9 (YouTube)</option>
                  <option value="1:1">Cuadrado 1:1</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
              <div class="form-group">
                <label class="form-label">Duración segs</label>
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
              <div class="form-group">
                <label class="form-label">Nº Escenas</label>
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
              <div class="form-group">
                <label class="form-label">Duración clip segs</label>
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
            </div>

            <!-- Personalización Inicial de Subtítulos -->
            <div style="border-top: 1px solid var(--border); padding-top: 14px; margin-top: 6px;">
              <label
                class="form-label"
                style="font-weight: 700; color: var(--accent-1); margin-bottom: 8px;"
              >
                Estilo Predeterminado de Subtítulos
              </label>
              <div
                style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 10px;"
              >
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">Tipografía</label>
                  <select
                    class="form-select"
                    [(ngModel)]="subFont"
                    (ngModelChange)="saveSettings()"
                    name="subFont"
                  >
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
                  <select
                    class="form-select"
                    [(ngModel)]="subSize"
                    (ngModelChange)="saveSettings()"
                    name="subSize"
                  >
                    <option value="60">60 (Muy Pequeño)</option>
                    <option value="80">80 (Pequeño)</option>
                    <option value="100">100 (Normal)</option>
                    <option value="120">120 (Mediano)</option>
                    <option value="150">150 (Grande)</option>
                    <option value="180">180 (Extra Grande)</option>
                    <option value="200">200 (Muy Grande)</option>
                    <option value="240">240 (Gigante)</option>
                  </select>
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">Posición</label>
                  <select
                    class="form-select"
                    [(ngModel)]="subPosition"
                    (ngModelChange)="saveSettings()"
                    name="subPosition"
                  >
                    <option value="bottom">Abajo</option>
                    <option value="center">Centro</option>
                    <option value="top">Arriba</option>
                  </select>
                </div>
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px;">
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">Color Base</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subPrimaryColor"
                    (ngModelChange)="saveSettings()"
                    name="subPrimaryColor"
                    style="height: 36px; padding: 2px 4px;"
                  />
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">Color Activo</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subActiveColor"
                    (ngModelChange)="saveSettings()"
                    name="subActiveColor"
                    style="height: 36px; padding: 2px 4px;"
                  />
                </div>
                <div>
                  <label class="form-label" style="font-size: 0.78rem;">Palabras/Bloque</label>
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
                <div style="display: flex; flex-direction: column; justify-content: flex-end;">
                  <label
                    style="font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 4px; display: flex; align-items: center; gap: 6px; cursor: pointer;"
                  >
                    <input
                      type="checkbox"
                      [(ngModel)]="subUppercase"
                      (ngModelChange)="saveSettings()"
                      name="subUppercase"
                      style="width: auto; margin: 0;"
                    />
                    Mayúsculas
                  </label>
                </div>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Temas por lote (lote secuencial)</label>
                <textarea
                  class="form-textarea"
                  rows="2"
                  placeholder="Un tema por línea (máx 5)"
                  [(ngModel)]="batchTopics"
                  name="batchTopics"
                ></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Variaciones del tema principal</label>
                <input
                  class="form-input"
                  type="number"
                  min="1"
                  max="5"
                  [(ngModel)]="batchVariations"
                  name="batchVariations"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <div class="form-group">
                <label class="form-label">Música de fondo (BGM)</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmMode"
                  (ngModelChange)="saveSettings()"
                  name="bgmMode"
                >
                  <option value="tone">Según tono (Local)</option>
                  <option value="freesound">Freesound (Descarga dinámica IA)</option>
                  <option value="none">Sin música</option>
                  <option value="random">Aleatoria (Local)</option>
                  <option value="specific">Pista específica</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Volumen BGM (0 a 1)</label>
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
            </div>

            <!-- Modo Manual / Editar Guion -->
            <div style="border-top: 1px solid var(--border); padding-top: 12px; margin-top: 6px;">
              <label
                style="display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none;"
              >
                <input
                  type="checkbox"
                  [(ngModel)]="editScript"
                  (ngModelChange)="saveSettings()"
                  name="editScript"
                  style="width: 18px; height: 18px; accent-color: #a855f7;"
                />
                <span style="font-size: 0.9rem; color: var(--text-secondary);">
                  Pausar en el Paso 1 para revisar y editar el guión antes de generar el video (Modo
                  Manual).
                </span>
              </label>
            </div>
          </div>
        }

        <button
          type="submit"
          class="btn-primary"
          style="width: 100%; padding: 14px; font-size: 1.05rem; display: flex; align-items: center; justify-content: center; gap: 8px;"
          [disabled]="loading()"
        >
          <lucide-icon [img]="RocketIcon" size="18"></lucide-icon>
          {{ loading() ? 'Generando Guión...' : 'Generar Video Corto' }}
        </button>
      </form>
    </div>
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
        background: linear-gradient(135deg, var(--accent-1) 0%, var(--accent-2) 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .hero-subtitle {
        font-size: 1.1rem;
        color: var(--text-secondary);
        max-width: 500px;
        margin: 0 auto;
      }
    `,
  ],
})
export class CreateJobComponent implements OnInit {
  @ViewChild('voiceAudioPlayer') voiceAudioPlayer!: ElementRef<HTMLAudioElement>;

  ZapIcon = Zap;
  SettingsIcon = Settings;
  RocketIcon = Rocket;

  topic = '';
  webSearch = false;
  tone = 'educativo y dinámico';
  language = 'español';
  ttsProvider = '';
  geminiVoice = '';
  voiceStyle = '';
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
  bgmMode = 'tone';
  bgmVolume = 0.2;
  editScript = true;

  showAdvanced = signal(false);
  loading = signal(false);

  @Output() generate = new EventEmitter<any>();

  ngOnInit() {
    this.loadSettings();
  }

  toggleAdvanced() {
    this.showAdvanced.set(!this.showAdvanced());
  }

  playVoicePreview() {
    const voice = this.geminiVoice || 'Puck';

    if (this.voiceAudioPlayer && this.voiceAudioPlayer.nativeElement) {
      const audio = this.voiceAudioPlayer.nativeElement;
      audio.src = `/audio/voices/${voice.toLowerCase()}.mp3`;
      audio.play().catch((err) => console.warn('Error al reproducir preview estático:', err));
    }
  }

  saveSettings() {
    try {
      const settings = {
        webSearch: this.webSearch,
        tone: this.tone,
        language: this.language,
        ttsProvider: this.ttsProvider,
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
        bgmVolume: this.bgmVolume,
        editScript: this.editScript,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Error guardando en localStorage:', e);
    }
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const s = JSON.parse(saved);
      if (s.webSearch !== undefined) this.webSearch = s.webSearch;
      if (s.tone) this.tone = s.tone;
      if (s.language) this.language = s.language;
      if (s.ttsProvider !== undefined) this.ttsProvider = s.ttsProvider;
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
      if (s.bgmVolume !== undefined) this.bgmVolume = s.bgmVolume;
      if (s.editScript !== undefined) this.editScript = s.editScript;
    } catch (e) {
      console.warn('Error cargando de localStorage:', e);
    }
  }

  onSubmit() {
    const parsedBatchTopics = this.batchTopics
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 5);

    if (!this.topic && parsedBatchTopics.length === 0) {
      return;
    }

    this.loading.set(true);
    const isBatch = parsedBatchTopics.length > 0 || this.batchVariations > 1;

    const payload: any = {
      topic: this.topic || parsedBatchTopics[0],
      web_search: this.webSearch,
      tone: this.tone,
      language: this.language,
      tts_provider: this.ttsProvider || undefined,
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
        volume: this.bgmVolume,
      },
      auto_mode: isBatch ? true : !this.editScript,
    };

    if (isBatch) {
      payload.topics = parsedBatchTopics;
      payload.variations =
        parsedBatchTopics.length > 0 ? parsedBatchTopics.length : this.batchVariations;
    }

    this.generate.emit({ payload, isBatch });
  }
}
