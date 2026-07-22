import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  OnInit,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Lightbulb,
  LucideAngularModule,
  Mic,
  Play,
  Rocket,
  Settings,
  Type,
  Volume2,
  Zap,
} from 'lucide-angular';
import { JobService } from '../../services/job.service';

const STORAGE_KEY = 'short_ia_create_job_settings';

@Component({
  selector: 'app-create-job',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <section class="hero">
      <div class="hero-badge" style="display: inline-flex; align-items: center; gap: 6px;">
        <lucide-icon [img]="ZapIcon" size="14"></lucide-icon>
        IMPULSADO POR IA
      </div>

      <h1 class="hero-title">
        Genera Videos Virales<br />
        <span class="gradient-text">en Segundos</span>
      </h1>

      <p class="hero-subtitle">
        Escribe tu idea. La IA genera el guión, la voz, el B-roll y edita el video automáticamente.
      </p>
    </section>

    <div class="card form-card">
      <form (ngSubmit)="onSubmit()">
        <!-- Tema del Video -->
        <div class="form-group" style="margin-bottom: 20px">
          <label
            class="form-label"
            for="topic-input"
            style="font-weight: 600; display: flex; align-items: center; gap: 6px;"
          >
            <lucide-icon [img]="LayersIcon" size="15" style="color: var(--accent-1);"></lucide-icon>
            Tema del Video
          </label>

          <textarea
            id="topic-input"
            class="form-textarea"
            rows="3"
            placeholder="Ej: Los 5 errores que cometen los emprendedores novatos..."
            [(ngModel)]="topic"
            name="topic"
            [required]="batchTopics.trim() === ''"
            style="width: 100%; min-height: 80px; padding: 12px; font-size: 0.95rem;"
          ></textarea>
        </div>

        <!-- Checkbox Search Grounding -->
        <div class="form-group" style="margin-bottom: 20px">
          <label
            class="form-checkbox-label"
            style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer;"
          >
            <input
              type="checkbox"
              [(ngModel)]="webSearch"
              (ngModelChange)="saveSettings()"
              name="webSearch"
              style="width: 18px; height: 18px; margin-top: 2px; accent-color: #a855f7;"
            />

            <span style="font-size: 0.9rem; color: var(--text-primary); font-weight: 500;">
              Investigar en Internet (Google Search Grounding)
              <small
                style="color: var(--text-muted); display: block; margin-top: 2px; font-weight: 400;"
                >Permite a Gemini realizar búsquedas web en tiempo real para respaldar y validar la
                información del guión.</small
              >
            </span>
          </label>
        </div>

        <!-- Toggle Opciones Avanzadas -->
        <div
          class="advanced-toggle"
          (click)="toggleAdvanced()"
          style="cursor: pointer; color: var(--text-secondary); margin-bottom: 15px; display: flex; align-items: center; gap: 6px; font-size: 0.9rem; font-weight: 500;"
        >
          <lucide-icon
            [img]="showAdvanced() ? ChevronUpIcon : ChevronDownIcon"
            size="14"
          ></lucide-icon>
          {{ showAdvanced() ? 'Ocultar Opciones Avanzadas' : 'Opciones Avanzadas' }}
        </div>

        @if (showAdvanced()) {
          <div
            class="advanced-panel"
            style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 20px; background: rgba(0,0,0,0.2); padding: 18px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
          >
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Modelo de Texto -->
              <div class="form-group">
                <label class="form-label">Modelo de Texto</label>
                <select
                  class="form-select"
                  [(ngModel)]="llmProvider"
                  (ngModelChange)="saveSettings()"
                  name="llmProvider"
                >
                  <option value="">Auto (config .env)</option>
                  <option value="gemini">Gemini 2.5 Flash</option>
                  <option value="openai">OpenAI GPT-4o Mini</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
              </div>

              <!-- Tono -->
              <div class="form-group">
                <label class="form-label">Tono</label>
                <select
                  class="form-select"
                  [(ngModel)]="tone"
                  (ngModelChange)="saveSettings()"
                  name="tone"
                >
                  <option value="entretenido">Entretenido</option>
                  <option value="educativo y dinámico">Educativo y dinámico</option>
                  <option value="motivacional">Motivacional</option>
                  <option value="dramático">Dramático</option>
                  <option value="humorístico">Humorístico</option>
                  <option value="misterioso">Misterioso</option>
                  <option value="informativo">Informativo</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Idioma -->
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
                  <option value="francés">Francés</option>
                  <option value="italiano">Italiano</option>
                  <option value="alemán">Alemán</option>
                </select>
              </div>

              <!-- Voz TTS Provider -->
              <div class="form-group">
                <label class="form-label">Voz (TTS)</label>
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
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- B-Roll -->
              <div class="form-group">
                <label class="form-label">B-Roll</label>
                <select
                  class="form-select"
                  [(ngModel)]="imageProvider"
                  (ngModelChange)="saveSettings()"
                  name="imageProvider"
                >
                  <option value="">Auto (config .env)</option>
                  <option value="hybrid">Híbrido (Stock video, fallback IA imágenes)</option>
                  <option value="gemini">Gemini IA — generar imágenes</option>
                  <option value="pexels">Pexels + Pixabay + Picsum</option>
                  <option value="pixabay">Pixabay + Picsum</option>
                  <option value="local">Local manual + fallback stock</option>
                </select>
              </div>

              <!-- Formato -->
              <div class="form-group">
                <label class="form-label">Formato</label>
                <select
                  class="form-select"
                  [(ngModel)]="aspectRatio"
                  (ngModelChange)="saveSettings()"
                  name="aspectRatio"
                >
                  <option value="9:16">Vertical 9:16</option>
                  <option value="16:9">Horizontal 16:9</option>
                  <option value="1:1">Cuadrado 1:1</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Duración objetivo -->
              <div class="form-group">
                <label class="form-label">Duración objetivo</label>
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

              <!-- Escenas -->
              <div class="form-group">
                <label class="form-label">Escenas</label>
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
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Duración clip -->
              <div class="form-group">
                <label class="form-label">Duración clip</label>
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

              <!-- Variaciones -->
              <div class="form-group">
                <label class="form-label">Variaciones</label>
                <input
                  class="form-input"
                  type="number"
                  min="1"
                  max="5"
                  [(ngModel)]="batchVariations"
                  name="batchVariations"
                />
                <small
                  style="color: var(--text-muted); display: block; margin-top: 4px; font-size: 0.75rem;"
                >
                  Usa el tema principal si no escribes temas por lote.
                </small>
              </div>
            </div>

            <!-- Temas por lote -->
            <div class="form-group">
              <label class="form-label">Temas por lote</label>
              <textarea
                class="form-textarea"
                rows="2"
                placeholder="Opcional: un tema por línea, máximo 5"
                [(ngModel)]="batchTopics"
                name="batchTopics"
              ></textarea>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- Música -->
              <div class="form-group">
                <label class="form-label">Música</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmMode"
                  (ngModelChange)="saveSettings()"
                  name="bgmMode"
                >
                  <option value="freesound">Freesound (Descarga dinámica IA)</option>
                  <option value="tone">Según tono (Local)</option>
                  <option value="none">Sin música</option>
                  <option value="random">Aleatoria (Local)</option>
                  <option value="specific">Elegir pista (Local)</option>
                </select>
              </div>

              <!-- Pista -->
              <div class="form-group">
                <label class="form-label">Pista</label>
                <select
                  class="form-select"
                  [(ngModel)]="bgmTrack"
                  (ngModelChange)="saveSettings()"
                  name="bgmTrack"
                >
                  <option value="">Auto (Buscar según tono)</option>
                  @for (track of bgmTracks; track track) {
                    <option [value]="track">{{ track }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Volumen BGM</label>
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

            <!-- SECCIÓN: CONFIGURACIÓN DE VOZ GEMINI TTS -->
            <div
              class="voice-section"
              style="background: rgba(168,85,247,0.04); border: 1px solid rgba(168,85,247,0.18); border-radius: var(--radius-sm); padding: 16px; margin-top: 8px; display: flex; flex-direction: column; gap: 14px;"
            >
              <div
                style="font-size: 0.82rem; font-weight: 700; color: #a855f7; display: flex; align-items: center; gap: 6px; text-transform: uppercase; letter-spacing: 0.05em;"
              >
                <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                CONFIGURACIÓN DE VOZ GEMINI TTS
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">Voz</label>
                  <div style="display: flex; gap: 6px; align-items: center;">
                    <select
                      class="form-select"
                      [(ngModel)]="geminiVoice"
                      (ngModelChange)="saveSettings()"
                      name="geminiVoice"
                      style="flex: 1;"
                    >
                      <option value="">Auto (config .env)</option>
                      <option value="Sadaltager">Sadaltager — Knowledgeable / inform</option>
                      <option value="Zephyr">Zephyr — Bright / clara</option>
                      <option value="Kore">Kore — Firm / firme</option>
                      <option value="Aoede">Aoede — Breezy / suave</option>
                      <option value="Leda">Leda — Youthful / juvenil</option>
                      <option value="Pulcherrima">Pulcherrima — Forward / enérgica</option>
                      <option value="Puck">Puck — Upbeat / dinámica</option>
                      <option value="Charon">Charon — Informative</option>
                      <option value="Fenrir">Fenrir — Excitable / intensa</option>
                      <option value="Orus">Orus — Firm / grave</option>
                      <option value="Schedar">Schedar — Neutra</option>
                      <option value="Gacrux">Gacrux — Mature / madura</option>
                    </select>
                    <button
                      type="button"
                      class="btn-secondary"
                      (click)="playVoicePreview()"
                      style="padding: 6px 10px; height: 38px; display: flex; align-items: center; justify-content: center;"
                      data-tooltip="Escuchar preview"
                    >
                      <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                    </button>
                  </div>
                </div>

                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;"
                    >Estilo Emocional (Audio Tag)</label
                  >
                  <select
                    class="form-select"
                    [(ngModel)]="voiceStyle"
                    (ngModelChange)="saveSettings()"
                    name="voiceStyle"
                  >
                    <option value="">Normal</option>
                    <option value="happy">Alegre / Feliz (happy)</option>
                    <option value="excited">Entusiasmado (excited)</option>
                    <option value="whispers">Susurrado (whispers)</option>
                    <option value="shouting">Gritado (shouting)</option>
                    <option value="very fast">Muy Rápido (very fast)</option>
                    <option value="slow">Lento y pausado (slow)</option>
                    <option value="serious">Serio y solemne (serious)</option>
                    <option value="sad">Triste / Melancólico (sad)</option>
                    <option value="poetic">Poético / Recital de Poemas</option>
                    <option value="horror">Voz Grave de Terror</option>
                    <option value="funny_female">Voz Graciosa Femenina</option>
                  </select>
                </div>
              </div>

              <div class="form-group" style="margin: 0;">
                <label class="form-label" style="font-size: 0.78rem;"
                  >Instrucciones de Entonación y Acento (Director's Notes)</label
                >
                <input
                  type="text"
                  class="form-input"
                  placeholder="acento colombiano paisa"
                  [(ngModel)]="voiceInstructions"
                  (ngModelChange)="saveSettings()"
                  name="voiceInstructions"
                  style="margin: 0;"
                />
              </div>

              <div
                style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); padding: 10px 12px; font-size: 0.78rem; color: var(--text-secondary); display: flex; align-items: flex-start; gap: 8px;"
              >
                <lucide-icon
                  [img]="LightbulbIcon"
                  size="14"
                  style="color: #eab308; flex-shrink: 0; margin-top: 2px;"
                ></lucide-icon>
                <span>
                  Las voces y estilos emocionales utilizan los Audio Tags y el Director's Notes
                  nativos de la API de Gemini TTS para un control acústico avanzado.
                </span>
              </div>

              <div>
                <button
                  type="button"
                  class="btn-secondary"
                  (click)="playVoicePreview()"
                  style="width: 100%; padding: 8px 12px; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; gap: 6px; background: rgba(255,255,255,0.04);"
                >
                  <lucide-icon [img]="Volume2Icon" size="14"></lucide-icon> Preview de voz
                </button>
                <audio #voiceAudioPlayer style="display: none;"></audio>
              </div>
            </div>

            <!-- SECCIÓN: ESTILO PREDETERMINADO DE SUBTÍTULOS -->
            <div
              class="subtitles-section"
              style="background: rgba(168,85,247,0.04); border: 1px solid rgba(168,85,247,0.18); border-radius: var(--radius-sm); padding: 16px; margin-top: 12px; display: flex; flex-direction: column; gap: 14px;"
            >
              <div
                style="font-size: 0.82rem; font-weight: 700; color: #a855f7; display: flex; align-items: center; gap: 6px; text-transform: uppercase; letter-spacing: 0.05em;"
              >
                <lucide-icon [img]="TypeIcon" size="14"></lucide-icon>
                ESTILO PREDETERMINADO DE SUBTÍTULOS
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
                <div class="form-group" style="margin: 0;">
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
                <div class="form-group" style="margin: 0;">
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
                <div class="form-group" style="margin: 0;">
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

              <div
                style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; align-items: flex-end;"
              >
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">Color Base</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subPrimaryColor"
                    (ngModelChange)="saveSettings()"
                    name="subPrimaryColor"
                    style="height: 36px; padding: 2px 4px; margin: 0;"
                  />
                </div>
                <div class="form-group" style="margin: 0;">
                  <label class="form-label" style="font-size: 0.78rem;">Color Activo</label>
                  <input
                    type="color"
                    class="form-input"
                    [(ngModel)]="subActiveColor"
                    (ngModelChange)="saveSettings()"
                    name="subActiveColor"
                    style="height: 36px; padding: 2px 4px; margin: 0;"
                  />
                </div>
                <div class="form-group" style="margin: 0;">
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
                <div
                  class="form-group"
                  style="margin: 0; display: flex; align-items: center; height: 36px;"
                >
                  <label
                    style="font-size: 0.78rem; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; cursor: pointer; margin: 0;"
                  >
                    <input
                      type="checkbox"
                      [(ngModel)]="subUppercase"
                      (ngModelChange)="saveSettings()"
                      name="subUppercase"
                      style="width: 16px; height: 16px; accent-color: #a855f7; margin: 0;"
                    />
                    Mayúsculas
                  </label>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Modo Manual / Checkbox de pausa (Pantallazo 3) -->
        <div style="margin-top: 16px; margin-bottom: 20px;">
          <label
            style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer; user-select: none;"
          >
            <input
              type="checkbox"
              [(ngModel)]="editScript"
              (ngModelChange)="saveSettings()"
              name="editScript"
              style="width: 18px; height: 18px; margin-top: 2px; accent-color: #a855f7;"
            />
            <span style="font-size: 0.88rem; color: var(--text-primary); font-weight: 500;">
              Pausar en el Paso 1 para revisar y editar el guión antes de generar el video (Modo
              Manual).
              <small
                style="color: var(--text-muted); display: block; margin-top: 2px; font-weight: 400;"
                >Si lo desmarcas, el video se generará completo automáticamente sin
                interrupciones.</small
              >
            </span>
          </label>
        </div>

        <!-- Botón Generar Video -->
        <button
          type="submit"
          class="btn-primary"
          style="width: 100%; padding: 14px; font-size: 1.05rem; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #a855f7, #8b5cf6); box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);"
          [disabled]="loading()"
        >
          <lucide-icon [img]="ZapIcon" size="18"></lucide-icon>
          {{ loading() ? 'Generando Guión...' : 'Generar Video' }}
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
        background: linear-gradient(135deg, #38bdf8 0%, #a855f7 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .hero-subtitle {
        font-size: 1.05rem;
        color: var(--text-secondary);
        max-width: 540px;
        margin: 0 auto;
      }
    `,
  ],
})
export class CreateJobComponent implements OnInit {
  @ViewChild('voiceAudioPlayer') voiceAudioPlayer!: ElementRef<HTMLAudioElement>;

  jobService = inject(JobService);

  ZapIcon = Zap;
  SettingsIcon = Settings;
  RocketIcon = Rocket;
  LayersIcon = Layers;
  MicIcon = Mic;
  PlayIcon = Play;
  LightbulbIcon = Lightbulb;
  Volume2Icon = Volume2;
  TypeIcon = Type;
  ChevronDownIcon = ChevronDown;
  ChevronUpIcon = ChevronUp;

  topic = '';
  webSearch = true;
  llmProvider = '';
  tone = 'entretenido';
  language = 'español';
  ttsProvider = '';
  geminiVoice = 'Sadaltager';
  voiceStyle = 'happy';
  voiceInstructions = 'acento colombiano paisa';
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
  bgmMode = 'freesound';
  bgmTrack = '';
  bgmVolume = 0.3;
  bgmTracks: string[] = [];
  editScript = true;

  showAdvanced = signal(false);
  loading = signal(false);

  @Output() generate = new EventEmitter<any>();

  ngOnInit() {
    this.loadSettings();
    this.jobService.getBgmTracks().subscribe({
      next: (res) => {
        this.bgmTracks = res.tracks || [];
      },
    });
  }

  toggleAdvanced() {
    this.showAdvanced.set(!this.showAdvanced());
  }

  playVoicePreview() {
    const voice = this.geminiVoice || 'Sadaltager';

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
        llmProvider: this.llmProvider,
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
        bgmTrack: this.bgmTrack,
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
      if (s.llmProvider !== undefined) this.llmProvider = s.llmProvider;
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
      if (s.bgmTrack !== undefined) this.bgmTrack = s.bgmTrack;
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
      llm_provider: this.llmProvider || undefined,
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
        filename: this.bgmTrack || undefined,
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
