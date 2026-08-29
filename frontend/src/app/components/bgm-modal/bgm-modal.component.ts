import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Check,
  Disc,
  Filter,
  Globe,
  HardDrive,
  Headphones,
  Loader,
  LucideAngularModule,
  Music,
  Pause,
  Play,
  Radio,
  Search,
  Volume2,
  X,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

export interface BgmModalResult {
  mode: 'jamendo' | 'freesound' | 'specific' | 'tone';
  track: string; // URL o filename
  name: string;
  artist?: string;
  provider: string;
}

@Component({
  selector: 'app-bgm-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './bgm-modal.component.html',
  styleUrl: './bgm-modal.component.scss',
})
export class BgmModalComponent implements OnInit, OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Input() currentTrack = '';
  @Output() close = new EventEmitter<void>();
  @Output() trackSelected = new EventEmitter<BgmModalResult>();

  @ViewChild('audioPlayer') audioPlayerRef!: ElementRef<HTMLAudioElement>;

  jobService = inject(JobService);
  toastService = inject(ToastService);
  i18n = inject(I18nService);

  // Iconos
  MusicIcon = Music;
  SearchIcon = Search;
  PlayIcon = Play;
  PauseIcon = Pause;
  CheckIcon = Check;
  XIcon = X;
  LoaderIcon = Loader;
  HeadphonesIcon = Headphones;
  Volume2Icon = Volume2;
  GlobeIcon = Globe;
  HardDriveIcon = HardDrive;
  RadioIcon = Radio;
  DiscIcon = Disc;
  FilterIcon = Filter;

  // Estado
  searchQuery = signal<string>('');
  selectedProvider = signal<'all' | 'jamendo' | 'freesound' | 'local'>('all');
  loading = signal<boolean>(false);
  tracks = signal<any[]>([]);
  currentPlayingId = signal<string | null>(null);
  isPlaying = signal<boolean>(false);

  popularTags = [
    'Cinematic',
    'Lofi Chill',
    'Dark Suspense',
    'Ambient',
    'Corporate',
    'Epic',
    'Acoustic',
    'Cyberpunk',
    'Horror',
    'Upbeat',
  ];

  private searchTimeout: any;

  ngOnInit() {
    if (this.tracks().length === 0) {
      this.executeSearch('cinematic');
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']) {
      if (this.isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
  }

  ngOnDestroy() {
    document.body.style.overflow = '';
    this.stopAudio();

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
  }

  onSearchInput(value: string) {
    this.searchQuery.set(value);

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    this.searchTimeout = setTimeout(() => {
      this.executeSearch(value);
    }, 400);
  }

  selectTag(tag: string) {
    this.searchQuery.set(tag);
    this.executeSearch(tag);
  }

  setProvider(provider: 'all' | 'jamendo' | 'freesound' | 'local') {
    if (this.selectedProvider() === provider) {
      return;
    }

    this.selectedProvider.set(provider);
    this.executeSearch(this.searchQuery());
  }

  executeSearch(query?: string) {
    const term = query !== undefined ? query : this.searchQuery();
    this.loading.set(true);
    this.stopAudio();

    this.jobService.searchBgm(term, this.selectedProvider(), 24, 1).subscribe({
      next: (res) => {
        this.tracks.set(res.results || []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.tracks.set([]);
        this.toastService.error(
          this.i18n.t('common.error') + ': ' + (err?.error?.error || err?.message || 'Error'),
        );
      },
    });
  }

  togglePlay(track: any) {
    const player = this.audioPlayerRef?.nativeElement;

    if (!player) {
      return;
    }

    if (this.currentPlayingId() === track.id && this.isPlaying()) {
      player.pause();
      this.isPlaying.set(false);

      return;
    }

    const streamUrl = this.jobService.getBgmStreamUrl(track.audio_preview_url || track.id);
    player.src = streamUrl;
    player.volume = 0.5;
    this.currentPlayingId.set(track.id);
    this.isPlaying.set(true);

    player.play().catch(() => {
      this.isPlaying.set(false);
      this.currentPlayingId.set(null);
    });
  }

  onAudioEnded() {
    this.isPlaying.set(false);
    this.currentPlayingId.set(null);
  }

  onAudioError() {
    this.isPlaying.set(false);
    this.currentPlayingId.set(null);
  }

  stopAudio() {
    const player = this.audioPlayerRef?.nativeElement;

    if (player) {
      player.pause();
      player.src = '';
    }

    this.isPlaying.set(false);
    this.currentPlayingId.set(null);
  }

  selectTrack(track: any) {
    this.stopAudio();

    let mode: 'jamendo' | 'freesound' | 'specific' | 'tone' = 'jamendo';

    if (track.provider === 'freesound') {
      mode = 'freesound';
    } else if (track.provider === 'local') {
      mode = 'specific';
    }

    const result: BgmModalResult = {
      mode,
      track: track.audio_preview_url || track.id,
      name: track.name,
      artist: track.artist_name,
      provider: track.provider,
    };

    this.trackSelected.emit(result);
    this.close.emit();
  }

  onModalBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.stopAudio();
      this.close.emit();
    }
  }

  formatDuration(seconds: number): string {
    if (!seconds || isNaN(seconds)) {
      return '0:00';
    }

    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);

    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  getProviderBadge(provider: string): string {
    switch (provider) {
      case 'jamendo':
        return 'Jamendo';
      case 'freesound':
        return 'Freesound';
      case 'local':
        return 'Local';
      default:
        return provider;
    }
  }
}
