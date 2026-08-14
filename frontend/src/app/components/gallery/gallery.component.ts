import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import {
  Download,
  Film,
  Folder,
  Image,
  LucideAngularModule,
  RefreshCw,
  Share2,
  Trash2,
  Type,
  Youtube,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';
import { BrollSearchModalComponent } from '../broll-search-modal/broll-search-modal.component';
import { IaBrollModalComponent } from '../ia-broll-modal/ia-broll-modal.component';
import { MetadataModalComponent } from '../metadata-modal/metadata-modal.component';
import { RerenderModalComponent } from '../rerender-modal/rerender-modal.component';
import { ResourcesModalComponent } from '../resources-modal/resources-modal.component';
import { YoutubeModalComponent } from '../youtube-modal/youtube-modal.component';
import { ConfirmModalComponent } from '../confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    MetadataModalComponent,
    YoutubeModalComponent,
    RerenderModalComponent,
    ResourcesModalComponent,
    IaBrollModalComponent,
    BrollSearchModalComponent,
    ConfirmModalComponent,
  ],
  template: `
    <div style="margin-top: 24px;">
      <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;"
      >
        <h2
          style="font-family: var(--font-display); font-size: 1.5rem; display: flex; align-items: center; gap: 8px; margin: 0;"
        >
          {{ i18n.t('gallery.title') }}
        </h2>

        <button
          class="btn-primary"
          (click)="loadGallery()"
          style="display: flex; align-items: center; gap: 6px;"
        >
          <lucide-icon [img]="RefreshCwIcon" size="14"></lucide-icon>
          {{ i18n.t('gallery.refreshBtn') }}
        </button>
      </div>

      <p style="color: var(--text-secondary); font-size: 0.88rem; margin: 0 0 20px;">
        {{ i18n.t('gallery.subtitle') }}
      </p>

      @if (loading()) {
        <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
          <lucide-icon [img]="RefreshCwIcon" size="14"></lucide-icon>
          {{ i18n.t('gallery.loading') }}
        </div>
      } @else {
        <div class="gallery-grid">
          @for (video of galleryVideos(); track video.id) {
            <div
              class="card"
              style="padding: 16px; display: flex; flex-direction: column; gap: 12px;"
            >
              <!-- Video Reproductor -->
              <div
                style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid var(--border);"
              >
                <video
                  [src]="video.stream_url"
                  controls
                  preload="metadata"
                  playsinline
                  style="width: 100%; height: 100%; object-fit: cover;"
                ></video>
                <div
                  style="position: absolute; top: 8px; left: 8px; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); padding: 2px 8px; border-radius: 4px; font-size: 0.65rem; font-weight: 700; color: white; display: flex; align-items: center; gap: 4px;"
                >
                  ▶ SHORT
                </div>
              </div>

              <div>
                <h4
                  style="font-size: 0.95rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0 0 4px;"
                  [title]="video.title || video.topic"
                >
                  {{ video.title || video.topic }}
                </h4>
                <p
                  style="font-size: 0.78rem; color: var(--text-secondary); margin: 0 0 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                  [title]="video.topic"
                >
                  {{ video.topic }}
                </p>
                <p style="font-size: 0.75rem; color: var(--text-muted); margin: 0;">
                  {{ video.created_at | date: 'd-MMM, hh:mm a' }}
                </p>
              </div>

              <!-- Descargar + ID Badge -->
              <div style="display: flex; gap: 8px; align-items: center;">
                <a
                  [href]="video.download_url"
                  download
                  class="btn-primary"
                  style="flex: 1; min-width: 90px; text-decoration: none; text-align: center; font-size: 0.78rem; padding: 6px 8px; display: flex; align-items: center; justify-content: center; gap: 4px;"
                  [title]="i18n.t('gallery.downloadTitle')"
                >
                  <lucide-icon [img]="DownloadIcon" size="14"></lucide-icon>
                  {{ i18n.t('gallery.downloadBtn') }}
                </a>
                <span
                  style="font-size: 0.72rem; color: var(--text-muted); background: rgba(255,255,255,0.06); padding: 6px 10px; border-radius: 6px; border: 1px solid var(--border);"
                >
                  {{ video.id.slice(0, 8) }}
                </span>
              </div>

              <!-- Barra de 6 Botones de Acciones -->
              <div
                style="display: flex; gap: 6px; align-items: center; justify-content: space-between;"
              >
                <button
                  class="btn-secondary"
                  (click)="openJobDetail(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center; background: rgba(168, 85, 247, 0.08); border-color: rgba(168, 85, 247, 0.25); color: var(--accent-1);"
                  [attr.data-tooltip]="i18n.t('gallery.subtitlesTooltip')"
                >
                  <lucide-icon [img]="TypeIcon" size="14"></lucide-icon>
                </button>

                <button
                  class="btn-secondary"
                  (click)="openRerenderModal(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center; background: rgba(236, 72, 153, 0.08); border-color: rgba(236, 72, 153, 0.25); color: #ec4899;"
                  [attr.data-tooltip]="i18n.t('gallery.rerenderTooltip')"
                >
                  <lucide-icon [img]="FilmIcon" size="14"></lucide-icon>
                </button>

                <button
                  class="btn-secondary"
                  (click)="openMetadataModal(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center;"
                  [attr.data-tooltip]="i18n.t('gallery.socialTooltip')"
                >
                  <lucide-icon [img]="Share2Icon" size="14"></lucide-icon>
                </button>

                <button
                  class="btn-secondary"
                  (click)="openYoutubeModal(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center; background: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.25); color: #ef4444;"
                  [attr.data-tooltip]="i18n.t('gallery.youtubeTooltip')"
                >
                  <lucide-icon [img]="YoutubeIcon" size="14"></lucide-icon>
                </button>

                <button
                  class="btn-secondary"
                  (click)="openResourcesModal(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center; background: rgba(6,182,212,0.08); border-color: rgba(6,182,212,0.25); color: var(--accent-2);"
                  [attr.data-tooltip]="i18n.t('gallery.resourcesTooltip')"
                >
                  <lucide-icon [img]="FolderIcon" size="14"></lucide-icon>
                </button>

                <button
                  class="btn-secondary"
                  (click)="deleteJob(video.id)"
                  style="padding: 6px; flex: 1; display: flex; align-items: center; justify-content: center; color: #ef4444;"
                  [attr.data-tooltip]="i18n.t('gallery.deleteTooltip')"
                >
                  <lucide-icon [img]="Trash2Icon" size="14"></lucide-icon>
                </button>
              </div>
            </div>
          } @empty {
            <div
              class="card"
              style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);"
            >
              <div style="font-size: 2rem; margin-bottom: 8px;">🎬</div>
              {{ i18n.t('gallery.emptyTitle') }}<br />
              {{ i18n.t('gallery.emptySubtitle') }}
            </div>
          }
        </div>
      }
    </div>

    <!-- Modales -->
    <app-metadata-modal
      [isOpen]="isMetadataOpen"
      [jobId]="selectedJobId"
      [entregables]="selectedEntregables"
      (closeEvent)="isMetadataOpen = false"
    ></app-metadata-modal>

    <app-youtube-modal
      [isOpen]="isYoutubeOpen"
      [jobId]="selectedJobId"
      (closeEvent)="isYoutubeOpen = false"
    ></app-youtube-modal>

    <app-rerender-modal
      [isOpen]="isRerenderOpen"
      [jobId]="selectedJobId"
      (closeEvent)="isRerenderOpen = false"
      (rerenderStarted)="onRerenderStarted($event)"
    ></app-rerender-modal>

    <app-resources-modal
      [isOpen]="isResourcesOpen"
      [jobId]="selectedJobId"
      [reloadTrigger]="resourcesReloadTrigger"
      (closeEvent)="isResourcesOpen = false"
      (openIaBroll)="onOpenIaBrollFromResources($event)"
      (openBrollSearch)="onOpenBrollSearchFromResources($event)"
      (resourceUpdated)="loadGallery()"
    ></app-resources-modal>

    <app-ia-broll-modal
      [isOpen]="isIaBrollOpen"
      [jobId]="selectedJobId"
      [sceneId]="selectedSceneId"
      [defaultPrompt]="selectedPrompt"
      (closeEvent)="isIaBrollOpen = false"
      (generated)="onIaBrollGeneratedFromResources()"
    ></app-ia-broll-modal>

    <app-broll-search-modal
      [isOpen]="isBrollSearchOpen"
      [jobId]="selectedJobId"
      [sceneId]="selectedSceneId"
      [defaultQuery]="selectedQuery"
      (closeEvent)="isBrollSearchOpen = false"
      (selected)="onBrollSelectedFromResources()"
    ></app-broll-search-modal>

    <app-confirm-modal
      [isOpen]="isDeleteConfirmOpen"
      [title]="i18n.t('gallery.confirmDeleteTitle')"
      [message]="i18n.t('gallery.confirmDelete')"
      (confirm)="confirmDeleteJob()"
      (cancel)="isDeleteConfirmOpen = false"
    ></app-confirm-modal>
  `,
})
export class GalleryComponent implements OnInit {
  ImageIcon = Image;
  DownloadIcon = Download;
  Share2Icon = Share2;
  YoutubeIcon = Youtube;
  Trash2Icon = Trash2;
  FilmIcon = Film;
  FolderIcon = Folder;
  RefreshCwIcon = RefreshCw;
  TypeIcon = Type;

