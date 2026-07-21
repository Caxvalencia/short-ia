import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Search, X } from 'lucide-angular';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-broll-search-modal',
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
          style="width: 100%; max-width: 750px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <h3
              style="font-family: var(--font-display); font-size: 1.15rem; background: linear-gradient(135deg, #a855f7, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0;"
            >
              Buscar Video de Stock
            </h3>
            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Búsqueda -->
          <div style="display: flex; gap: 10px; margin-bottom: 16px;">
            <input
              type="text"
              [(ngModel)]="query"
              name="query"
              class="form-input"
              placeholder="Ej: neon cyberpunk hacking computer..."
              style="flex: 1; margin: 0;"
              (keydown.enter)="search()"
            />
            <button
              class="btn-primary"
              (click)="search()"
              [disabled]="searching"
              style="width: auto; padding: 0 20px; display: flex; align-items: center; gap: 6px;"
            >
              <lucide-icon [img]="SearchIcon" size="16"></lucide-icon>
              {{ searching ? 'Buscando...' : 'Buscar' }}
            </button>
          </div>

          <!-- Resultados -->
          <div style="flex: 1; overflow-y: auto;">
            @if (results.length === 0 && !searching && searched) {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                No se encontraron resultados. Intenta con otras palabras.
              </div>
            }
            @if (searching) {
              <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                ⏳ Buscando en Pexels y Pixabay...
              </div>
            }
            <div
              style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px;"
            >
              @for (result of results; track result.url) {
                <div
                  class="broll-result-card"
                  style="cursor: pointer; border: 2px solid transparent; border-radius: var(--radius-sm); overflow: hidden; transition: border-color 0.2s, transform 0.2s; background: rgba(0,0,0,0.3);"
                  (click)="selectVideo(result)"
                >
                  <div style="position: relative; aspect-ratio: 9/16; overflow: hidden;">
                    @if (result.thumbnail) {
                      <img
                        [src]="result.thumbnail"
                        style="width: 100%; height: 100%; object-fit: cover;"
                        loading="lazy"
                      />
                    }
                    <div
                      style="position: absolute; bottom: 4px; right: 4px; background: rgba(0,0,0,0.7); padding: 2px 5px; border-radius: 3px; font-size: 0.65rem; color: white;"
                    >
                      {{ result.source }}
                    </div>
                  </div>
                  <div
                    style="padding: 6px; font-size: 0.72rem; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                  >
                    {{ result.title || 'Sin título' }}
                  </div>
                </div>
              }
            </div>
          </div>

          <div
            style="display: flex; justify-content: flex-end; margin-top: 16px; border-top: 1px solid var(--border); padding-top: 12px;"
          >
            <button class="btn-secondary" (click)="close()">Cerrar</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BrollSearchModalComponent {
  XIcon = X;
  SearchIcon = Search;

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() sceneId: number | null = null;
  @Input() defaultQuery = '';
  @Output() closeEvent = new EventEmitter<void>();
  @Output() selected = new EventEmitter<void>();

  query = '';
  results: any[] = [];
  searching = false;
  searched = false;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ngOnChanges() {
    if (this.isOpen && this.defaultQuery) {
      this.query = this.defaultQuery;
      this.results = [];
      this.searched = false;
    }
  }

  close() {
    this.closeEvent.emit();
  }

  search() {
    if (!this.query.trim() || !this.jobId || this.sceneId === null) return;
    this.searching = true;
    this.searched = false;
    this.jobService.searchBroll(this.query, this.jobId, this.sceneId).subscribe({
      next: (res) => {
        this.results = res.results || [];
        this.searching = false;
        this.searched = true;
      },
      error: (err) => {
        this.toast.error(err.error?.error || 'Error al buscar videos de stock');
        this.searching = false;
        this.searched = true;
      },
    });
  }

  selectVideo(result: any) {
    if (!this.jobId || this.sceneId === null) return;
    this.jobService
      .selectBrollVideo(this.jobId, this.sceneId, result.url, result.source)
      .subscribe({
        next: () => {
          this.toast.success('¡B-Roll asignado a la escena!');
          this.selected.emit();
          this.close();
        },
        error: (err) => {
          this.toast.error(err.error?.error || 'Error al asignar B-Roll');
        },
      });
  }
}
