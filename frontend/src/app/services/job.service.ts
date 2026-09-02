import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Job } from '../models/script.models';

@Injectable({
  providedIn: 'root',
})
export class JobService {
  private apiUrl = '/api';

  currentJob = signal<Job | null>(null);
  jobsList = signal<Job[]>([]);
  jobLogs = signal<any[]>([]);

  constructor(private http: HttpClient) {}

  // ── Jobs ──────────────────────────────────────────────────────────
  createJob(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs`, payload);
  }

  createBatchJob(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/batch`, payload);
  }

  getJobs(): Observable<{ total: number; jobs: Job[] }> {
    return this.http
      .get<{ total: number; jobs: Job[] }>(`${this.apiUrl}/jobs`)
      .pipe(tap((res) => this.jobsList.set(res.jobs)));
  }

  getJob(id: string): Observable<Job> {
    return this.http
      .get<Job>(`${this.apiUrl}/jobs/${id}`)
      .pipe(tap((job) => this.currentJob.set(job)));
  }

  getLogs(id: string): Observable<{ logs: any[] }> {
    return this.http
      .get<{ logs: any[] }>(`${this.apiUrl}/jobs/${id}/logs`)
      .pipe(tap((res) => this.jobLogs.set(res.logs)));
  }

  continuePipeline(id: string, payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/continue`, payload);
  }

  regenerateScript(id: string, feedback: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/regenerate-script`, { feedback });
  }

  deleteJob(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/jobs/${id}`).pipe(
      tap(() => {
        this.jobsList.set(this.jobsList().filter((j) => j.id !== id));
      }),
    );
  }

  // ── YouTube ────────────────────────────────────────────────────────
  publishYoutube(id: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/publish/youtube`, {});
  }

  getYoutubeUploadStatus(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/jobs/${id}/publish/youtube/status`);
  }

  getYoutubeAuthStatus(): Observable<any> {
    return this.http.get(`${this.apiUrl}/publish/youtube/status`);
  }

  // ── B-Roll ─────────────────────────────────────────────────────────
  regenerateBrollIa(
    id: string,
    sceneId: number,
    prompt: string,
    provider: string = 'gemini',
    brollIndex?: number,
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/scenes/${sceneId}/broll/generate-ia`, {
      prompt,
      provider,
      ...(brollIndex !== undefined ? { broll_index: brollIndex } : {}),
    });
  }

  searchBroll(query: string, jobId: string, sceneId: number, provider?: string): Observable<any> {
    const params: any = { query };

    if (provider && provider !== 'all') {
      params.provider = provider;
    }

    return this.http.get(`${this.apiUrl}/broll/search`, { params });
  }

  getMediaLibrary(query?: string, type?: string): Observable<{ items: any[]; total: number }> {
    const params: any = {};

    if (query) {
      params.query = query;
    }

    if (type && type !== 'all') {
      params.type = type;
    }

    return this.http.get<{ items: any[]; total: number }>(`${this.apiUrl}/media/library`, {
      params,
    });
  }

  assignLibraryMedia(
    jobId: string,
    sceneId: number,
    item: {
      filePath?: string;
      sourceJobId?: string;
      sourceSceneId?: number;
      sourceBrollIndex?: number;
      source?: string;
    },
    brollIndex?: number,
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/broll/assign-library`, {
      filePath: item.filePath,
      sourceJobId: item.sourceJobId,
      sourceSceneId: item.sourceSceneId,
      sourceBrollIndex: item.sourceBrollIndex,
      source: item.source || 'library',
      targetBrollIndex: brollIndex,
    });
  }

  selectBrollVideo(
    jobId: string,
    sceneId: number,
    downloadUrl: string,
    source: string = 'pexels',
    brollIndex?: number,
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/broll`, {
      download_url: downloadUrl,
      source,
      ...(brollIndex !== undefined ? { broll_index: brollIndex } : {}),
    });
  }

  uploadBrollLocal(
    jobId: string,
    sceneId: number,
    file: File,
    brollIndex?: number,
  ): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    if (brollIndex !== undefined) {
      formData.append('broll_index', String(brollIndex));
    }

    return this.http.post(`${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/broll/upload`, formData);
  }

  generateBrollPrompt(
    jobId: string,
    sceneId: number,
    brollIndex?: number,
    promptHint?: string,
  ): Observable<{ descripcion_visual_broll: string; broll_keywords: string }> {
    return this.http.post<{ descripcion_visual_broll: string; broll_keywords: string }>(
      `${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/generate-broll-prompt`,
      { broll_index: brollIndex, prompt_hint: promptHint },
    );
  }

  // ── Audio ───────────────────────────────────────────────────────────
  regenerateSceneAudio(
    jobId: string,
    sceneId: number,
    body?: { texto_voz?: string; texto_subtitulo?: string },
  ): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/audio/regenerate`,
      body ?? {},
    );
  }

  updateScene(jobId: string, sceneId: number, sceneData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}`, sceneData);
  }

  // ── Metadata ────────────────────────────────────────────────────────
  regenerateMetadata(id: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/regenerate-metadata`, {});
  }

  // ── Re-Render ──────────────────────────────────────────────────────
  reRenderSubtitles(id: string, subtitle_style: any, bgm: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/jobs/${id}/subtitles`, { subtitle_style, bgm });
  }

  // ── Galería ────────────────────────────────────────────────────────
  getGalleryVideos(): Observable<{ videos: any[] }> {
    return this.http.get<{ videos: any[] }>(`${this.apiUrl}/output`);
  }

  // ── BGM Tracks & Preview ───────────────────────────────────────────
  getBgmTracks(): Observable<{ tracks: any[] }> {
    return this.http.get<{ tracks: any[] }>(`${this.apiUrl}/bgm`);
  }

  searchBgm(
    query?: string,
    provider?: string,
    limit?: number,
    page?: number,
  ): Observable<{ total: number; results: any[]; providers: string[] }> {
    const params: any = {};

    if (query) params.query = query;
    if (provider) params.provider = provider;
    if (limit) params.limit = limit;
    if (page) params.page = page;

    return this.http.get<{ total: number; results: any[]; providers: string[] }>(
      `${this.apiUrl}/bgm/search`,
      { params },
    );
  }

  getBgmStreamUrl(urlOrTrack: string): string {
    if (urlOrTrack.startsWith('http://') || urlOrTrack.startsWith('https://')) {
      return `${this.apiUrl}/bgm/stream?url=${encodeURIComponent(urlOrTrack)}`;
    }

    return `${this.apiUrl}/bgm/stream?track=${encodeURIComponent(urlOrTrack)}`;
  }

  previewBgm(mode: string, track?: string, tone?: string): Observable<Blob> {
    return this.http.post(
      `${this.apiUrl}/bgm/preview`,
      { mode, track, tone },
      { responseType: 'blob' },
    );
  }

  // ── Voice Preview ──────────────────────────────────────────────────
  previewVoice(voice: string, style?: string, instructions?: string): Observable<Blob> {
    return this.http.post(
      `${this.apiUrl}/voice/preview`,
      { voice, style, instructions },
      { responseType: 'blob' },
    );
  }

  // ── Configuración / Settings ────────────────────────────────────────
  getSettings(): Observable<any> {
    return this.http.get(`${this.apiUrl}/settings`);
  }

  saveSettings(settings: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/settings`, settings);
  }

  getMasterKey(): Observable<{ masterKey: string }> {
    return this.http.get<{ masterKey: string }>(`${this.apiUrl}/settings/master-key`);
  }

  exportBackup(password?: string): Observable<{ success: boolean; backup: any }> {
    return this.http.post<{ success: boolean; backup: any }>(
      `${this.apiUrl}/settings/backup/export`,
      { password },
    );
  }

  restoreBackup(
    backup: any,
    password?: string,
  ): Observable<{ success: boolean; message: string; restoredCount: number; settings: any }> {
    return this.http.post<{
      success: boolean;
      message: string;
      restoredCount: number;
      settings: any;
    }>(`${this.apiUrl}/settings/backup/restore`, { backup, password });
  }

  // ── Health ─────────────────────────────────────────────────────────
  checkHealth(): Observable<any> {
    return this.http.get('/health');
  }

  getMediaUrl(
    jobId: string,
    sceneId: number,
    updatedAt?: string | number,
    brollIndex?: number,
  ): string {
    let time = Date.now();

    if (typeof updatedAt === 'number' && !isNaN(updatedAt) && updatedAt > 0) {
      time = updatedAt;
    } else if (typeof updatedAt === 'string') {
      const num = Number(updatedAt);

      if (!isNaN(num) && num > 0) {
        time = num;
      } else {
        const parsed = new Date(updatedAt).getTime();

        if (!isNaN(parsed) && parsed > 0) {
          time = parsed;
        }
      }
    }

    const brollParam = brollIndex !== undefined ? `&broll_index=${brollIndex}` : '';

    return `${this.apiUrl}/jobs/${jobId}/scenes/${sceneId}/media?t=${time}${brollParam}`;
  }

  isImagePreview(escena: any, brollIndex?: number): boolean {
    let bItem = escena;

    if (brollIndex !== undefined && escena.brolls && escena.brolls[brollIndex]) {
      bItem = escena.brolls[brollIndex];
    }

    const path =
      bItem.broll_path ||
      bItem.broll_preprocessed_path ||
      (brollIndex === 0 || brollIndex === undefined
        ? escena.broll_path || escena.broll_preprocessed_path
        : undefined);

    if (path && /\.(jpg|jpeg|png|webp)($|\?)/i.test(path)) {
      return true;
    }

    if (path && /\.(mp4|webm|mov)($|\?)/i.test(path)) {
      return false;
    }

    if (bItem.broll_type === 'image') {
      return true;
    }

    if (bItem.broll_type === 'video') {
      return false;
    }

    return false;
  }

  // ── Ideas ───────────────────────────────────────────────────────────
  cachedIdeas = signal<any[]>([]);
  cachedIdeasNiche = signal<string>('');
  cachedIdeasCount = signal<number>(5);

  generateIdeas(payload: {
    topic?: string;
    count?: number;
    language?: string;
    llm_provider?: string;
    llm_model?: string;
    openrouter_model?: string;
  }): Observable<{ success: boolean; ideas: any[] }> {
    return this.http
      .post<{ success: boolean; ideas: any[] }>(`${this.apiUrl}/ideas/generate`, payload)
      .pipe(
        tap((res) => {
          if (res.success && Array.isArray(res.ideas)) {
            this.cachedIdeas.set(res.ideas);

            if (payload.topic !== undefined) {
              this.cachedIdeasNiche.set(payload.topic);
            }

            if (payload.count !== undefined) {
              this.cachedIdeasCount.set(payload.count);
            }
          }
        }),
      );
  }
}
