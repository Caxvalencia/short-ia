import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Bot,
  Clapperboard,
  FileText,
  LucideAngularModule,
  Mic,
  RotateCw,
  Save,
  Smartphone,
  Sparkles,
} from 'lucide-angular';
import { Job } from '../../models/script.models';

@Component({
  selector: 'app-script-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (job) {
      <div class="card" style="margin-top: 24px;">
        <div
          style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
        >
          <h2
            style="font-family: var(--font-display); font-size: 1.25rem; display: flex; align-items: center; gap: 8px;"
          >
            <lucide-icon
              [img]="FileTextIcon"
              size="20"
              style="color: var(--accent-1);"
            ></lucide-icon>
            Guión y Hub de Edición de Escenas
          </h2>
          <span style="font-size: 0.85rem; color: var(--text-secondary);">
            {{ job.script_json?.escenas?.length || 0 }} escenas · ~{{
              job.script_json?.meta?.duracion_estimada_segundos
            }}s
          </span>
        </div>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          @for (escena of job.script_json?.escenas; track escena.id) {
            <div
              class="scene-card"
              style="background: rgba(18, 18, 30, 0.95); border: 1px solid rgba(255,255,255,0.15); border-radius: var(--radius); padding: 18px; box-shadow: 0 4px 20px rgba(0,0,0,0.5);"
            >
              <div
                style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px; margin-bottom: 14px;"
              >
                <span
                  class="scene-id"
                  style="font-size: 0.85rem; font-weight: 700; color: var(--accent-1);"
                  >Escena {{ escena.id }}</span
                >
                <span style="font-size: 0.8rem; color: var(--text-secondary);">
                  {{ escena.duracion_escena_segundos }}s planificados
                  {{
                    escena.duracion_audio_real_ms
                      ? '(' + (escena.duracion_audio_real_ms / 1000).toFixed(2) + 's real)'
                      : ''
                  }}
                </span>
              </div>

              <div
                class="scene-resource-grid"
                style="display: grid; grid-template-columns: 1fr 240px; gap: 16px; align-items: start;"
              >
                <!-- Columna Izquierda: Textos y Locución -->
                <div style="display: flex; flex-direction: column; gap: 12px;">
                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="MicIcon" size="14"></lucide-icon>
                      Texto de voz (narración)
                    </label>
                    <textarea
                      class="form-textarea"
                      rows="3"
                      [(ngModel)]="escena.texto_voz"
                      style="font-size: 0.9rem; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1);"
                    ></textarea>
                    @if (escena.audio_path) {
                      <audio
                        controls
                        [src]="'/api/jobs/' + job.id + '/scenes/' + escena.id + '/audio'"
                        style="width: 100%; height: 32px; margin-top: 6px;"
                      ></audio>
                    }
                  </div>

                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="SmartphoneIcon" size="14"></lucide-icon>
                      Texto en pantalla (subtítulo)
                    </label>
                    <input
                      class="form-input"
                      [(ngModel)]="escena.texto_pantalla"
                      style="font-size: 0.85rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25);"
                    />
                  </div>

                  <div>
                    <label
                      style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; display: flex; align-items: center; gap: 4px; margin-bottom: 4px;"
                    >
                      <lucide-icon [img]="ClapperboardIcon" size="14"></lucide-icon>
                      Prompt B-Roll
                    </label>
                    <textarea
                      class="form-textarea"
                      rows="2"
                      [(ngModel)]="escena.descripcion_visual_broll"
                      style="font-size: 0.82rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); border: 1px solid rgba(6, 182, 212, 0.25);"
                    ></textarea>
                  </div>
                </div>

                <!-- Columna Derecha: Preview Asset y Acciones -->
                <div style="display: flex; flex-direction: column; gap: 10px;">
                  <div
                    style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15);"
                  >
                    @if (escena.broll_preprocessed_path || escena.broll_path) {
                      @if (escena.broll_type === 'image' || isImageFile(escena.broll_path)) {
                        <img
                          [src]="'/api/jobs/' + job.id + '/scenes/' + escena.id + '/media'"
                          style="width: 100%; height: 100%; object-fit: cover;"
                        />
                      } @else {
                        <video
                          [src]="'/api/jobs/' + job.id + '/scenes/' + escena.id + '/media'"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          controls
                          playsinline
                        ></video>
                      }
                    } @else {
                      <div
                        style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.8rem;"
                      >
                        Sin preview
                      </div>
                    }
                  </div>

                  <button
                    class="btn-copy"
                    (click)="onIaGenerate(escena)"
                    style="width: 100%; justify-content: center; background: rgba(168, 85, 247, 0.15); border-color: rgba(168, 85, 247, 0.4); color: #a855f7; font-weight: 600; gap: 6px;"
                  >
                    <lucide-icon [img]="SparklesIcon" size="14"></lucide-icon>
                    Generar IA
                  </button>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Feedback de Ajustes IA -->
        <div style="margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--border);">
          <label
            style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 600; display: flex; align-items: center; gap: 6px; margin-bottom: 8px;"
          >
            <lucide-icon [img]="BotIcon" size="16" style="color: var(--accent-1);"></lucide-icon>
            Indicar error o ajuste a la IA para corregir el guión:
          </label>
          <textarea
            class="form-textarea"
            rows="2"
            [(ngModel)]="feedback"
            placeholder="Ej. 'se ha equivocado y puso harán para un evento pasado, cámbialo por hicieron'"
          ></textarea>
        </div>

        <div style="display: flex; gap: 12px; margin-top: 16px;">
          <button
            class="btn-primary"
            (click)="onContinue()"
            style="flex: 1; padding: 14px; gap: 8px;"
          >
            <lucide-icon [img]="SaveIcon" size="16"></lucide-icon>
            Guardar Cambios y Generar Video
          </button>

          <button
            class="btn-secondary"
            (click)="onRegenerateScript()"
            style="padding: 14px 24px; gap: 8px;"
          >
            <lucide-icon [img]="RotateCwIcon" size="16"></lucide-icon>
            Regenerar Guión con IA
          </button>
        </div>
      </div>
    }
  `,
})
export class ScriptEditorComponent {
  FileTextIcon = FileText;
  MicIcon = Mic;
  SmartphoneIcon = Smartphone;
  ClapperboardIcon = Clapperboard;
  SparklesIcon = Sparkles;
  SaveIcon = Save;
  RotateCwIcon = RotateCw;
  BotIcon = Bot;
  @Input() job: Job | null = null;
  @Output() continue = new EventEmitter<any>();
  @Output() regenerateScript = new EventEmitter<string>();
  @Output() generateIaBroll = new EventEmitter<{ sceneId: number; prompt: string }>();

  feedback = '';

  isImageFile(path?: string): boolean {
    if (!path) return false;
    return /\.(jpg|jpeg|png|webp)$/i.test(path);
  }

  onContinue() {
    this.continue.emit(this.job);
  }

  onRegenerateScript() {
    if (this.feedback.trim()) {
      this.regenerateScript.emit(this.feedback.trim());
    }
  }

  onIaGenerate(escena: any) {
    this.generateIaBroll.emit({
      sceneId: escena.id,
      prompt: escena.descripcion_visual_broll,
    });
  }
}
