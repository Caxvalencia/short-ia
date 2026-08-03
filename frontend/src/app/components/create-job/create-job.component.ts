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
  FileText,
  Layers,
  Lightbulb,
  Loader,
  LucideAngularModule,
  Mic,
  Play,
  Plus,
  Rocket,
  Settings,
  Square,
  Trash2,
  Type,
  Volume2,
  Zap,
} from 'lucide-angular';
import { BGM_MODES, FREESOUND_PRESETS } from '../../models/bgm-constants';
import {
  SUBTITLE_FONTS,
  SUBTITLE_POSITIONS,
  SUBTITLE_SIZES,
} from '../../models/subtitle-constants';
import { TTS_STYLES, TTS_VOICES } from '../../models/tts-constants';
import { JobService } from '../../services/job.service';

const STORAGE_KEY = 'short_ia_create_job_settings';

import { ConfigHelpModalComponent } from '../config-help-modal/config-help-modal.component';
import { SubtitlePreviewComponent } from '../subtitle-preview/subtitle-preview.component';

@Component({
  selector: 'app-create-job',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    ConfigHelpModalComponent,
    SubtitlePreviewComponent,
  ],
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
        <!-- Selector de Modo de Creación (Tema Único vs Bloques Dinámicos en Lote) -->
        <div
          style="display: flex; gap: 8px; margin-bottom: 16px; background: rgba(0,0,0,0.25); padding: 4px; border-radius: var(--radius-sm); border: 1px solid var(--border);"
        >
          <button
            type="button"
            (click)="creationMode = 'single'"
            [style.background]="
              creationMode === 'single'
                ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                : 'transparent'
            "
            [style.color]="creationMode === 'single' ? '#ffffff' : 'var(--text-secondary)'"
            [style.box-shadow]="
              creationMode === 'single' ? '0 2px 10px rgba(168,85,247,0.3)' : 'none'
            "
            style="flex: 1; padding: 10px 16px; border: none; border-radius: 6px; font-size: 0.88rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;"
          >
            <lucide-icon [img]="FileTextIcon" size="16"></lucide-icon>
            Tema Único
          </button>

          <button
            type="button"
            (click)="creationMode = 'batch'"
            [style.background]="
              creationMode === 'batch'
                ? 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)'
                : 'transparent'
            "
            [style.color]="creationMode === 'batch' ? '#ffffff' : 'var(--text-secondary)'"
            [style.box-shadow]="
              creationMode === 'batch' ? '0 2px 10px rgba(168,85,247,0.3)' : 'none'
            "
            style="flex: 1; padding: 10px 16px; border: none; border-radius: 6px; font-size: 0.88rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;"
          >
            <lucide-icon [img]="LayersIcon" size="16"></lucide-icon>
            Generación por Bloques en Lote
          </button>
        </div>

        @if (creationMode === 'single') {
          <!-- Tema del Video Único -->
          <div class="form-group" style="margin-bottom: 20px">
            <label
              class="form-label"
              for="topic-input"
              style="font-weight: 600; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon
                [img]="LayersIcon"
                size="15"
                style="color: var(--accent-1);"
              ></lucide-icon>
              Tema del Video
            </label>

            <textarea
              id="topic-input"
              class="form-textarea"
              rows="3"
              placeholder="Ej: Los 5 errores que cometen los emprendedores novatos..."
              [(ngModel)]="topic"
              name="topic"
              [required]="creationMode === 'single'"
              style="width: 100%; min-height: 80px; padding: 12px; font-size: 0.95rem;"
            ></textarea>
          </div>
        } @else {
          <!-- Bloques Dinámicos de Temas en Lote -->
          <div class="form-group" style="margin-bottom: 20px">
            <div
              style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;"
            >
              <label
                class="form-label"
                style="font-weight: 600; display: flex; align-items: center; gap: 6px; margin: 0;"
              >
                <lucide-icon
                  [img]="LayersIcon"
                  size="15"
                  style="color: var(--accent-1);"
                ></lucide-icon>
                Bloques de Temas para Lote
              </label>

              <span
                style="font-size: 0.78rem; color: #a855f7; font-weight: 700; background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.25); padding: 2px 8px; border-radius: 12px;"
              >
                {{ getActiveBatchBlocksCount() }} / {{ batchTopicBlocks.length }} temas listos
              </span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px;">
              @for (block of batchTopicBlocks; track $index) {
                <div
                  style="background: rgba(18, 18, 30, 0.85); border: 1px solid rgba(255,255,255,0.12); border-radius: var(--radius-sm); padding: 10px 14px; display: flex; gap: 10px; align-items: center; box-shadow: 0 4px 14px rgba(0,0,0,0.3);"
                >
                  <span
                    style="background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.35); color: #c084fc; font-size: 0.75rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; white-space: nowrap;"
                  >
                    Tema #{{ $index + 1 }}
                  </span>

                  <input
                    class="form-input"
                    type="text"
                    [placeholder]="'Escribe la idea o tema #' + ($index + 1) + '...'"
                    [(ngModel)]="batchTopicBlocks[$index]"
                    [name]="'batchBlock_' + $index"
                    style="flex: 1; font-size: 0.9rem; padding: 8px 12px; background: rgba(0,0,0,0.3);"
                  />

                  @if (batchTopicBlocks.length > 1) {
                    <button
                      type="button"
                      (click)="removeTopicBlock($index)"
                      style="background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; border-radius: 6px; padding: 6px 10px; cursor: pointer; display: flex; align-items: center; gap: 4px; font-size: 0.78rem; font-weight: 600; transition: all 0.2s;"
                      data-tooltip="Quitar este tema"
                    >
                      <lucide-icon [img]="Trash2Icon" size="14"></lucide-icon>
                      Quitar
                    </button>
                  }
                </div>
              }
            </div>

            @if (batchTopicBlocks.length < 5) {
              <button
                type="button"
                (click)="addTopicBlock()"
                style="width: 100%; background: rgba(168, 85, 247, 0.08); border: 1px dashed rgba(168, 85, 247, 0.4); color: #c084fc; padding: 10px; border-radius: var(--radius-sm); font-size: 0.85rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;"
              >
                <lucide-icon [img]="PlusIcon" size="16"></lucide-icon>
                + Agregar Nuevo Bloque de Tema al Lote
              </button>
            }
          </div>
        }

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
          style="cursor: pointer; color: var(--accent-1); margin-bottom: 15px; display: flex; align-items: center; gap: 6px; font-size: 1.05rem; font-weight: 600;"
        >
          <lucide-icon
            [img]="showAdvanced() ? ChevronUpIcon : ChevronDownIcon"
            size="16"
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
                  <option value="">Auto (config global)</option>
                  <option value="gemini">Gemini 2.5 Flash</option>
                  <option value="openai">OpenAI GPT-4o Mini</option>
                  <option value="openrouter">OpenRouter</option>
                </select>

                @if (llmProvider === 'openrouter') {
                  <div style="margin-top: 8px;">
                    <label
                      style="font-size: 0.76rem; color: var(--text-secondary); display: block; margin-bottom: 4px;"
                    >
                      Modelo de OpenRouter
                    </label>

                    <select
                      class="form-select"
                      [ngModel]="
                        isPresetOpenRouterModel(openrouterModel) ? openrouterModel : 'custom'
                      "
                      (ngModelChange)="onOpenRouterModelSelect($event)"
                      name="openrouterModelSelect"
                      style="font-size: 0.82rem; padding: 6px 10px;"
                    >
                      <option value="">Predeterminado (Configuración)</option>
                      <option value="google/gemini-2.5-flash-lite">Gemini 2.5 Flash Lite</option>
                      <option value="deepseek/deepseek-v4-flash">DeepSeek V4 Flash</option>
                      <option value="google/gemini-2.5-pro">Gemini 2.5 Pro</option>
                      <option value="deepseek/deepseek-r1">DeepSeek R1</option>
                      <option value="meta-llama/llama-3.3-70b-instruct">Llama 3.3 70B</option>
                      <option value="openai/gpt-4o-mini">GPT-4o Mini</option>
                      <option value="openai/gpt-4o">GPT-4o</option>
                      <option value="custom">Otro personalizado...</option>
                    </select>

                    @if (
                      openrouterModel === 'custom' ||
                      (!isPresetOpenRouterModel(openrouterModel) && openrouterModel !== '')
                    ) {
                      <input
                        type="text"
                        class="form-input"
                        [(ngModel)]="openrouterModel"
                        (ngModelChange)="saveSettings()"
                        name="openrouterModelCustom"
                        placeholder="Ej: qwen/qwen-2.5-72b-instruct"
                        style="margin-top: 6px; font-size: 0.8rem; padding: 6px 10px;"
                      />
                    }
                  </div>
                }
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
                  <option value="gemini">Gemini TTS (Auto)</option>
                  <option value="gemini-2.5-flash-tts">Gemini 2.5 Flash TTS</option>
                  <option value="gemini-2.5-pro-tts">Gemini 2.5 Pro TTS</option>
                  <option value="gemini-3.1-flash-tts-preview">Gemini 3.1 Flash TTS Preview</option>
                  <option value="elevenlabs">ElevenLabs</option>
                  <option value="openai">OpenAI TTS</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
              <!-- B-Roll -->
              <div class="form-group">
                <div
                  style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;"
                >
                  <label class="form-label" style="margin-bottom: 0;">B-Roll</label>

                  <button
                    type="button"
                    (click)="
                      openConfigHelp(
                        imageProvider === 'hybrid' || !imageProvider ? 'hybrid' : imageProvider
                      )
                    "
                    data-tooltip="Ver guía del Modo Híbrido y Proveedores B-Roll"
                    style="background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #a855f7; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; font-size: 0.7rem; font-weight: 700;"
                  >
                    ?
                  </button>
                </div>
                <select
                  class="form-select"
                  [(ngModel)]="imageProvider"
                  (ngModelChange)="saveSettings()"
                  name="imageProvider"
                >
                  <option value="">Auto (config .env)</option>
                  <option value="hybrid">Híbrido (Stock video, fallback IA imágenes)</option>
                  <option value="google-flow">Google Flow Bridge (Chrome Ext)</option>
                  <option value="gemini">Gemini IA — generar imágenes</option>
                  <option value="pexels">Pexels Stock</option>
                  <option value="pixabay">Pixabay Stock</option>
                  <option value="unsplash">Unsplash Stock (Fotos HD)</option>
                  <option value="nasa">NASA Library (Ciencia/Espacio)</option>
                  <option value="coverr">Coverr Video HD</option>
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
                  @for (mode of bgmModes; track mode.value) {
                    <option [value]="mode.value">{{ mode.label }}</option>
                  }
                </select>
              </div>

              <!-- Pista -->
              <div class="form-group">
                <label class="form-label">Pista</label>
                <div style="display: flex; gap: 6px; align-items: center;">
                  <select
                    class="form-select"
                    [(ngModel)]="bgmTrack"
                    (ngModelChange)="saveSettings()"
                    name="bgmTrack"
                    [disabled]="bgmMode === 'none' || bgmMode === 'tone' || bgmMode === 'random'"
                    style="flex: 1;"
                  >
                    <option value="">Auto (Buscar según tono)</option>

                    @if (bgmMode === 'specific') {
                      @for (track of bgmTracks; track track) {
                        <option [value]="track">{{ track }}</option>
                      }
                    }
                    @if (bgmMode === 'freesound') {
                      @for (preset of freesoundPresets; track preset) {
                        <option [value]="preset">{{ preset }}</option>
                      }
                    }
                  </select>

                  <button
                    type="button"
                    class="btn-secondary"
                    (click)="playBgmPreview()"
                    [disabled]="bgmMode === 'none' || loadingBgmPreview()"
                    style="padding: 6px 10px; height: 38px; display: flex; align-items: center; justify-content: center; min-width: 38px;"
                    [attr.data-tooltip]="
                      isPlayingBgm() ? 'Pausar preview' : 'Escuchar preview de pista'
                    "
                  >
                    @if (loadingBgmPreview()) {
                      <lucide-icon [img]="LoaderIcon" size="14" class="spin"></lucide-icon>
                    } @else if (isPlayingBgm()) {
                      <lucide-icon
                        [img]="SquareIcon"
                        size="14"
                        style="color: #ef4444;"
                      ></lucide-icon>
                    } @else {
                      <lucide-icon [img]="PlayIcon" size="14"></lucide-icon>
                    }
                  </button>
                </div>
              </div>
            </div>

            <!-- Audio hidden element for BGM preview -->
            <audio #bgmAudioPlayer style="display: none;"></audio>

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
                      @for (voice of ttsVoices; track voice.value) {
                        <option [value]="voice.value">{{ voice.label }}</option>
                      }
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
                    @for (style of ttsStyles; track style.value) {
                      <option [value]="style.value">{{ style.label }}</option>
                    }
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
                    @for (font of subtitleFonts; track font.value) {
                      <option [value]="font.value">{{ font.label }}</option>
                    }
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
                    @for (size of subtitleSizes; track size.value) {
                      <option [value]="size.value">{{ size.label }}</option>
                    }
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
                    @for (pos of subtitlePositions; track pos.value) {
                      <option [value]="pos.value">{{ pos.label }}</option>
                    }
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

              <!-- Vista Previa de Subtítulos -->
              <app-subtitle-preview
                [font]="subFont"
                [size]="subSize"
                [position]="subPosition"
                [primaryColor]="subPrimaryColor"
                [activeColor]="subActiveColor"
                [wordsPerBlock]="subWords"
                [uppercase]="subUppercase"
              ></app-subtitle-preview>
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

    <!-- Modal de Ayuda Interactivo -->
    <app-config-help-modal
      [guideKey]="activeHelpKey()"
      (closeModal)="closeConfigHelp()"
    ></app-config-help-modal>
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
  @ViewChild('bgmAudioPlayer') bgmAudioPlayer!: ElementRef<HTMLAudioElement>;

  jobService = inject(JobService);

  ZapIcon = Zap;
  SettingsIcon = Settings;
  RocketIcon = Rocket;
  LayersIcon = Layers;
  FileTextIcon = FileText;
  PlusIcon = Plus;
  Trash2Icon = Trash2;
  MicIcon = Mic;
  PlayIcon = Play;
  LoaderIcon = Loader;
  SquareIcon = Square;
  LightbulbIcon = Lightbulb;
  Volume2Icon = Volume2;
  TypeIcon = Type;
  ChevronDownIcon = ChevronDown;
  ChevronUpIcon = ChevronUp;

  loadingBgmPreview = signal(false);
  isPlayingBgm = signal(false);
  private currentBgmObjectURL: string | null = null;

  creationMode: 'single' | 'batch' = 'single';
  batchTopicBlocks: string[] = ['', ''];

  topic = '';
  webSearch = true;
  llmProvider = '';
  openrouterModel = '';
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

  presetOpenRouterModels = [
    '',
    'google/gemini-2.5-flash-lite',
    'deepseek/deepseek-v4-flash',
    'google/gemini-2.5-pro',
    'deepseek/deepseek-r1',
    'meta-llama/llama-3.3-70b-instruct',
    'openai/gpt-4o-mini',
    'openai/gpt-4o',
  ];

  isPresetOpenRouterModel(model?: string): boolean {
    if (model === undefined || model === null) {
      return true;
    }

    return this.presetOpenRouterModels.includes(model);
  }

  onOpenRouterModelSelect(value: string) {
    if (value === 'custom') {
      if (this.isPresetOpenRouterModel(this.openrouterModel)) {
        this.openrouterModel = 'custom';
      }
    } else {
      this.openrouterModel = value;
    }

    this.saveSettings();
  }

  bgmVolume = 0.3;
  bgmTracks: string[] = [];
  editScript = true;

  subtitleFonts = SUBTITLE_FONTS;
  subtitleSizes = SUBTITLE_SIZES;
  subtitlePositions = SUBTITLE_POSITIONS;
  ttsVoices = TTS_VOICES;
  ttsStyles = TTS_STYLES;
  bgmModes = BGM_MODES;
  freesoundPresets = FREESOUND_PRESETS;

  showAdvanced = signal(false);
  loading = signal(false);
  activeHelpKey = signal<string | null>(null);

  openConfigHelp(key: string) {
    this.activeHelpKey.set(key);
  }

  closeConfigHelp() {
    this.activeHelpKey.set(null);
  }

  @Output() generate = new EventEmitter<any>();

  ngOnInit() {
    this.loadSettings();
    this.jobService.getBgmTracks().subscribe({
      next: (res) => {
        this.bgmTracks = (res.tracks || []).map((t: any) => t.filename || t);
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

  playBgmPreview() {
    if (this.isPlayingBgm()) {
      if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
        this.bgmAudioPlayer.nativeElement.pause();
        this.bgmAudioPlayer.nativeElement.currentTime = 0;
      }

      this.isPlayingBgm.set(false);

      return;
    }

    if (this.bgmMode === 'none') return;

    this.loadingBgmPreview.set(true);

    this.jobService.previewBgm(this.bgmMode, this.bgmTrack, this.tone).subscribe({
      next: (blob) => {
        this.loadingBgmPreview.set(false);

        if (this.currentBgmObjectURL) {
          URL.revokeObjectURL(this.currentBgmObjectURL);
        }

        const objectUrl = URL.createObjectURL(blob);
        this.currentBgmObjectURL = objectUrl;

        if (this.bgmAudioPlayer && this.bgmAudioPlayer.nativeElement) {
          const audio = this.bgmAudioPlayer.nativeElement;
          audio.src = objectUrl;
          audio.volume = Math.max(0.15, Math.min(1, this.bgmVolume));

          audio.onended = () => {
            this.isPlayingBgm.set(false);
          };

          audio.onerror = () => {
            this.isPlayingBgm.set(false);
          };

          audio
            .play()
            .then(() => {
              this.isPlayingBgm.set(true);
            })
            .catch((err) => {
              console.warn('Error al reproducir preview de BGM:', err);
              this.isPlayingBgm.set(false);
            });
        }
      },
      error: (err) => {
        console.error('Error cargando preview de BGM:', err);
        this.loadingBgmPreview.set(false);
        this.isPlayingBgm.set(false);
      },
    });
  }

  saveSettings() {
    try {
      const settings = {
        webSearch: this.webSearch,
        llmProvider: this.llmProvider,
        openrouterModel: this.openrouterModel,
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

      // Guardar también en la base de datos SQLite del servidor
      this.jobService
        .saveSettings({
          DEFAULT_VOICE_INSTRUCTIONS: this.voiceInstructions,
          DEFAULT_SUBTITLE_FONT: this.subFont,
          DEFAULT_SUBTITLE_SIZE: this.subSize,
          DEFAULT_SUBTITLE_POSITION: this.subPosition,
          DEFAULT_SUBTITLE_PRIMARY_COLOR: this.subPrimaryColor,
          DEFAULT_SUBTITLE_ACTIVE_COLOR: this.subActiveColor,
          DEFAULT_SUBTITLE_WORDS_PER_BLOCK: this.subWords,
          DEFAULT_SUBTITLE_UPPERCASE: this.subUppercase,
        })
        .subscribe({ error: () => {} });
    } catch (e) {
      console.warn('Error guardando en localStorage:', e);
    }
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const s = JSON.parse(saved);
        if (s.webSearch !== undefined) this.webSearch = s.webSearch;
        if (s.llmProvider !== undefined) this.llmProvider = s.llmProvider;
        if (s.openrouterModel !== undefined) this.openrouterModel = s.openrouterModel;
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
      }
    } catch (e) {
      console.warn('Error cargando de localStorage:', e);
    }

    // Sincronizar desde la BD del backend si existen valores por defecto guardados
    this.jobService.getSettings().subscribe({
      next: (config) => {
        if (!localStorage.getItem(STORAGE_KEY)) {
          if (config.DEFAULT_VOICE_INSTRUCTIONS)
            this.voiceInstructions = config.DEFAULT_VOICE_INSTRUCTIONS;
          if (config.DEFAULT_SUBTITLE_FONT) this.subFont = config.DEFAULT_SUBTITLE_FONT;
          if (config.DEFAULT_SUBTITLE_SIZE) this.subSize = String(config.DEFAULT_SUBTITLE_SIZE);
          if (config.DEFAULT_SUBTITLE_POSITION) this.subPosition = config.DEFAULT_SUBTITLE_POSITION;
          if (config.DEFAULT_SUBTITLE_PRIMARY_COLOR)
            this.subPrimaryColor = config.DEFAULT_SUBTITLE_PRIMARY_COLOR;
          if (config.DEFAULT_SUBTITLE_ACTIVE_COLOR)
            this.subActiveColor = config.DEFAULT_SUBTITLE_ACTIVE_COLOR;
          if (config.DEFAULT_SUBTITLE_WORDS_PER_BLOCK)
            this.subWords = Number(config.DEFAULT_SUBTITLE_WORDS_PER_BLOCK);
          if (config.DEFAULT_SUBTITLE_UPPERCASE !== undefined)
            this.subUppercase = config.DEFAULT_SUBTITLE_UPPERCASE;
        }
      },
    });
  }

  addTopicBlock() {
    if (this.batchTopicBlocks.length < 5) {
      this.batchTopicBlocks.push('');
    }
  }

  removeTopicBlock(index: number) {
    if (this.batchTopicBlocks.length > 1) {
      this.batchTopicBlocks.splice(index, 1);
    }
  }

  getActiveBatchBlocksCount(): number {
    return this.batchTopicBlocks.filter((t) => t.trim() !== '').length;
  }

  onSubmit() {
    let parsedBatchTopics: string[] = [];

    if (this.creationMode === 'batch') {
      parsedBatchTopics = this.batchTopicBlocks
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      // Si por alguna razón los bloques están vacíos pero hay texto en batchTopics, usarlo como fallback
      if (parsedBatchTopics.length === 0 && this.batchTopics.trim()) {
        parsedBatchTopics = this.batchTopics
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
    } else {
      if (this.batchTopics.trim()) {
        parsedBatchTopics = this.batchTopics
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
    }

    if (this.creationMode === 'single' && !this.topic && parsedBatchTopics.length === 0) {
      return;
    }
    if (this.creationMode === 'batch' && parsedBatchTopics.length === 0) {
      return;
    }

    this.loading.set(true);
    const isBatch = parsedBatchTopics.length > 0 || this.batchVariations > 1;

    const payload: any = {
      topic: this.creationMode === 'single' ? this.topic : parsedBatchTopics[0],
      web_search: this.webSearch,
      llm_provider: this.llmProvider || undefined,
      openrouter_model:
        this.llmProvider === 'openrouter' &&
        this.openrouterModel &&
        this.openrouterModel !== 'custom'
          ? this.openrouterModel
          : undefined,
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

    this.generate.emit({
      payload,
      isBatch,
      onComplete: () => this.loading.set(false),
    });
  }
}