  jobService = inject(JobService);
  toast = inject(ToastService);
  i18n = inject(I18nService);

  galleryVideos = signal<any[]>([]);
  loading = signal<boolean>(false);

  // Modal States
  isMetadataOpen = false;
  isYoutubeOpen = false;
  isRerenderOpen = false;
  isResourcesOpen = false;
  isIaBrollOpen = false;
  isBrollSearchOpen = false;
  isDeleteConfirmOpen = false;

  selectedJobId: string | null = null;
  jobToDeleteId: string | null = null;
  selectedEntregables: any = null;
  resourcesReloadTrigger = 0;
  selectedSceneId: number | null = null;
  selectedPrompt = '';
  selectedQuery = '';

  @Output() jobSelected = new EventEmitter<string>();

  ngOnInit() {
    this.loadGallery();
  }

  loadGallery() {
    this.loading.set(true);

    this.jobService.getGalleryVideos().subscribe({
      next: (res) => {
        const sorted = (res.videos || []).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
        this.galleryVideos.set(sorted);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(this.i18n.t('gallery.loadError'));
        this.loading.set(false);
      },
    });
  }

  openMetadataModal(jobId: string) {
    this.selectedJobId = jobId;

    this.jobService.getJob(jobId).subscribe({
      next: (job) => {
        this.selectedEntregables = job.script_json?.entregables || job.script?.entregables || null;
        this.isMetadataOpen = true;
      },
    });
  }

