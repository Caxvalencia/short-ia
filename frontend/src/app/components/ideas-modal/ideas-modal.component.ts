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
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Check,
  Clapperboard,
  Copy,
  Layers,
  Lightbulb,
  Loader,
  LucideAngularModule,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  X,
  Zap,
} from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { JobService } from '../../services/job.service';
import { ToastService } from '../../services/toast.service';

export interface VideoIdea {
  id: number;
  titulo_sugerido: string;
  tema_cientifico: string;
  gancho_0_3s: string;
  explicacion_narrada: string;
  apoyo_visual_sugerido: string;
  cierre_o_cta: string;
}

@Component({
  selector: 'app-ideas-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './ideas-modal.component.html',
  styleUrl: './ideas-modal.component.scss',
})
export class IdeasModalComponent implements OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Input() creationMode: 'single' | 'batch' = 'single';
  @Input() llmProvider = 'gemini';
  @Input() llmModel = '';
  @Input() openrouterModel = '';
  @Input() language = 'español';

  @Output() close = new EventEmitter<void>();
  @Output() selectIdea = new EventEmitter<VideoIdea>();
  @Output() fillBatch = new EventEmitter<VideoIdea[]>();

  jobService = inject(JobService);
  toastService = inject(ToastService);
  i18n = inject(I18nService);

  // Iconos
  SparklesIcon = Sparkles;
  LightbulbIcon = Lightbulb;
  LayersIcon = Layers;
  ClapperboardIcon = Clapperboard;
  MicIcon = Mic;
  CopyIcon = Copy;
  CheckIcon = Check;
  PlusIcon = Plus;
  RefreshCwIcon = RefreshCw;
  LoaderIcon = Loader;
  XIcon = X;
  ZapIcon = Zap;

  // Estado del formulario de ideas
  nicheInput = this.jobService.cachedIdeasNiche();
  countInput = this.jobService.cachedIdeasCount() || 5;
  countOptions = [1, 3, 5, 8, 10];

  loading = signal(false);
  get ideas(): VideoIdea[] {
    return this.jobService.cachedIdeas();
  }
  copiedIdeaId = signal<number | null>(null);

  get activeModelLabel(): string {
    const provider = (this.llmProvider || 'gemini').toUpperCase();
    const model = this.llmModel || this.openrouterModel || 'Default';
    return `${provider} (${model})`;
  }

  generateIdeas() {
    this.loading.set(true);

    this.jobService
      .generateIdeas({
        topic: this.nicheInput,
        count: this.countInput,
        language: this.language,
        llm_provider: this.llmProvider,
        llm_model: this.llmModel,
        openrouter_model: this.openrouterModel,
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);

          if (!res.success || !Array.isArray(res.ideas) || res.ideas.length === 0) {
            this.toastService.show(this.i18n.t('ideasModal.emptyIdeas'), 'warn');
          }
        },
        error: (err) => {
          this.loading.set(false);
          const errorMsg =
            err?.error?.error || err?.message || this.i18n.t('ideasModal.errorGenerating');
          this.toastService.show(errorMsg, 'error');
        },
      });
  }

  onSelectIdea(idea: VideoIdea, closeAfter = true) {
    this.selectIdea.emit(idea);
    this.toastService.show(this.i18n.t('ideasModal.appliedToast'), 'success');

    if (closeAfter) {
      this.onClose();
    }
  }

  onFillBatch() {
    if (this.ideas.length === 0) return;

    this.fillBatch.emit(this.ideas);
    this.toastService.show(
      this.i18n.t('ideasModal.batchFilledToast', { count: this.ideas.length }),
      'success',
    );

    this.onClose();
  }

  copyIdea(idea: VideoIdea, event?: MouseEvent) {
    if (event) {
      event.stopPropagation();
    }

    const textToCopy = `🔬 ${idea.tema_cientifico}
📌 ${idea.titulo_sugerido}

⚡ Gancho (0-3s):
${idea.gancho_0_3s}

🎙️ Explicación:
${idea.explicacion_narrada}

🎬 B-Roll Sugerido:
${idea.apoyo_visual_sugerido}

💬 Cierre / CTA:
${idea.cierre_o_cta}`;

    navigator.clipboard.writeText(textToCopy);
    this.copiedIdeaId.set(idea.id);
    this.toastService.show(this.i18n.t('ideasModal.copiedToast'), 'info');

    setTimeout(() => {
      if (this.copiedIdeaId() === idea.id) {
        this.copiedIdeaId.set(null);
      }
    }, 2000);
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
  }

  onClose() {
    document.body.style.overflow = '';
    this.close.emit();
  }
}
