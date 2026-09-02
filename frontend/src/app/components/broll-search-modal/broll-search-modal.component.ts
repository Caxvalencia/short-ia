import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ExternalLink,
  Film,
  Folder,
  Image as ImageIcon,
  LucideAngularModule,
  RotateCw,
  Search,
  Video,
  X,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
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
          style="width: 100%; max-width: 860px; max-height: 90vh; display: flex; flex-direction: column; background: var(--bg-modal); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);"
          (click)="$event.stopPropagation()"
        >
          <!-- Header -->
          <div
            style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 12px;"
          >
            <div style="display: flex; align-items: center; gap: 12px;">
              <h3
                style="font-family: var(--font-display); font-size: 1.15rem; background: linear-gradient(135deg, #a855f7, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0;"
              >
                {{ i18n.t('brollSearch.title') }}
              </h3>
            </div>

            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Pestañas: Stock Online vs Biblioteca Local -->
          <div
            style="display: flex; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 10px;"
          >
            <button
              type="button"
              (click)="setTab('stock')"
              [style.background]="
                activeTab === 'stock'
                  ? 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(6,182,212,0.2))'
                  : 'transparent'
              "
              [style.borderColor]="activeTab === 'stock' ? 'var(--accent-1)' : 'transparent'"
              [style.color]="
                activeTab === 'stock' ? 'var(--text-primary)' : 'var(--text-secondary)'
              "
              style="display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 8px; border: 1px solid; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease;"
            >
              <lucide-icon [img]="VideoIcon" size="15"></lucide-icon>
              {{ i18n.t('brollSearch.tabStock') }}
            </button>

            <button
              type="button"
              (click)="setTab('library')"
              [style.background]="
                activeTab === 'library'
                  ? 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(56,189,248,0.2))'
                  : 'transparent'
              "
              [style.borderColor]="activeTab === 'library' ? '#06b6d4' : 'transparent'"
              [style.color]="activeTab === 'library' ? '#38bdf8' : 'var(--text-secondary)'"
              style="display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 8px; border: 1px solid; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease;"
            >
              <lucide-icon [img]="FolderIcon" size="15"></lucide-icon>
              {{ i18n.t('brollSearch.tabLibrary') }}

              @if (libraryTotal > 0) {
                <span
                  style="background: rgba(6,182,212,0.25); color: #38bdf8; font-size: 0.7rem; padding: 1px 6px; border-radius: 999px; font-weight: 700;"
                >
                  {{ libraryTotal }}
                </span>
              }
            </button>
          </div>

          <!-- CONTENIDO: Pestaña STOCK ONLINE -->
          @if (activeTab === 'stock') {
            <!-- Búsqueda y Filtro de Proveedores -->
            <div style="display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap;">
              <input
                type="text"
                [(ngModel)]="query"
                name="query"
                class="form-input"
                placeholder="Ej: neon cyberpunk, space galaxy, underwater..."
                style="flex: 1; min-width: 220px; margin: 0;"
                (keydown.enter)="searchStock()"
              />

              <select
                class="form-select"
                [(ngModel)]="selectedProvider"
                (change)="onProviderChange()"
                style="width: 170px; margin: 0; cursor: pointer;"
              >
                <option value="all">{{ i18n.t('brollSearch.allProviders') }}</option>
                <option value="pexels">Pexels Stock</option>
                <option value="pixabay">Pixabay Stock</option>
                <option value="coverr">Coverr Video HD</option>
                <option value="nasa">NASA Library</option>
                <option value="unsplash">Unsplash Fotos</option>
              </select>

              <button
                class="btn-primary"
                (click)="searchStock()"
                [disabled]="searching"
                style="width: auto; padding: 0 20px; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="SearchIcon" size="16"></lucide-icon>
                {{ searching ? i18n.t('brollSearch.searching') : i18n.t('brollSearch.searchBtn') }}
              </button>
            </div>

            <!-- Resultados Stock -->
            <div style="flex: 1; overflow-x: hidden; overflow-y: auto;">
              @if (results.length === 0 && !searching && searched) {
                <div
                  style="text-align: center; padding: 40px 20px; color: var(--text-secondary); display: flex; flex-direction: column; gap: 8px;"
                >
                  <span>{{ i18n.t('brollSearch.noResults') }}</span>
                  <span
                    style="font-size: 0.82rem; opacity: 0.75; max-width: 480px; margin: 0 auto; line-height: 1.4;"
                  >
                    <strong>{{ i18n.t('brollSearch.tipPrefix') }}</strong>
                    {{ i18n.t('brollSearch.tipBody') }}
                  </span>
                </div>
              }
              @if (searching) {
                <div
                  style="text-align: center; padding: 48px 20px; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;"
                >
                  <lucide-icon
                    [img]="RotateCwIcon"
                    size="24"
                    style="display: inline-block; animation: spin 1s linear infinite; color: var(--accent-1);"
                  ></lucide-icon>

                  <span style="font-size: 0.88rem; font-weight: 500;">
                    {{ i18n.t('brollSearch.loadingMsg') }}
                  </span>
                </div>
              }
              <div
                style="display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 12px;"
              >
                @for (result of results; track result.url) {
                  <div
                    class="broll-result-card"
                    style="cursor: pointer; border: 2px solid transparent; border-radius: var(--radius-sm); transition: border-color 0.2s, transform 0.2s; background: rgba(0,0,0,0.3); position: relative; overflow: visible;"
                    (click)="selectStockVideo(result)"
                    (mouseenter)="hoveredResult = result.url"
                    (mouseleave)="hoveredResult = null"
                  >
                    <!-- Contenedor miniatura -->
                    <div
                      style="position: relative; aspect-ratio: 9/16; overflow: hidden; border-radius: var(--radius-sm);"
                    >
                      @if (result.image && hoveredResult !== result.url) {
                        <img
                          [src]="result.image"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                        />
                      } @else if (
                        !result.image && hoveredResult !== result.url && result.download_url
                      ) {
                        <video
                          [src]="result.download_url + '#t=0.1'"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          muted
                          preload="metadata"
                          playsinline
                          referrerpolicy="no-referrer"
                        ></video>
                      }

                      @if (
                        hoveredResult === result.url &&
                        result.download_url &&
                        result.source !== 'unsplash' &&
                        result.source !== 'nasa'
                      ) {
                        <video
                          [src]="result.download_url"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          autoplay
                          muted
                          loop
                          playsinline
                          referrerpolicy="no-referrer"
                        ></video>
                      }

                      @if (
                        hoveredResult === result.url &&
                        (result.source === 'unsplash' || result.source === 'nasa')
                      ) {
                        <img
                          [src]="result.image || result.download_url"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          referrerpolicy="no-referrer"
                        />
                      }

                      <!-- Badges inferior -->
                      <div
                        style="position: absolute; bottom: 4px; left: 4px; right: 4px; display: flex; justify-content: space-between; align-items: flex-end; z-index: 2;"
                      >
                        @if (result.duration) {
                          <span
                            style="background: rgba(0,0,0,0.75); padding: 1px 5px; border-radius: 3px; font-size: 0.6rem; color: white;"
                          >
                            {{ result.duration }}s
                          </span>
                        }
                        <span
                          style="background: rgba(0,0,0,0.75); padding: 2px 6px; border-radius: 3px; font-size: 0.65rem; color: #a855f7; font-weight: 600; margin-left: auto; text-transform: capitalize;"
                        >
                          {{ result.source }}
                        </span>
                      </div>

                      @if (hoveredResult === result.url) {
                        <div
                          style="position: absolute; inset: 0; border: 2px solid rgba(168,85,247,0.8); border-radius: var(--radius-sm); pointer-events: none; z-index: 5;"
                        ></div>
                      }
                    </div>

                    <!-- Enlace flotante a web externa -->
                    @if (result.url) {
                      <a
                        [href]="result.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        (click)="$event.stopPropagation()"
                        [attr.data-tooltip]="i18n.t('brollSearch.viewOnWeb')"
                        class="tooltip-bottom"
                        style="position: absolute; top: 6px; right: 6px; z-index: 50; background: rgba(0,0,0,0.85); color: #38bdf8; border: 1px solid rgba(56,189,248,0.5); padding: 4px 6px; border-radius: 6px; display: flex; align-items: center; justify-content: center; text-decoration: none; backdrop-filter: blur(4px);"
                      >
                        <lucide-icon [img]="ExternalLinkIcon" size="12"></lucide-icon>
                      </a>
                    }

                    <!-- Footer -->
                    <div
                      style="padding: 6px 8px; font-size: 0.7rem; color: var(--text-secondary); display: flex; align-items: center; justify-content: space-between; gap: 4px; position: relative; overflow: visible;"
                    >
                      <span
                        style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;"
                        [title]="result.user || result.photographer || ''"
                      >
                        {{ result.user || result.photographer || 'Stock video' }}
                      </span>
                      @if (result.url) {
                        <a
                          [href]="result.url"
                          target="_blank"
                          rel="noopener noreferrer"
                          (click)="$event.stopPropagation()"
                          class="tooltip-left"
                          style="color: var(--accent-1); text-decoration: none; display: flex; align-items: center;"
                          [attr.data-tooltip]="i18n.t('brollSearch.openInProvider')"
                        >
                          <lucide-icon [img]="ExternalLinkIcon" size="12"></lucide-icon>
                        </a>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- CONTENIDO: Pestaña BIBLIOTECA LOCAL -->
          @if (activeTab === 'library') {
            <!-- Búsqueda y Filtro de Medios Locales -->
            <div style="display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap;">
              <input
                type="text"
                [(ngModel)]="libraryQuery"
                name="libraryQuery"
                class="form-input"
                [placeholder]="i18n.t('brollSearch.libraryPlaceholder')"
                style="flex: 1; min-width: 220px; margin: 0;"
                (input)="onLibrarySearchInput()"
                (keydown.enter)="searchLibrary()"
              />

              <select
                class="form-select"
                [(ngModel)]="selectedMediaType"
                (change)="searchLibrary()"
                style="width: 160px; margin: 0; cursor: pointer;"
              >
                <option value="all">{{ i18n.t('brollSearch.filterAll') }}</option>
                <option value="video">{{ i18n.t('brollSearch.filterVideo') }}</option>
                <option value="image">{{ i18n.t('brollSearch.filterImage') }}</option>
              </select>

              <button
                class="btn-primary"
                (click)="searchLibrary()"
                [disabled]="loadingLibrary"
                style="width: auto; padding: 0 20px; display: flex; align-items: center; gap: 6px;"
              >
                <lucide-icon [img]="SearchIcon" size="16"></lucide-icon>
                {{
                  loadingLibrary ? i18n.t('brollSearch.searching') : i18n.t('brollSearch.searchBtn')
                }}
              </button>
            </div>

            <!-- Lista de Medios Locales -->
            <div style="flex: 1; overflow-x: hidden; overflow-y: auto;">
              @if (libraryItems.length === 0 && !loadingLibrary) {
                <div
                  style="text-align: center; padding: 48px 20px; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; gap: 10px;"
                >
                  <lucide-icon
                    [img]="FolderIcon"
                    size="36"
                    style="color: var(--text-muted); opacity: 0.6;"
                  ></lucide-icon>
                  <span style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary);">
                    {{ i18n.t('brollSearch.libraryEmpty') }}
                  </span>
                  <span
                    style="font-size: 0.82rem; opacity: 0.75; max-width: 460px; line-height: 1.4;"
                  >
                    {{ i18n.t('brollSearch.libraryEmptyHint') }}
                  </span>
                </div>
              }
              @if (loadingLibrary) {
                <div
                  style="text-align: center; padding: 48px 20px; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;"
                >
                  <lucide-icon
                    [img]="RotateCwIcon"
                    size="24"
                    style="display: inline-block; animation: spin 1s linear infinite; color: #06b6d4;"
                  ></lucide-icon>
                  <span style="font-size: 0.88rem; font-weight: 500;">
                    {{ i18n.t('brollSearch.loadingLibrary') }}
                  </span>
                </div>
              }

              <div
                style="display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 12px;"
              >
                @for (item of libraryItems; track item.id) {
                  <div
                    class="broll-result-card"
                    style="cursor: pointer; border: 2px solid transparent; border-radius: var(--radius-sm); transition: all 0.2s ease; background: rgba(0,0,0,0.3); position: relative; overflow: visible; display: flex; flex-direction: column;"
                    (click)="selectLibraryItem(item)"
                    (mouseenter)="hoveredResult = item.id"
                    (mouseleave)="hoveredResult = null"
                  >
                    <!-- Contenedor miniatura 9:16 -->
                    <div
                      style="position: relative; aspect-ratio: 9/16; overflow: hidden; border-radius: var(--radius-sm); background: #000;"
                    >
                      @if (item.type === 'image') {
                        <img
                          [src]="item.mediaUrl"
                          style="width: 100%; height: 100%; object-fit: cover;"
                          loading="lazy"
                        />
                      } @else {
                        @if (hoveredResult === item.id) {
                          <video
                            [src]="item.mediaUrl"
                            style="width: 100%; height: 100%; object-fit: cover;"
                            autoplay
                            muted
                            loop
                            playsinline
                          ></video>
                        } @else {
                          <video
                            [src]="item.mediaUrl + '#t=0.1'"
                            style="width: 100%; height: 100%; object-fit: cover;"
                            muted
                            preload="metadata"
                            playsinline
                          ></video>
                        }
                      }

                      <!-- Badges superiores -->
                      <div
                        style="position: absolute; top: 6px; left: 6px; right: 6px; display: flex; justify-content: space-between; align-items: center; z-index: 2;"
                      >
                        <span
                          style="background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); padding: 2px 6px; border-radius: 4px; font-size: 0.65rem; color: #38bdf8; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;"
                        >
                          <lucide-icon [img]="FilmIcon" size="10"></lucide-icon>
                          {{
                            i18n.t('brollSearch.sceneTakeBadge', {
                              scene: item.sceneId,
                              take: item.takeIndex + 1,
                            })
                          }}
                        </span>

                        <span
                          style="background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); padding: 2px 6px; border-radius: 4px; font-size: 0.62rem; color: #a855f7; font-weight: 600; text-transform: uppercase;"
                        >
                          {{ item.source }}
                        </span>
                      </div>

                      <!-- Overlay hover -->
                      @if (hoveredResult === item.id) {
                        <div
                          style="position: absolute; inset: 0; border: 2px solid rgba(6,182,212,0.85); border-radius: var(--radius-sm); pointer-events: none; z-index: 5;"
                        ></div>
                      }
                    </div>

                    <!-- Footer con info de proyecto y descripción -->
                    <div
                      style="padding: 6px 8px; font-size: 0.7rem; color: var(--text-secondary); display: flex; flex-direction: column; gap: 2px;"
                    >
                      <span
                        style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: var(--text-primary);"
                        [title]="item.jobTopic"
                      >
                        {{ item.jobTopic || 'Proyecto' }}
                      </span>
                      @if (item.description) {
                        <span
                          style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.66rem; opacity: 0.8;"
                          [title]="item.description"
                        >
                          {{ item.description }}
                        </span>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Footer Modal -->
          <div
            style="display: flex; justify-content: flex-end; margin-top: 16px; border-top: 1px solid var(--border); padding-top: 12px;"
          >
            <button class="btn-secondary" (click)="close()">{{ i18n.t('common.close') }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BrollSearchModalComponent implements OnChanges, OnDestroy {
  XIcon = X;
  SearchIcon = Search;
  ExternalLinkIcon = ExternalLink;
  RotateCwIcon = RotateCw;
  FolderIcon = Folder;
  VideoIcon = Video;
  ImageIcon = ImageIcon;
  FilmIcon = Film;

  i18n = inject(I18nService);

  @Input() isOpen = false;
  @Input() jobId: string | null = null;
  @Input() sceneId: number | null = null;
  @Input() defaultQuery = '';
  @Input() brollIndex?: number | null = null;
  @Input() defaultTab: 'stock' | 'library' = 'stock';

  @Output() closeEvent = new EventEmitter<void>();
  @Output() selected = new EventEmitter<void>();

  activeTab: 'stock' | 'library' = 'stock';

  // Stock
  query = '';
  selectedProvider = 'all';
  results: any[] = [];
  searching = false;
  searched = false;

  // Library
  libraryQuery = '';
  selectedMediaType = 'all';
  libraryItems: any[] = [];
  libraryTotal = 0;
  loadingLibrary = false;
  private searchTimeout: any = null;

  hoveredResult: string | null = null;

  constructor(
    private jobService: JobService,
    private toast: ToastService,
  ) {}

  ngOnChanges(changes?: SimpleChanges) {
    if (changes && changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    } else if (this.isOpen) {
      document.body.style.overflow = 'hidden';
    }

    if (this.isOpen) {
      if (this.defaultTab) {
        this.activeTab = this.defaultTab;
      }

      if (this.defaultQuery && !this.query) {
        this.query = this.defaultQuery;
      }

      if (this.activeTab === 'library' || this.libraryItems.length === 0) {
        this.searchLibrary();
      }
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
  }

  setTab(tab: 'stock' | 'library') {
    this.activeTab = tab;

    if (tab === 'library' && this.libraryItems.length === 0) {
      this.searchLibrary();
    }
  }

  onProviderChange() {
    this.searchStock();
  }

  close() {
    document.body.style.overflow = '';
    this.closeEvent.emit();
  }

  searchStock() {
    if (!this.query.trim() || !this.jobId || this.sceneId === null) return;
    this.searching = true;
    this.searched = false;
    this.jobService
      .searchBroll(this.query, this.jobId, this.sceneId, this.selectedProvider)
      .subscribe({
        next: (res) => {
          this.results = res.results || [];
          this.searching = false;
          this.searched = true;
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('brollSearch.searchError'));
          this.searching = false;
          this.searched = true;
        },
      });
  }

  selectStockVideo(result: any) {
    if (!this.jobId || this.sceneId === null) return;
    this.jobService
      .selectBrollVideo(
        this.jobId,
        this.sceneId,
        result.download_url,
        result.source,
        this.brollIndex !== null && this.brollIndex !== undefined ? this.brollIndex : undefined,
      )
      .subscribe({
        next: () => {
          this.toast.success(this.i18n.t('brollSearch.assignedSuccess'));
          this.selected.emit();
          this.close();
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('brollSearch.assignedError'));
        },
      });
  }

  onLibrarySearchInput() {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    this.searchTimeout = setTimeout(() => {
      this.searchLibrary();
    }, 300);
  }

  searchLibrary() {
    this.loadingLibrary = true;

    this.jobService.getMediaLibrary(this.libraryQuery, this.selectedMediaType).subscribe({
      next: (res) => {
        this.libraryItems = res.items || [];
        this.libraryTotal = res.total || this.libraryItems.length;
        this.loadingLibrary = false;
      },
      error: () => {
        this.loadingLibrary = false;
      },
    });
  }

  selectLibraryItem(item: any) {
    if (!this.jobId || this.sceneId === null) return;

    this.jobService
      .assignLibraryMedia(
        this.jobId,
        this.sceneId,
        {
          filePath: item.filePath,
          sourceJobId: item.jobId,
          sourceSceneId: item.sceneId,
          sourceBrollIndex: item.takeIndex,
          source: item.source,
        },
        this.brollIndex !== null && this.brollIndex !== undefined ? this.brollIndex : undefined,
      )
      .subscribe({
        next: () => {
          this.toast.success(this.i18n.t('brollSearch.assignedSuccess'));
          this.selected.emit();
          this.close();
        },
        error: (err) => {
          this.toast.error(err.error?.error || this.i18n.t('brollSearch.assignedError'));
        },
      });
  }
}