  openJobDetail(jobId: string) {
    this.jobSelected.emit(jobId);
  }

  openYoutubeModal(jobId: string) {
    this.selectedJobId = jobId;
    this.isYoutubeOpen = true;
  }

  openRerenderModal(jobId: string) {
    this.selectedJobId = jobId;
    this.isRerenderOpen = true;
  }

  openResourcesModal(jobId: string) {
    this.selectedJobId = jobId;
    this.isResourcesOpen = true;
  }

  onOpenIaBrollFromResources(evt: { sceneId: number; prompt: string }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedPrompt = evt.prompt;
    this.isIaBrollOpen = true;
  }

  onOpenBrollSearchFromResources(evt: { sceneId: number; query: string }) {
    this.selectedSceneId = evt.sceneId;
    this.selectedQuery = evt.query;
    this.isBrollSearchOpen = true;
  }

  onBrollSelectedFromResources() {
    this.isBrollSearchOpen = false;
    this.resourcesReloadTrigger++; // fuerza reload en resources-modal
    this.loadGallery();
  }

  onIaBrollGeneratedFromResources() {
    this.isIaBrollOpen = false;
    this.resourcesReloadTrigger++; // fuerza reload en resources-modal
    this.loadGallery();
  }

  onRerenderStarted(jobId: string) {
    this.jobSelected.emit(jobId);
  }

  deleteJob(jobId: string) {
    this.jobToDeleteId = jobId;
    this.isDeleteConfirmOpen = true;
  }

  confirmDeleteJob() {
    if (!this.jobToDeleteId) {
      return;
    }

    const jobId = this.jobToDeleteId;
    this.isDeleteConfirmOpen = false;
    this.jobToDeleteId = null;

    this.jobService.deleteJob(jobId).subscribe({
      next: () => {
        this.toast.info(this.i18n.t('gallery.deleteSuccess'));
        this.loadGallery();
      },
      error: (err) => this.toast.error(err.error?.error || this.i18n.t('gallery.deleteError')),
    });
  }
}
