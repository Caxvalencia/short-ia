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
      <div class="modal-overlay" (click)="close()">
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
              <div
                style="text-align: center; padding: 40px 20px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 8px;"
              >
                <span>No se encontraron resultados.</span>

                <span
                  style="font-size: 0.82rem; opacity: 0.75; max-width: 480px; margin: 0 auto; line-height: 1.4;"
                >
                  <strong>Consejo:</strong> Pexels y Pixabay funcionan mejor con palabras clave
                  cortas e inglés. Intenta buscar términos simples como <em>"stonefish"</em> o
                  <em>"underwater fish"</em> en lugar de la descripción visual completa.
                </span>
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
                  (mouseenter)="hoveredResult = result.url"
                  (mouseleave)="hoveredResult = null"
                >
                  <div style="position: relative; aspect-ratio: 9/16; overflow: hidden;">
                    <!-- Miniatura -->
                    @if (result.image && hoveredResult !== result.url) {
                      <img
                        [src]="result.image"
                        style="width: 100%; height: 100%; object-fit: cover;"
                        loading="lazy"
                      />
                    }
                    <!-- Video al hacer hover -->
                    @if (hoveredResult === result.url && result.download_url) {
                      <video
                        [src]="result.download_url"
                        style="width: 100%; height: 100%; object-fit: cover;"
                        autoplay
                        muted
                        loop
                        playsinline
                      ></video>
                    }
                    <!-- Badges inferior -->
                    <div
                      style="position: absolute; bottom: 4px; left: 4px; right: 4px; display: flex; justify-content: space-between; align-items: flex-end;"
                    >
                      @if (result.duration) {
                        <span
                          style="background: rgba(0,0,0,0.7); padding: 1px 5px; border-radius: 3px; font-size: 0.6rem; color: white;"
                        >
                          {{ result.duration }}s
                        </span>
                      }
                      <span
                        style="background: rgba(0,0,0,0.7); padding: 2px 5px; border-radius: 3px; font-size: 0.65rem; color: white; margin-left: auto;"
                      >
                        {{ result.source }}
                      </span>
                    </div>
                    <!-- Overlay de selección al hover -->
                    @if (hoveredResult === result.url) {
                      <div
                        style="position: absolute; inset: 0; border: 2px solid rgba(168,85,247,0.8); border-radius: var(--radius-sm); pointer-events: none;"
                      ></div>
                    }
                  </div>
                  <div
                    style="padding: 6px 8px; font-size: 0.7rem; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                    [title]="result.user || result.photographer || ''"
                  >
                    {{ result.user || result.photographer || 'Stock video' }}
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
  hoveredResult: string | null = null;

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
      .selectBrollVideo(this.jobId, this.sceneId, result.download_url, result.source)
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
