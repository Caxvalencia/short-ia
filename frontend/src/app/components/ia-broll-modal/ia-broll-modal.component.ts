import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Sparkles, X } from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-ia-broll-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    @if (isOpen) {
      <div
        class="modal-overlay"
        style="position: fixed; inset: 0; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1100; padding: 20px;"
        (click)="close()"
      >
        <div
          class="modal-card card"
          style="width: 100%; max-width: 550px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.15rem; background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0;"
            >
              🤖 Generar Imagen de Fondo con IA
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <div style="display: flex; flex-direction: column; gap: 14px;">
            <label style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 600;">
              Prompt / Descripción para la imagen (Gemini):
            </label>
            <textarea
              [(ngModel)]="prompt"
              name="prompt"
              rows="4"
              class="form-textarea"
              style="resize: vertical;"
              placeholder="Ej: Una vista aérea de una ciudad futurista al atardecer con luces neón..."
            ></textarea>
          </div>

          <div
            style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;"
          >
            <button class="btn-secondary" (click)="close()">Cancelar</button>
            <button
              class="btn-primary"
              (click)="submit()"
              [disabled]="generating"
              style="display: flex; align-items: center; gap: 6px; width: auto; margin: 0;"
            >
              <lucide-icon [img]="SparklesIcon" size="14"></lucide-icon>
              {{ generating ? 'Generando...' : 'Generar Imagen' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class IaBrollModalComponent {
  XIcon = X;
  SparklesIcon = Sparkles;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() sceneId: number | null = null;
  @Input() defaultPrompt = '';
  @Output() closeEvent = new EventEmitter<void>();
  @Output() generated = new EventEmitter<void>();

  prompt = '';
  generating = false;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ngOnChanges() {
    if (this.isOpen && this.defaultPrompt) {
      this.prompt = this.defaultPrompt;
    }
  }

  close() {
    this.closeEvent.emit();
  }

  submit() {
    if (!this.jobId || this.sceneId === null || !this.prompt.trim()) return;
    this.generating = true;
    this.jobService.regenerateBrollIa(this.jobId, this.sceneId, this.prompt).subscribe({
      next: () => {
        this.toast.success('¡Imagen generada con IA! El B-roll se actualizará pronto.');
        this.generated.emit();
        this.close();
        this.generating = false;
      },
      error: (err) => {
        this.toast.error(err.error?.error || 'Error al generar imagen con IA');
        this.generating = false;
      },
    });
  }
}
