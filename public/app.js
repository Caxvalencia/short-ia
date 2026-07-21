// Short-IA — Frontend App v3.0 (Editor de Guión + Ken Burns)
'use strict';

const API = '/api';
let currentJobId = null;
let currentJobStatus = null;
let metadataJobId = null;
let pollingInterval = null;
let currentJobOptions = {}; // Guarda gemini_voice/voice_instructions para usarlos en continue
let currentScript = null;

// ── Persistencia de Configuración (LocalStorage) ─────────────────────
const STORAGE_KEY = 'short_ia_settings';
let isLoadingSettings = false;

const SETTINGS_INPUT_IDS = [
  'llm-provider',
  'tts-provider',
  'image-provider',
  'tone-input',
  'language-input',
  'aspect-ratio',
  'target-duration',
  'num-scenes',
  'clip-duration',
  'gemini-voice',
  'voice-instructions',
  'voice-style',
  'edit-script-checkbox',
  'web-search-checkbox',
  'bgm-mode',
  'bgm-track',
  'bgm-volume',
  'sub-font-name',
  'sub-font-size',
  'sub-position',
  'sub-primary-color',
  'sub-active-color',
  'sub-outline-size',
  'sub-uppercase',
  'sub-words-per-block',
];

function saveSettingsToLocalStorage() {
  if (isLoadingSettings) return;

  const settings = {};

  SETTINGS_INPUT_IDS.forEach((id) => {
    const el = document.getElementById(id);

    if (!el) return;

    if (el.type === 'checkbox') {
      settings[id] = el.checked;
    } else {
      settings[id] = el.value;
    }
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function loadSettingsFromLocalStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return;

    const settings = JSON.parse(stored);

    isLoadingSettings = true;
    SETTINGS_INPUT_IDS.forEach((id) => {
      if (settings[id] === undefined) return;

      const el = document.getElementById(id);

      if (!el) return;

      if (el.type === 'checkbox') {
        el.checked = settings[id];
      } else {
        el.value = settings[id];
      }

      el.dispatchEvent(new Event('change'));
      el.dispatchEvent(new Event('input')); // Por si acaso hay listeners en input
    });
  } catch (err) {
    console.warn('Error al cargar configuración de localStorage', err);
  } finally {
    isLoadingSettings = false;
  }
}

function initSettingsPersistence() {
  loadSettingsFromLocalStorage();

  SETTINGS_INPUT_IDS.forEach((id) => {
    const el = document.getElementById(id);

    if (!el) return;

    const eventName = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventName, saveSettingsToLocalStorage);
  });
}

// ── Utilidades ──────────────────────────────────────────────────────

function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toast-container');
  const icons = { success: '✓', error: '✗', info: 'ℹ' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] ?? 'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function showSection(name) {
  document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach((p) => p.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  document.getElementById(`nav-${name}`).classList.add('active');

  if (name === 'jobs') loadJobs();
  if (name === 'gallery') loadGallery();
}

function toggleAdvanced() {
  const panel = document.getElementById('advanced-panel');
  const arrow = document.getElementById('advanced-arrow');
  const isHidden = panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !isHidden);
  arrow.classList.toggle('open', isHidden);
}

// ── Health check del servidor ─────────────────────────────────────

async function checkServerHealth() {
  const dot = document.getElementById('server-status-dot');
  const text = document.getElementById('server-status-text');

  try {
    const res = await fetch('/health');

    if (res.ok) {
      const data = await res.json();
      dot.className = 'status-dot online';
      text.textContent = `Online · ${data.providers.llm.toUpperCase()}`;
    } else throw new Error();
  } catch {
    dot.className = 'status-dot error';
    text.textContent = 'Sin conexión';
  }
}

async function checkYoutubeStatus() {
  const dot = document.getElementById('youtube-status-dot');
  const text = document.getElementById('youtube-status-text');

  if (!dot || !text) return;

  try {
    const res = await fetch('/api/publish/youtube/status');

    if (res.ok) {
      const data = await res.json();

      if (data.authenticated) {
        dot.className = 'status-dot online';
        dot.style.backgroundColor = '#22c55e'; // verde
        text.textContent = `YouTube: ${data.channelName || 'Conectado'}`;
      } else {
        dot.className = 'status-dot error';
        dot.style.backgroundColor = '#ef4444'; // rojo
        text.textContent = 'YouTube: Desconectado';
      }
    }
  } catch {
    dot.className = 'status-dot error';
    dot.style.backgroundColor = '#ef4444'; // rojo
    text.textContent = 'YouTube: Error';
  }
}

function toggleYoutubeAuth() {
  window.open('/api/publish/youtube/auth', '_blank', 'width=600,height=600');
}

let youtubeUploadInterval = null;

function closeYoutubeUploadModal() {
  const modal = document.getElementById('youtube-upload-modal');

  if (modal) modal.classList.add('hidden');

  if (youtubeUploadInterval) {
    clearInterval(youtubeUploadInterval);
    youtubeUploadInterval = null;
  }
}

async function publishVideoToYoutube(jobId, btnEl) {
  if (!jobId) {
    showToast('ID de video no válido', 'error');

    return;
  }

  const originalHtml = btnEl.innerHTML;
  btnEl.disabled = true;

  // Si el botón tiene la clase btn-text (como el botón grande de la barra lateral)
  const textEl = btnEl.querySelector('.btn-text');

  if (textEl) {
    textEl.textContent = 'Iniciando subida...';
  } else {
    // Si es un botón pequeño de icono en la galería
    btnEl.innerHTML =
      '<i data-lucide="loader" class="spin" style="width: 14px; height: 14px;"></i>';
    lucide.createIcons();
  }

  try {
    const res = await fetch(`/api/jobs/${jobId}/publish/youtube`, {
      method: 'POST',
    });

    if (res.status === 401) {
      showToast(
        'Debes iniciar sesión con YouTube primero (clic en el estado de YouTube arriba).',
        'error',
      );
      btnEl.disabled = false;
      btnEl.innerHTML = originalHtml;

      return;
    }

    if (!res.ok) {
      const err = await res.json();

      throw new Error(err.error || 'Error al publicar en YouTube');
    }

    const data = await res.json();

    // Configurar y mostrar el modal de progreso
    const modal = document.getElementById('youtube-upload-modal');
    const titleEl = document.getElementById('youtube-upload-title');
    const descEl = document.getElementById('youtube-upload-desc');
    const statusEl = document.getElementById('youtube-upload-status');
    const percentEl = document.getElementById('youtube-upload-percent');
    const progressFill = document.getElementById('youtube-upload-progress-fill');
    const resultEl = document.getElementById('youtube-upload-result');
    const closeBtn = document.getElementById('youtube-upload-close-btn');

    if (titleEl) titleEl.textContent = data.metadata?.title || 'Video de Short-IA';
    if (descEl) descEl.textContent = data.metadata?.description || '';
    if (statusEl) statusEl.textContent = 'Iniciando conexión con YouTube...';
    if (percentEl) percentEl.textContent = '0%';
    if (progressFill) {
      progressFill.style.width = '0%';
      progressFill.style.backgroundColor = '#e50914'; // Reset color a rojo YouTube
    }
    if (resultEl) {
      resultEl.classList.add('hidden');
      resultEl.innerHTML = '';
    }
    if (closeBtn) closeBtn.disabled = true;

    if (modal) modal.classList.remove('hidden');

    let errorsCount = 0;

    // Iniciar Polling de progreso
    youtubeUploadInterval = setInterval(async () => {
      try {
        const statusRes = await fetch(`/api/jobs/${jobId}/publish/youtube/status`);

        if (statusRes.status === 404) {
          errorsCount++;
          if (errorsCount > 8) {
            throw new Error('No se recibió respuesta del servidor de subidas de YouTube.');
          }
          return;
        }

        if (!statusRes.ok) {
          throw new Error('Error al consultar el estado de la subida.');
        }

        const uploadData = await statusRes.json();

        if (uploadData.status === 'uploading') {
          const progress = uploadData.progress || 0;
          if (statusEl) statusEl.textContent = 'Subiendo video a YouTube...';
          if (percentEl) percentEl.textContent = `${progress}%`;
          if (progressFill) progressFill.style.width = `${progress}%`;
        } else if (uploadData.status === 'success') {
          clearInterval(youtubeUploadInterval);
          if (statusEl) statusEl.textContent = '¡Subida completada!';
          if (percentEl) percentEl.textContent = '100%';
          if (progressFill) progressFill.style.width = '100%';

          if (resultEl) {
            resultEl.style.background = 'rgba(34, 197, 94, 0.08)';
            resultEl.style.border = '1px solid rgba(34, 197, 94, 0.25)';
            resultEl.style.color = '#22c55e';
            resultEl.style.padding = '10px';
            resultEl.style.borderRadius = '4px';
            resultEl.innerHTML = `
              <div style="font-weight: bold; display: flex; align-items: center; gap: 6px;">
                <span>✓</span> ¡Publicado exitosamente en YouTube!
              </div>
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px; margin-bottom: 8px;">
                ID de Video: <strong>${uploadData.videoId}</strong>
              </div>
              <a href="https://youtu.be/${uploadData.videoId}" target="_blank" class="btn-primary" style="padding: 6px 12px; font-size: 0.8rem; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; background: #e50914; border: none; box-shadow: 0 4px 10px rgba(229, 9, 20, 0.25);">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-external-link" style="display: block;"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                Ver en YouTube
              </a>
            `;
            resultEl.classList.remove('hidden');
          }
          if (closeBtn) closeBtn.disabled = false;
          showToast('¡Video subido a YouTube exitosamente!', 'success');
        } else if (uploadData.status === 'failed') {
          clearInterval(youtubeUploadInterval);
          if (statusEl) statusEl.textContent = 'Subida fallida';
          if (progressFill) progressFill.style.backgroundColor = '#ef4444';

          if (resultEl) {
            resultEl.style.background = 'rgba(239, 68, 68, 0.08)';
            resultEl.style.border = '1px solid rgba(239, 68, 68, 0.25)';
            resultEl.style.color = '#ef4444';
            resultEl.style.padding = '10px';
            resultEl.style.borderRadius = '4px';
            resultEl.innerHTML = `
              <div style="font-weight: bold; display: flex; align-items: center; gap: 6px;">
                <span>✗</span> Error en la subida
              </div>
              <div style="font-size: 0.85rem; margin-top: 4px;">
                ${uploadData.error || 'Error desconocido de la API de YouTube.'}
              </div>
            `;
            resultEl.classList.remove('hidden');
          }
          if (closeBtn) closeBtn.disabled = false;
        }
      } catch (err) {
        clearInterval(youtubeUploadInterval);
        if (statusEl) statusEl.textContent = 'Error';
        if (progressFill) progressFill.style.backgroundColor = '#ef4444';

        if (resultEl) {
          resultEl.style.background = 'rgba(239, 68, 68, 0.08)';
          resultEl.style.border = '1px solid rgba(239, 68, 68, 0.25)';
          resultEl.style.color = '#ef4444';
          resultEl.style.padding = '10px';
          resultEl.style.borderRadius = '4px';
          resultEl.innerHTML = `
            <div style="font-weight: bold;">Error al consultar estado</div>
            <div style="font-size: 0.85rem; margin-top: 4px;">${err.message}</div>
          `;
          resultEl.classList.remove('hidden');
        }
        if (closeBtn) closeBtn.disabled = false;
      }
    }, 1200);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btnEl.disabled = false;
    btnEl.innerHTML = originalHtml;
    lucide.createIcons();
  }
}

async function publishCurrentVideoToYoutube() {
  if (!currentJobId) {
    showToast('No hay ningún video cargado para publicar', 'error');

    return;
  }

  const btn = document.getElementById('youtube-publish-btn');

  if (btn) {
    await publishVideoToYoutube(currentJobId, btn);
  }
}

// ── Crear Job ─────────────────────────────────────────────────────

function getSubtitleStyleFromControls(prefix = 'sub') {
  const get = (id) => document.getElementById(`${prefix}-${id}`);

  return {
    font_name: get('font-name')?.value || 'Arial Black',
    font_size: parseInt(get('font-size')?.value || '150', 10),
    position: get('position')?.value || 'bottom',
    primary_color: get('primary-color')?.value || '#ffffff',
    active_color: get('active-color')?.value || '#ffff00',
    outline_size: parseInt(get('outline-size')?.value || '14', 10),
    uppercase: (get('uppercase')?.value || 'true') === 'true',
    words_per_block: parseInt(get('words-per-block')?.value || '3', 10),
  };
}

function getBgmOptionsFromControls() {
  return {
    mode: document.getElementById('bgm-mode')?.value || 'tone',
    filename: document.getElementById('bgm-track')?.value || undefined,
    volume: parseFloat(document.getElementById('bgm-volume')?.value || '0.2'),
  };
}

function shouldForceGeminiTTS(geminiVoice, voiceInstructions, voiceStyle) {
  return Boolean(geminiVoice || voiceInstructions || voiceStyle);
}

function getJobPayload(topic, autoMode) {
  const geminiVoice = document.getElementById('gemini-voice').value || undefined;
  const voiceInstructions = document.getElementById('voice-instructions').value.trim() || undefined;
  const voiceStyle = document.getElementById('voice-style').value || undefined;
  const selectedTTSProvider = document.getElementById('tts-provider').value || undefined;
  const effectiveTTSProvider =
    selectedTTSProvider ||
    (shouldForceGeminiTTS(geminiVoice, voiceInstructions, voiceStyle) ? 'gemini' : undefined);
  const webSearch = document.getElementById('web-search-checkbox')?.checked || false;

  currentJobOptions = {
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
    subtitle_style: getSubtitleStyleFromControls(),
    bgm: getBgmOptionsFromControls(),
  };

  return {
    topic,
    tone: document.getElementById('tone-input').value,
    language: document.getElementById('language-input').value,
    llm_provider: document.getElementById('llm-provider').value || undefined,
    tts_provider: effectiveTTSProvider,
    image_provider: document.getElementById('image-provider')?.value || undefined,
    aspect_ratio: document.getElementById('aspect-ratio')?.value || '9:16',
    target_duration_seconds: parseInt(
      document.getElementById('target-duration')?.value || '60',
      10,
    ),
    num_scenes: parseInt(document.getElementById('num-scenes')?.value || '6', 10),
    clip_duration_seconds: parseInt(document.getElementById('clip-duration')?.value || '10', 10),
    subtitle_style: currentJobOptions.subtitle_style,
    bgm: currentJobOptions.bgm,
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
    auto_mode: autoMode,
    web_search: webSearch,
  };
}

async function createJob() {
  const topic = document.getElementById('topic-input').value.trim();
  const batchTopics =
    document
      .getElementById('batch-topics')
      ?.value.split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 5) || [];
  const variations = parseInt(document.getElementById('batch-variations')?.value || '1', 10);

  if (!topic && batchTopics.length === 0) {
    showToast('Escribe un tema o temas por lote', 'error');

    return;
  }

  const btn = document.getElementById('generate-btn');
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Generando guión...';

  // Si está desmarcado el checkbox de editar guión, auto_mode es true
  const editScriptCheckbox = document.getElementById('edit-script-checkbox');
  const autoMode = editScriptCheckbox ? !editScriptCheckbox.checked : false;

  const body = getJobPayload(topic || batchTopics[0], autoMode);
  const isBatch = batchTopics.length > 0 || variations > 1;
  const endpoint = isBatch ? `${API}/jobs/batch` : `${API}/jobs`;

  if (isBatch) {
    body.topics = batchTopics;
    body.variations = batchTopics.length > 0 ? batchTopics.length : variations;
    body.auto_mode = true;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();

      throw new Error(err.error ?? 'Error al crear el job');
    }

    const data = await res.json();

    if (isBatch) {
      const firstJob = data.jobs?.[0];
      currentJobId = firstJob?.id || null;
      showToast(`Batch creado: ${data.total} jobs en cola secuencial`, 'success');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = 'Generar Video';
      showSection('jobs');
      loadJobs();

      return;
    }

    currentJobId = data.job_id;

    document.getElementById('download-area').classList.add('hidden');
    document.getElementById('script-result').classList.add('hidden');
    document.getElementById('editor-confirm-area').classList.add('hidden');
    scriptRendered = false;

    showToast(`Job creado: ${currentJobId.slice(0, 8)}...`, 'success');
    showProgressPanel(currentJobId);
    startPolling(currentJobId);
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.querySelector('.btn-text').textContent = 'Generar Video';
  }
}

// ── Progreso y Polling ────────────────────────────────────────────

function showProgressPanel(jobId) {
  const panel = document.getElementById('progress-panel');
  panel.classList.remove('hidden');
  document.getElementById('current-job-id').textContent =
    `JOB · ${jobId.slice(0, 8).toUpperCase()}`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

let lastLogCount = 0;

async function pollJobLogs(jobId) {
  try {
    const res = await fetch(`${API}/jobs/${jobId}/logs`);
    if (!res.ok) return;
    const data = await res.json();
    const logs = data.logs || [];

    if (logs.length === lastLogCount) return; // Sin cambios

    const container = document.getElementById('job-logs-content');
    if (!container) return;

    container.innerHTML = '';
    logs.forEach((log) => {
      const lineDiv = document.createElement('div');
      lineDiv.className = `log-line ${log.level || 'info'}`;

      const stepStr = log.step ? `[${log.step}] ` : '';
      // Formatear timestamp para mostrar solo la hora
      let timeStr = '';
      if (log.timestamp) {
        const parts = log.timestamp.split(' ');
        timeStr = `[${parts[1] || parts[0]}] `;
      }

      lineDiv.textContent = `${timeStr}${stepStr}${log.message}`;
      container.appendChild(lineDiv);
    });

    lastLogCount = logs.length;
    // Auto scroll al final de la terminal
    container.scrollTop = container.scrollHeight;
  } catch (err) {
    console.error('Error al obtener logs:', err);
  }
}

function clearLogsConsole() {
  const container = document.getElementById('job-logs-content');
  if (container) {
    container.innerHTML =
      '<div class="log-line system">Consola limpia. Esperando nuevos eventos...</div>';
  }
  lastLogCount = 0;
}

// Hacer la función accesible globalmente
window.clearLogsConsole = clearLogsConsole;

function startPolling(jobId) {
  lastLogCount = 0;
  const container = document.getElementById('job-logs-content');
  if (container) {
    container.innerHTML =
      '<div class="log-line system">Consola lista. Conectando al pipeline del job...</div>';
  }
  if (pollingInterval) clearInterval(pollingInterval);
  pollingInterval = setInterval(() => pollJobStatus(jobId), 2000);
  pollJobStatus(jobId);
}

const STATUS_TO_STEP = {
  pending: { active: null, done: [] },
  step1_script: { active: 1, done: [] },
  step1_done: { active: null, done: [1] },
  step2_audio: { active: 2, done: [1] },
  step2_done: { active: null, done: [1, 2] },
  step3_broll: { active: 3, done: [1, 2] },
  step3_done: { active: null, done: [1, 2, 3] },
  step4_subtitles: { active: 4, done: [1, 2, 3] },
  step4_done: { active: null, done: [1, 2, 3, 4] },
  step5_preprocess: { active: 5, done: [1, 2, 3, 4] },
  step5_done: { active: null, done: [1, 2, 3, 4, 5] },
  step6_render: { active: 6, done: [1, 2, 3, 4, 5] },
  done: { active: null, done: [1, 2, 3, 4, 5, 6] },
  failed: { active: null, done: [] },
};

const STATUS_LABELS = {
  pending: 'Iniciando pipeline...',
  step1_script: '🤖 Generando guión con IA...',
  step1_done: '✏️ Guión listo — Revisa y confirma para continuar',
  step2_audio: '🎙️ Generando audio TTS...',
  step2_done: '✓ Audio listo',
  step3_broll: '🎬 Buscando material visual...',
  step3_done: '✓ B-Roll descargado',
  step4_subtitles: '📝 Transcribiendo y sincronizando subtítulos...',
  step4_done: '✓ Subtítulos listos',
  step5_preprocess: '⚙️ Pre-procesando videos...',
  step5_done: '✓ Assets listos',
  step6_render: '🎞️ Renderizando video final...',
  done: '✅ ¡Video completado!',
  failed: '❌ El pipeline falló',
};

function playSuccessNotificationSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Tono 1 (C5)
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime);
    gain1.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);

    osc1.start(audioCtx.currentTime);
    osc1.stop(audioCtx.currentTime + 0.35);

    // Tono 2 (E5)
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.12);
    gain2.gain.setValueAtTime(0.12, audioCtx.currentTime + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);

    osc2.start(audioCtx.currentTime + 0.12);
    osc2.stop(audioCtx.currentTime + 0.45);
  } catch (err) {
    console.warn('No se pudo reproducir el sonido de notificación:', err);
  }
}

async function pollJobStatus(jobId) {
  try {
    // Obtener logs actuales en background
    void pollJobLogs(jobId);

    const res = await fetch(`${API}/jobs/${jobId}`);
    if (!res.ok) return;
    const job = await res.json();

    const oldStatus = currentJobStatus;
    currentJobStatus = job.status;

    if (oldStatus !== currentJobStatus) {
      scriptRendered = false; // Forzar repintado del guión al cambiar de estado
    }

    updateStepsUI(job.status);
    updateStatusText(job.status, job.error);

    if (job.script && job.script.escenas) {
      renderScript(job.script, job.status);
    } else if (job.status === 'failed') {
      showRetryForStep1();
    }

    if (job.status === 'done' || job.status === 'failed') {
      clearInterval(pollingInterval);

      // Consultar logs una última vez
      void pollJobLogs(jobId);

      const btn = document.getElementById('generate-btn');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = 'Generar Otro Video';

      if (job.status === 'done') {
        if (oldStatus !== 'done') {
          playSuccessNotificationSound();
        }

        const downloadArea = document.getElementById('download-area');
        const downloadBtn = document.getElementById('download-btn');
        downloadBtn.href = `${API}/output/${jobId}`;
        downloadBtn.setAttribute('download', `short-ia-${jobId.slice(0, 8)}.mp4`);
        downloadArea.classList.remove('hidden');
        document.getElementById('editor-confirm-area').classList.add('hidden');
        initPreviewPlayer(jobId, job.script);

        setTimeout(() => {
          downloadArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
        showToast('¡Video generado exitosamente!', 'success', 6000);
      } else {
        showToast(`Pipeline fallido: ${job.error ?? 'Error desconocido'}`, 'error', 8000);
      }
    }
  } catch (err) {
    console.error('Error polling:', err);
  }
}

function updateStepsUI(status) {
  const mapping = STATUS_TO_STEP[status] ?? { active: null, done: [] };

  for (let i = 1; i <= 6; i++) {
    const el = document.getElementById(`step-${i}`);
    if (!el) continue;
    el.className = 'step-item';
    const dotEl = el.querySelector('.step-dot');
    dotEl.textContent = '';

    if (mapping.done.includes(i)) {
      el.classList.add('done');
    } else if (mapping.active === i) {
      el.classList.add('active');
      dotEl.textContent = i;
    } else {
      el.classList.add('pending');
      dotEl.textContent = i;
    }

    if (status === 'failed') el.classList.add('failed');
  }

  const connectors = document.querySelectorAll('.step-connector');
  connectors.forEach((c, idx) => {
    const stepNum = idx + 1;
    c.classList.toggle('done', mapping.done.includes(stepNum));
  });
}

function updateStatusText(status, error) {
  const el = document.getElementById('progress-status-text');
  el.textContent = STATUS_LABELS[status] ?? status;
  el.className = 'progress-status';
  if (status === 'done') el.classList.add('done');
  else if (status === 'failed') el.classList.add('failed');
  else if (status === 'step1_done') el.classList.add('waiting');
  else if (status !== 'pending') el.classList.add('running');

  if (error && status === 'failed') {
    el.textContent = `❌ ${error.slice(0, 100)}`;
  }
}

// ── Editor de Guión ──────────────────────────────────────────────

let scriptRendered = false;

function renderScript(script, status) {
  if (scriptRendered) return;
  scriptRendered = true;

  const resultEl = document.getElementById('script-result');
  const metaEl = document.getElementById('script-meta-info');
  const container = document.getElementById('scenes-container');
  const editorConfirmArea = document.getElementById('editor-confirm-area');

  const { meta, escenas } = script;
  metaEl.textContent = `${escenas.length} escenas · ~${meta.duracion_estimada_segundos}s · ${meta.tono}`;
  container.innerHTML = '';

  const isEditable = status === 'step1_done' || status === 'failed' || status === 'done';

  escenas.forEach((escena, idx) => {
    const card = document.createElement('div');
    card.className = `scene-card${isEditable ? ' scene-card--editable' : ''}`;
    card.style.animationDelay = `${idx * 0.06}s`;
    card.style.background = 'rgba(18, 18, 30, 0.95)';
    card.style.border = '1px solid rgba(255, 255, 255, 0.15)';
    card.style.borderRadius = 'var(--radius)';
    card.style.padding = '18px';
    card.style.boxShadow = '0 4px 20px rgba(0,0,0,0.5)';
    card.dataset.sceneId = escena.id;

    const badgeHtml =
      status === 'done'
        ? `<span class="scene-edit-badge" style="background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.25); color: #10b981;">✏️ Listo (Edición activa)</span>`
        : `<span class="scene-edit-badge">✏️ Editable</span>`;

    const hasMedia = Boolean(escena.broll_preprocessed_path || escena.broll_path);
    const isImage = escena.broll_type === 'image' || (escena.broll_path && /\.(jpg|jpeg|png|webp)$/i.test(escena.broll_path));
    const mediaUrl = currentJobId ? `${API}/jobs/${currentJobId}/scenes/${escena.id}/media` : null;
    const audioUrl = currentJobId && escena.audio_path ? `${API}/jobs/${currentJobId}/scenes/${escena.id}/audio` : null;

    const mediaPreviewHtml = hasMedia && mediaUrl
      ? isImage
        ? `<img src="${mediaUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);" />`
        : `<video src="${mediaUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);" controls preload="metadata" playsinline></video>`
      : `<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.8rem;"><i data-lucide="image-off" style="width: 24px; height: 24px; margin-bottom: 6px;"></i>Sin preview de asset</div>`;

    const escName = (escena.descripcion_visual_broll || '').replace(/'/g, "\\'");

    card.innerHTML = `
      <div class="scene-card-header" style="border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span class="scene-id" style="font-size: 0.85rem; font-weight: 700;">Escena ${escena.id}</span>
          <span class="scene-duration" style="font-size: 0.8rem; color: var(--text-secondary);">
            <i data-lucide="clock" style="width: 12px; height: 12px; display: inline-block; vertical-align: middle;"></i>
            ${escena.duracion_escena_segundos}s planificados ${escena.duracion_audio_real_ms ? `(${(escena.duracion_audio_real_ms / 1000).toFixed(2)}s real)` : ''}
          </span>
        </div>
        ${badgeHtml}
      </div>

      <div class="scene-resource-grid" style="display: grid; grid-template-columns: 1fr 240px; gap: 16px; align-items: start;">
        <!-- Columna Izquierda: Textos editables y Locución -->
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div>
            <div class="scene-field-label" style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">🎙 Texto de voz (narración)</div>
            ${
              isEditable
                ? `<div class="scene-editable" data-field="texto_voz" contenteditable="true" spellcheck="true" style="font-size: 0.9rem; color: var(--text-primary); line-height: 1.4; background: rgba(0,0,0,0.3); padding: 8px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);">${escena.texto_voz}</div>`
                : `<div class="scene-voz" style="font-size: 0.9rem; color: var(--text-primary); line-height: 1.4; background: rgba(0,0,0,0.3); padding: 8px 12px; border-radius: 6px;">${escena.texto_voz}</div>`
            }
            ${
              audioUrl
                ? `<audio controls src="${audioUrl}" style="width: 100%; height: 32px; margin-top: 6px;" preload="none"></audio>`
                : ''
            }
          </div>

          <div>
            <div class="scene-field-label" style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">📱 Texto en pantalla (subtítulo)</div>
            ${
              isEditable
                ? `<div class="scene-editable" data-field="texto_pantalla" contenteditable="true" style="font-size: 0.85rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(245, 158, 11, 0.25);">${escena.texto_pantalla}</div>`
                : `<div class="scene-subtitle" style="font-size: 0.85rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); padding: 6px 10px; border-radius: 6px;">▶ ${escena.texto_pantalla}</div>`
            }
          </div>

          <div>
            <div class="scene-field-label" style="display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">
              <span>🎬 Descripción visual (Prompt B-Roll)</span>
              ${
                isEditable
                  ? `<select class="scene-broll-provider" style="font-size: 0.72rem; padding: 2px 4px; background: var(--bg-card); border: 1px solid var(--border); color: var(--text-primary); border-radius: 4px; outline: none; cursor: pointer;">
                      <option value="" ${!escena.broll_provider ? 'selected' : ''}>Auto (Config global)</option>
                      <option value="hybrid" ${escena.broll_provider === 'hybrid' ? 'selected' : ''}>Híbrido (Stock/IA)</option>
                      <option value="pexels" ${escena.broll_provider === 'pexels' ? 'selected' : ''}>Video Stock (Pexels)</option>
                      <option value="gemini" ${escena.broll_provider === 'gemini' ? 'selected' : ''}>Imagen IA (Gemini)</option>
                    </select>`
                  : ''
              }
            </div>
            ${
              isEditable
                ? `<div class="scene-editable scene-broll-edit" data-field="descripcion_visual_broll" contenteditable="true" style="font-size: 0.82rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(6, 182, 212, 0.25);">${escena.descripcion_visual_broll}</div>`
                : `<div class="scene-broll" style="font-size: 0.82rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); padding: 6px 10px; border-radius: 6px;">🎬 ${escena.descripcion_visual_broll}</div>`
            }
          </div>
        </div>

        <!-- Columna Derecha: Preview multimedia real y Acciones -->
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15); box-shadow: 0 4px 12px rgba(0,0,0,0.5);">
            ${mediaPreviewHtml}
          </div>

          <div style="display: flex; flex-direction: column; gap: 6px; width: 100%;">
            <button class="btn-copy" onclick="openIaBrollModal('${currentJobId}', ${escena.id}, '${escName}')" data-tooltip="Generar una nueva imagen con IA (Gemini) usando un prompt personalizado." style="width: 100%; justify-content: center; font-size: 0.78rem; padding: 6px 10px; background: rgba(168, 85, 247, 0.15); border-color: rgba(168, 85, 247, 0.4); color: #a855f7; font-weight: 600;">
              <i data-lucide="sparkles" style="width: 13px; height: 13px;"></i> 🤖 Generar IA
            </button>
            <div style="display: flex; gap: 6px;">
              <button class="btn-copy" onclick="openBrollSearchModal('${currentJobId}', ${escena.id}, '${escName}')" data-tooltip="Buscar y asignar un video de stock para esta escena." style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 5px 6px; background: rgba(6, 182, 212, 0.1); border-color: rgba(6, 182, 212, 0.3); color: #06b6d4;">
                <i data-lucide="video" style="width: 12px; height: 12px;"></i> Stock
              </button>
              <button class="btn-copy" onclick="triggerBrollUpload('${currentJobId}', ${escena.id})" data-tooltip="Subir video o imagen local para esta escena." style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 5px 6px;">
                <i data-lucide="upload" style="width: 12px; height: 12px;"></i> Local
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  resultEl.classList.remove('hidden');

  // Mostrar botón de confirmar o reintentar
  if (isEditable) {
    editorConfirmArea.classList.remove('hidden');
    const msgEl = editorConfirmArea.querySelector('.editor-confirm-msg');
    const hintEl = editorConfirmArea.querySelector('.editor-confirm-hint');
    const btnEl = document.getElementById('confirm-script-btn');

    if (status === 'failed') {
      msgEl.innerHTML = `
        <i data-lucide="alert-circle" style="width: 18px; height: 18px; color: #ef4444; display: inline-block; vertical-align: middle;"></i>
        <strong>El pipeline falló.</strong> Puedes corregir el guión abajo y reintentar desde el paso del fallo.
      `;
      hintEl.textContent =
        'Los pasos ya completados con éxito se saltarán automáticamente para ahorrar recursos.';
      btnEl.innerHTML = `
        <i data-lucide="loader" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;" class="animate-spin"></i>
        Reintentar Generación de Video
      `;
    } else if (status === 'done') {
      msgEl.innerHTML = `
        <i data-lucide="check-circle-2" style="width: 18px; height: 18px; color: #10b981; display: inline-block; vertical-align: middle;"></i>
        <strong>Video Terminado.</strong> Puedes editar los textos de voz, pantalla o descripción de B-Roll y regenerar el video.
      `;
      hintEl.textContent =
        'Solo las escenas modificadas regenerarán su audio y timestamps, acelerando el proceso.';
      btnEl.innerHTML = `
        <i data-lucide="refresh-cw" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;"></i>
        Guardar Cambios y Regenerar Video
      `;
    } else {
      msgEl.innerHTML = `
        <i data-lucide="edit" style="width: 18px; height: 18px; color: #a855f7; display: inline-block; vertical-align: middle;"></i>
        <strong>¡Guión listo!</strong> Revisa y edita las escenas antes de generar el video.
      `;
      hintEl.textContent = 'Haz clic en cualquier texto de las escenas para editarlo directamente.';
      btnEl.innerHTML = `
        <i data-lucide="zap" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;"></i>
        Confirmar Guión y Generar Video
      `;
    }
    editorConfirmArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  lucide.createIcons();
}

/**
 * Recoge el guión editado de los campos contenteditable y llama al endpoint continue.
 */
async function confirmAndContinue() {
  if (!currentJobId) return;

  const confirmBtn = document.getElementById('confirm-script-btn');
  confirmBtn.disabled = true;
  confirmBtn.textContent = '⏳ Enviando guión...';

  // Recolectar guión editado de los campos contenteditable
  const scenesEls = document.querySelectorAll('.scene-card[data-scene-id]');
  const escenasEditadas = Array.from(scenesEls).map((card) => {
    const sceneId = parseInt(card.dataset.sceneId, 10);
    const getText = (field) =>
      card.querySelector(`[data-field="${field}"]`)?.innerText?.trim() ?? '';
    const brollProvider = card.querySelector('.scene-broll-provider')?.value || undefined;

    return {
      id: sceneId,
      texto_voz: getText('texto_voz'),
      texto_pantalla: getText('texto_pantalla'),
      descripcion_visual_broll: getText('descripcion_visual_broll'),
      broll_provider: brollProvider,
    };
  });

  try {
    const res = await fetch(`${API}/jobs/${currentJobId}/continue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guion: {
          // Merge mínimo: solo sobreescribimos los campos editables por el usuario
          escenas: escenasEditadas,
        },
        ...currentJobOptions,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Error al continuar el pipeline');
    }

    showToast(
      currentJobStatus === 'done'
        ? '¡Cambios guardados! Regenerando audio y video... 🔄'
        : '¡Guión confirmado! Generando audio y video... 🚀',
      'success',
      5000,
    );
    document.getElementById('editor-confirm-area').classList.add('hidden');
    scriptRendered = false; // Permitir re-render cuando llegue el script actualizado
    startPolling(currentJobId);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    confirmBtn.disabled = false;
    if (currentJobStatus === 'done') {
      confirmBtn.innerHTML = `
        <i data-lucide="refresh-cw" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;"></i>
        Guardar Cambios y Regenerar Video
      `;
    } else {
      confirmBtn.innerHTML = `
        <i data-lucide="zap" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;"></i>
        Confirmar Guión y Generar Video
      `;
    }
    lucide.createIcons();
  }
}

/**
 * Llama al endpoint de regeneración de guión usando feedback de la IA.
 */
async function regenerateScriptWithFeedback() {
  if (!currentJobId) {
    return;
  }

  const feedbackInput = document.getElementById('script-feedback-input');
  const feedback = feedbackInput?.value?.trim();

  if (!feedback || feedback.length < 3) {
    showToast('Indica el error o instrucción para la IA (mínimo 3 caracteres)', 'error');

    return;
  }

  const regenBtn = document.getElementById('regenerate-script-btn');
  regenBtn.disabled = true;
  const originalText = regenBtn.innerHTML;
  regenBtn.innerHTML =
    '<i data-lucide="loader" class="animate-spin" style="width: 18px; height: 18px; margin-right: 6px;"></i> Regenerando...';
  lucide.createIcons();

  try {
    const payload = getJobPayload(document.getElementById('topic-input').value.trim(), false);
    payload.feedback = feedback;

    const res = await fetch(`${API}/jobs/${currentJobId}/regenerate-script`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Error al regenerar guión');
    }

    showToast('¡Enviando feedback al modelo! Regenerando guión... 🧠', 'success', 5000);

    // Limpiar input de feedback
    if (feedbackInput) feedbackInput.value = '';

    // Ocultar área de confirmación temporalmente y actualizar estado
    document.getElementById('editor-confirm-area').classList.add('hidden');
    scriptRendered = false;

    // Iniciar polling
    startPolling(currentJobId);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    regenBtn.disabled = false;
    regenBtn.innerHTML = originalText;
    lucide.createIcons();
  }
}

// ── Galería de Videos ─────────────────────────────────────────────

async function loadGallery() {
  const grid = document.getElementById('gallery-grid');
  grid.innerHTML =
    '<div class="gallery-loading"><div class="gallery-spinner"></div><span>Cargando videos...</span></div>';

  try {
    const res = await fetch(`${API}/output`);
    const data = await res.json();

    if (!data.videos || data.videos.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🎬</div>
          <p>Aún no tienes videos generados.<br />¡Crea tu primer video en la sección Crear!</p>
        </div>`;
      return;
    }

    grid.innerHTML = '';
    const sorted = [...data.videos].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    sorted.forEach((video, idx) => {
      const card = document.createElement('div');
      card.className = 'video-card';
      card.style.animationDelay = `${idx * 0.08}s`;
      card.innerHTML = `
        <div class="video-wrapper">
          <video class="video-player" src="${video.stream_url}" controls preload="metadata" playsinline></video>
          <div class="video-overlay-badge">
            <i data-lucide="play" style="width: 12px; height: 12px; fill: currentColor;"></i>
            SHORT
          </div>
        </div>
        <div class="video-card-info">
          <div class="video-title" title="${video.title || video.topic}">${video.title || video.topic}</div>
          <div class="video-topic" title="${video.topic}">${video.topic}</div>
          <div class="video-date">${formatDate(video.created_at)}</div>
          
          <div class="video-card-actions">
            <a href="${video.download_url}" class="btn-download-sm" download>
              <i data-lucide="download" style="width: 14px; height: 14px;"></i>
              Descargar
            </a>

            <span class="video-id-badge">${video.id.slice(0, 8)}</span>

            <div class="video-card-actions-right">
              <button class="btn-info-sm" onclick="openJobDetail('${video.id}')" data-tooltip="Personalizar Subtítulos / Editar" style="background: rgba(168, 85, 247, 0.08); border-color: rgba(168, 85, 247, 0.25); color: var(--accent-1);">
                <i data-lucide="type" style="width: 14px; height: 14px;"></i>
              </button>

              <button class="btn-info-sm tooltip-left" onclick="openRerenderModal('${video.id}')" data-tooltip="Re-renderizar: cambiar música o subtítulos sin regenerar audio/B-roll" style="background: rgba(236, 72, 153, 0.08); border-color: rgba(236, 72, 153, 0.25); color: #ec4899;">
                <i data-lucide="film" style="width: 14px; height: 14px;"></i>
              </button>

              <button class="btn-info-sm tooltip-left" onclick="showVideoDetails('${video.id}')" data-tooltip="Copys de Redes Sociales">
                <i data-lucide="share-2" style="width: 14px; height: 14px;"></i>
              </button>

              <button class="btn-info-sm tooltip-left" onclick="publishVideoToYoutube('${video.id}', this)" data-tooltip="Publicar en YouTube" style="background: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.25); color: #ef4444; display: flex; align-items: center; justify-content: center;">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-youtube" style="display: block;"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17z"/><path d="m10 15 5-3-5-3z"/></svg>
              </button>

              <button class="btn-info-sm tooltip-left" onclick="showVideoResources('${video.id}')" data-tooltip="Lista audios, B-roll, clips procesados y música usados en el render." style="background: rgba(6,182,212,0.08); border-color: rgba(6,182,212,0.25); color: var(--accent-2);">
                <i data-lucide="folder" style="width: 14px; height: 14px;"></i>
              </button>

              <button class="btn-delete-sm tooltip-left" onclick="deleteJob('${video.id}', this)" data-tooltip="Eliminar video">
                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
              </button>
            </div>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
    lucide.createIcons();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⚠️</div><p>Error al cargar la galería: ${err.message}</p></div>`;
  }
}

async function deleteJob(jobId, btnEl) {
  if (!confirm('¿Eliminar este video? Esta acción no se puede deshacer.')) return;

  btnEl.disabled = true;
  btnEl.style.opacity = '0.4';

  try {
    const res = await fetch(`${API}/jobs/${jobId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('No se pudo eliminar el video');

    // Animar y remover la card
    const card = btnEl.closest('.video-card');
    card.style.transition = 'opacity 0.3s, transform 0.3s';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.9)';
    setTimeout(() => {
      card.remove();
      const grid = document.getElementById('gallery-grid');
      if (!grid.querySelector('.video-card')) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🎬</div><p>No quedan videos en la galería.</p></div>`;
      }
    }, 300);

    showToast('Video eliminado', 'info');
  } catch (err) {
    showToast(err.message, 'error');
    btnEl.disabled = false;
    btnEl.style.opacity = '1';
  }
}

// ── Jobs list ─────────────────────────────────────────────────────

async function loadJobs() {
  const container = document.getElementById('jobs-list');
  container.innerHTML =
    '<div class="empty-state"><div class="empty-icon">⏳</div><p>Cargando...</p></div>';

  try {
    const res = await fetch(`${API}/jobs`);
    const data = await res.json();

    if (!data.jobs || data.jobs.length === 0) {
      container.innerHTML =
        '<div class="empty-state"><div class="empty-icon">📋</div><p>No hay jobs aún. ¡Crea tu primer video!</p></div>';
      return;
    }

    container.innerHTML = '';
    data.jobs.forEach((job) => {
      const isRunning = !['done', 'failed', 'pending', 'step1_done'].includes(job.status);
      const isWaiting = job.status === 'step1_done';
      const statusClass =
        job.status === 'done'
          ? 'done'
          : job.status === 'failed'
            ? 'failed'
            : isWaiting
              ? 'waiting'
              : isRunning
                ? 'running'
                : 'pending';

      const row = document.createElement('div');
      row.className = 'job-row';
      row.onclick = () => openJobDetail(job.id);
      row.innerHTML = `
        <div class="job-status-badge ${statusClass}">${isWaiting ? '✏️ esperando' : job.status.replace(/_/g, ' ')}</div>
        <div class="job-info">
          <div class="job-topic">${job.topic}</div>
          <div class="job-date">${formatDate(job.created_at)}</div>
        </div>
        <div class="job-id-text">${job.id.slice(0, 8)}</div>
        ${
          job.has_video
            ? `<a href="${API}/output/${job.id}" class="btn-download-xs" download title="Descargar video" onclick="event.stopPropagation()">
            <i data-lucide="download" style="width: 14px; height: 14px;"></i>
        </a>`
            : ''
        }
      `;
      container.appendChild(row);
    });
    lucide.createIcons();
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>Error: ${err.message}</p></div>`;
  }
}

function showRetryForStep1() {
  const resultEl = document.getElementById('script-result');
  const metaEl = document.getElementById('script-meta-info');
  const container = document.getElementById('scenes-container');
  const editorConfirmArea = document.getElementById('editor-confirm-area');
  const msgEl = editorConfirmArea.querySelector('.editor-confirm-msg');
  const hintEl = editorConfirmArea.querySelector('.editor-confirm-hint');
  const btnEl = document.getElementById('confirm-script-btn');

  metaEl.textContent = 'Sin guión disponible (Fallo en generación)';
  container.innerHTML = `
    <div class="empty-state" style="grid-column: 1/-1;">
      <div class="empty-icon" style="color: #ef4444; font-size: 2.5rem; margin-bottom: 10px;">⚠️</div>
      <p style="color: var(--text-primary); font-weight: 600; font-size: 1.1rem; margin-bottom: 5px;">El Paso 1 falló</p>
      <p style="color: var(--text-muted); font-size: 0.88rem; max-width: 400px; margin: 0 auto; line-height: 1.5;">La llamada al modelo de lenguaje falló antes de poder redactar y estructurar el guión.</p>
    </div>
  `;

  resultEl.classList.remove('hidden');
  editorConfirmArea.classList.remove('hidden');

  msgEl.innerHTML = `
    <i data-lucide="alert-circle" style="width: 18px; height: 18px; color: #ef4444; display: inline-block; vertical-align: middle;"></i>
    <strong>El Paso 1 falló.</strong> Puedes cambiar la configuración del modelo de texto arriba y volver a intentar.
  `;
  hintEl.textContent = 'Al reintentar, se volverá a solicitar la redacción del guión.';
  btnEl.innerHTML = `
    <i data-lucide="refresh-cw" style="width: 18px; height: 18px; margin-right: 6px; display: inline-block; vertical-align: middle;"></i>
    Reintentar Generar Guión (Paso 1)
  `;
  lucide.createIcons();
}

async function openJobDetail(jobId) {
  scriptRendered = false;
  currentJobId = jobId;
  currentJobOptions = {};
  showSection('create');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  document.getElementById('download-area').classList.add('hidden');
  document.getElementById('editor-confirm-area').classList.add('hidden');
  showProgressPanel(jobId);

  const res = await fetch(`${API}/jobs/${jobId}`);
  const job = await res.json();

  currentJobStatus = job.status;

  updateStepsUI(job.status);
  updateStatusText(job.status, job.error);
  applySavedOptionsToControls(job.options || job.script?.options);

  if (job.script?.escenas) {
    renderScript(job.script, job.status);
  } else if (job.status === 'failed') {
    showRetryForStep1();
  }

  if (job.status === 'done') {
    const downloadArea = document.getElementById('download-area');
    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.href = `${API}/output/${jobId}`;
    downloadBtn.setAttribute('download', `short-ia-${jobId.slice(0, 8)}.mp4`);
    downloadArea.classList.remove('hidden');
    initPreviewPlayer(jobId, job.script);
  } else if (job.status !== 'failed') {
    startPolling(jobId);
  }

  // Si está esperando confirmación, iniciar polling para detectar cambios
  if (job.status === 'step1_done') {
    startPolling(jobId);
  }
}

let localTracksCached = [];

function updateBgmTrackState() {
  const bgmMode = document.getElementById('bgm-mode');
  const bgmTrack = document.getElementById('bgm-track');

  if (!bgmMode || !bgmTrack) return;

  const currentVal = bgmTrack.value;

  if (bgmMode.value === 'specific') {
    bgmTrack.removeAttribute('disabled');
    bgmTrack.innerHTML = '<option value="">Auto</option>';
    localTracksCached.forEach((track) => {
      const option = document.createElement('option');
      option.value = track.filename;
      option.textContent = track.filename;
      bgmTrack.appendChild(option);
    });
    bgmTrack.value = currentVal;
  } else if (bgmMode.value === 'freesound') {
    bgmTrack.removeAttribute('disabled');
    bgmTrack.innerHTML = `
      <option value="auto">Auto (Buscar según tono)</option>
      <option value="chill lofi">Chill Lofi</option>
      <option value="inspiring cinematic">Inspiring Cinematic</option>
      <option value="upbeat corporate">Upbeat Corporate</option>
      <option value="dark ambient">Dark Ambient</option>
      <option value="cyberpunk synthwave">Cyberpunk Synthwave</option>
      <option value="custom">-- Escribir búsqueda personalizada --</option>
    `;
    if (
      currentVal &&
      currentVal !== 'auto' &&
      ![
        'chill lofi',
        'inspiring cinematic',
        'upbeat corporate',
        'dark ambient',
        'cyberpunk synthwave',
        'custom',
      ].includes(currentVal)
    ) {
      const option = document.createElement('option');
      option.value = currentVal;
      option.textContent = currentVal;
      bgmTrack.insertBefore(option, bgmTrack.lastElementChild);
    }
    bgmTrack.value = currentVal || 'auto';
  } else {
    bgmTrack.setAttribute('disabled', 'true');
    bgmTrack.innerHTML = '<option value="">Auto</option>';
    bgmTrack.value = '';
  }
}

function applySavedOptionsToControls(options) {
  if (!options) return;
  const style = options.subtitle_style || {};
  const bgm = options.bgm || {};
  const setValue = (id, value) => {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) el.value = value;
  };
  setValue('sub-font-name', style.font_name);
  setValue('sub-font-size', style.font_size);
  setValue('sub-position', style.position);
  setValue('sub-primary-color', style.primary_color);
  setValue('sub-active-color', style.active_color);
  setValue('sub-outline-size', style.outline_size);
  setValue('sub-uppercase', String(style.uppercase ?? true));
  setValue('sub-words-per-block', style.words_per_block);
  setValue('bgm-mode', bgm.mode);
  setValue('bgm-track', bgm.filename);
  setValue('bgm-volume', bgm.volume);
  updateBgmTrackState();
  updateLiveSubtitlePreview();
}

let subtitlesTimeline = [];

function buildSubtitlesTimeline(script) {
  subtitlesTimeline = [];
  if (!script || !script.escenas) return;

  let timeOffsetSec = 0;
  script.escenas.forEach((escena) => {
    const words = escena.timestamps_json || [];
    const wordsPerBlock = Math.min(
      6,
      Math.max(1, parseInt(document.getElementById('sub-words-per-block')?.value || '3', 10) || 3),
    );
    const uppercase = (document.getElementById('sub-uppercase')?.value || 'true') === 'true';
    for (let i = 0; i < words.length; i += wordsPerBlock) {
      const chunk = words.slice(i, i + wordsPerBlock);
      if (chunk.length === 0) continue;

      const start = chunk[0].start + timeOffsetSec;
      const end = chunk[chunk.length - 1].end + timeOffsetSec;

      const wordsDetails = chunk.map((w) => ({
        word: uppercase ? w.word.toUpperCase() : w.word,
        start: w.start + timeOffsetSec,
        end: w.end + timeOffsetSec,
      }));

      subtitlesTimeline.push({ start, end, words: wordsDetails });
    }
    timeOffsetSec += (escena.duracion_audio_real_ms || 0) / 1000;
  });
}

function updateLiveSubtitlePreview() {
  const fontSelect = document.getElementById('sub-font-name');
  const sizeSelect = document.getElementById('sub-font-size');
  const posSelect = document.getElementById('sub-position');
  const textEl = document.getElementById('preview-subtitles-text');
  const overlayEl = document.getElementById('preview-subtitles-overlay');

  if (!fontSelect || !sizeSelect || !posSelect || !textEl || !overlayEl) return;

  const fontName = fontSelect.value;
  const fontSize = parseInt(sizeSelect.value, 10);
  const position = posSelect.value;
  const primaryColor = document.getElementById('sub-primary-color')?.value || '#ffffff';
  const outlineSize = parseInt(document.getElementById('sub-outline-size')?.value || '14', 10);

  // Aplicar Tipografía
  textEl.style.fontFamily = `"${fontName}", sans-serif`;
  if (fontName === 'Impact') {
    textEl.style.fontFamily = 'Impact, sans-serif';
  } else if (fontName === 'Courier New') {
    textEl.style.fontFamily = '"Courier New", monospace';
  }

  // Aplicar Tamaño proporcional (ancho de la caja es 280px, original es 1080px)
  const ratio = 280 / 1080;
  const scaledSize = fontSize * ratio;
  textEl.style.fontSize = `${scaledSize}px`;
  textEl.style.color = primaryColor;
  const outlinePx = Math.max(1, Math.round(outlineSize * ratio));
  textEl.style.textShadow = `${outlinePx}px ${outlinePx}px 0 #000, -${outlinePx}px -${outlinePx}px 0 #000, ${outlinePx}px -${outlinePx}px 0 #000, -${outlinePx}px ${outlinePx}px 0 #000, 0 0 6px rgba(0,0,0,0.8)`;

  // Aplicar Posición
  overlayEl.style.top = 'auto';
  overlayEl.style.bottom = 'auto';
  overlayEl.style.transform = 'none';

  if (position === 'top') {
    overlayEl.style.top = '10%';
  } else if (position === 'center') {
    overlayEl.style.top = '50%';
    overlayEl.style.transform = 'translateY(-50%)';
  } else {
    // bottom
    overlayEl.style.bottom = '12%';
  }

  // Forzar actualización del texto actual si el reproductor existe
  const videoEl = document.getElementById('preview-video-player');

  if (videoEl) {
    updateSubtitleTextForTime(videoEl.currentTime);
  }
}

function updateSubtitleTextForTime(currentTime) {
  const textEl = document.getElementById('preview-subtitles-text');
  if (!textEl) return;

  const activeBlock = subtitlesTimeline.find((b) => currentTime >= b.start && currentTime <= b.end);

  if (activeBlock) {
    const activeColor = document.getElementById('sub-active-color')?.value || '#ffff00';

    const wordsHtml = activeBlock.words.map((w) => {
      const isActive = currentTime >= w.start && currentTime <= w.end;

      return `<span style="color: ${isActive ? activeColor : 'inherit'}">${w.word}</span>`;
    });

    // Dividir en dos líneas si hay 4 o más palabras
    let finalHtml = '';

    if (wordsHtml.length >= 4) {
      const half = Math.ceil(wordsHtml.length / 2);
      const firstPart = wordsHtml.slice(0, half).join(' ');
      const secondPart = wordsHtml.slice(half).join(' ');
      finalHtml = `${firstPart}<br />${secondPart}`;
    } else {
      finalHtml = wordsHtml.join(' ');
    }

    textEl.innerHTML = finalHtml;
    textEl.style.visibility = 'visible';
  } else {
    const videoEl = document.getElementById('preview-video-player');

    if (videoEl && videoEl.paused && videoEl.currentTime < 0.2) {
      textEl.textContent = 'Texto de Preview';
      textEl.style.visibility = 'visible';
    } else {
      textEl.style.visibility = 'hidden';
    }
  }
}

function initPreviewPlayer(jobId, script) {
  const videoEl = document.getElementById('preview-video-player');

  if (!videoEl) return;

  currentScript = script;
  buildSubtitlesTimeline(script);

  videoEl.src = `${API}/output/${jobId}/stream/clean?t=${Date.now()}`;
  videoEl.load();

  videoEl.ontimeupdate = () => {
    updateSubtitleTextForTime(videoEl.currentTime);
  };

  updateLiveSubtitlePreview();
}

async function applySubtitleStyles() {
  if (!currentJobId) {
    return;
  }

  const btn = document.getElementById('apply-sub-styles-btn');
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Re-generando video...';

  const subtitleStyle = getSubtitleStyleFromControls();

  try {
    const res = await fetch(`${API}/jobs/${currentJobId}/subtitles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subtitle_style: subtitleStyle,
        bgm: getBgmOptionsFromControls(),
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Error al aplicar estilos');
    }

    showToast('¡Estilo aplicado! Video re-generado con éxito.', 'success');

    // Recargar la preview del video y recalculación de subtítulos
    if (currentScript) {
      buildSubtitlesTimeline(currentScript);
    }

    const videoEl = document.getElementById('preview-video-player');

    if (videoEl) {
      videoEl.src = `${API}/output/${currentJobId}/stream/clean?t=${Date.now()}`;
      videoEl.load();
    }

    updateLiveSubtitlePreview();

    // Actualizar enlace de descarga con cache buster
    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.href = `${API}/output/${currentJobId}?t=${Date.now()}`;
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

let loadedVideoEntregables = null;

async function showVideoDetails(jobId) {
  metadataJobId = jobId;
  const modal = document.getElementById('metadata-modal');
  const contentArea = document.getElementById('meta-tab-content');

  modal.classList.remove('hidden');
  contentArea.innerHTML = '<div class="empty-state">⏳ Cargando entregables...</div>';
  loadedVideoEntregables = null;

  try {
    const res = await fetch(`${API}/jobs/${jobId}`);
    if (!res.ok) throw new Error('No se pudo cargar el detalle del video');
    const job = await res.json();

    if (job.script && job.script.entregables) {
      loadedVideoEntregables = job.script.entregables;
      switchMetaTab('youtube');
    } else {
      contentArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📂</div>
          <p>No se encontraron entregables generados para este video.</p>
        </div>`;
    }
  } catch (err) {
    contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Error: ${err.message}</p>
      </div>`;
  }
}

function switchMetaTab(platform) {
  const modal = document.getElementById('metadata-modal');
  const tabs = modal.querySelectorAll('.meta-tab');
  tabs.forEach((tab) => {
    if (tab.getAttribute('data-platform') === platform) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  const contentArea = document.getElementById('meta-tab-content');
  if (!loadedVideoEntregables || !loadedVideoEntregables[platform]) {
    contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <p>No hay contenido disponible para la plataforma ${platform.toUpperCase()}.</p>
      </div>`;
    return;
  }

  const data = loadedVideoEntregables[platform];
  const items = data.tags || data.hashtags || [];
  const tagsHtml =
    items.length > 0
      ? `<div class="meta-item">
         <div class="meta-item-header">
           <span class="meta-item-label">${data.tags ? 'Etiquetas / Tags' : 'Hashtags'}</span>
            <button class="btn-copy" onclick="copyTextToClipboard('${platform}-tags-val', this)">
             <i data-lucide="copy" style="width: 12px; height: 12px;"></i>
             Copiar
            </button>
         </div>
         <div class="meta-item-value" id="${platform}-tags-val">${items.join(', ')}</div>
       </div>`
      : '';

  contentArea.innerHTML = `
    <div class="meta-item">
      <div class="meta-item-header">
        <span class="meta-item-label">Título Sugerido</span>
        <button class="btn-copy" onclick="copyTextToClipboard('${platform}-title-val', this)">
          <i data-lucide="copy" style="width: 12px; height: 12px;"></i>
          Copiar
        </button>
      </div>
      <div class="meta-item-value" id="${platform}-title-val">${data.titulo}</div>
    </div>
    <div class="meta-item">
      <div class="meta-item-header">
        <span class="meta-item-label">Descripción / Copy</span>
        <button class="btn-copy" onclick="copyTextToClipboard('${platform}-desc-val', this)">
          <i data-lucide="copy" style="width: 12px; height: 12px;"></i>
          Copiar
        </button>
      </div>
      <div class="meta-item-value" id="${platform}-desc-val">${data.descripcion}</div>
    </div>
    ${tagsHtml}
  `;
  lucide.createIcons();
}

function copyTextToClipboard(elementId, btnEl) {
  const el = document.getElementById(elementId);
  if (!el) return;

  navigator.clipboard
    .writeText(el.innerText)
    .then(() => {
      const originalContent = btnEl.innerHTML;
      btnEl.innerHTML = '¡Copiado!';
      btnEl.style.color = '#22c55e';
      setTimeout(() => {
        btnEl.innerHTML = originalContent;
        btnEl.style.color = '';
      }, 2000);
    })
    .catch(() => {
      showToast('No se pudo copiar el texto', 'error');
    });
}

async function showVideoResources(jobId) {
  const modal = document.getElementById('resources-modal');
  const contentArea = document.getElementById('resources-content');

  modal.classList.remove('hidden');
  contentArea.innerHTML = '<div class="empty-state">⏳ Cargando recursos...</div>';

  try {
    const res = await fetch(`${API}/jobs/${jobId}`);
    if (!res.ok) throw new Error('No se pudo cargar el detalle del video');
    const job = await res.json();

    if (job.script && job.script.escenas) {
      let html = '';

      // Intentar obtener la configuración real de BGM
      const opts = job.options || job.script?.options;
      const bgmOpts = opts?.bgm || { mode: 'tone', volume: 0.2 };
      const tono = job.script.meta?.tono || 'N/A';

      let bgmDisplayTitle = '';
      let bgmDisplayDetail = '';

      if (bgmOpts.mode === 'none') {
        bgmDisplayTitle = 'Sin Música';
        bgmDisplayDetail = 'El video fue generado sin música de fondo.';
      } else if (bgmOpts.mode === 'freesound') {
        bgmDisplayTitle = 'Freesound API';
        bgmDisplayDetail = `Búsqueda: "${bgmOpts.filename}" (Volumen: ${bgmOpts.volume})`;
      } else if (bgmOpts.mode === 'specific') {
        bgmDisplayTitle = 'Pista Local Específica';
        bgmDisplayDetail = `Archivo: ${bgmOpts.filename} (Volumen: ${bgmOpts.volume})`;
      } else if (bgmOpts.mode === 'random') {
        bgmDisplayTitle = 'Pista Local Aleatoria';
        bgmDisplayDetail = `Volumen: ${bgmOpts.volume}`;
      } else {
        bgmDisplayTitle = 'Automático por Tono';
        bgmDisplayDetail = `Tono detectado: "${tono}" (Volumen: ${bgmOpts.volume})`;
      }

      html += `
        <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 12px 16px; margin-bottom: 16px;">
          <h4 style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 8px; margin-top: 0;">Música de Fondo General (BGM)</h4>
          <div style="font-family: monospace; font-size: 0.85rem; color: var(--accent-2);">${bgmDisplayTitle}</div>
          <div style="color: var(--text-muted); font-size: 0.75rem; margin-top: 4px;">${bgmDisplayDetail}</div>
        </div>
      `;

      job.script.escenas.forEach((escena) => {
        const hasMedia = Boolean(escena.broll_preprocessed_path || escena.broll_path);
        const isImage =
          escena.broll_type === 'image' ||
          (escena.broll_path && /\.(jpg|jpeg|png|webp)$/i.test(escena.broll_path));
        const mediaUrl = `${API}/jobs/${job.id}/scenes/${escena.id}/media`;
        const audioUrl = escena.audio_path
          ? `${API}/jobs/${job.id}/scenes/${escena.id}/audio`
          : null;

        const mediaPreviewHtml = hasMedia
          ? isImage
            ? `<img src="${mediaUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);" />`
            : `<video src="${mediaUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm);" controls preload="metadata" playsinline></video>`
          : `<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--text-muted); font-size: 0.8rem;"><i data-lucide="image-off" style="width: 24px; height: 24px; margin-bottom: 6px;"></i>Sin preview de asset</div>`;

        html += `
          <div class="scene-resource-card" style="border: 1px solid rgba(255,255,255,0.15); border-radius: var(--radius); padding: 18px; margin-bottom: 16px; background: rgba(18, 18, 30, 0.95); box-shadow: 0 4px 20px rgba(0,0,0,0.5);">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px; margin-bottom: 14px;">
              <span class="scene-id" style="font-size: 0.9rem; font-weight: 700;">Escena ${escena.id}</span>
              <span style="font-size: 0.8rem; color: var(--text-secondary);">${escena.duracion_escena_segundos} segs planificados ${escena.duracion_audio_real_ms ? `(${(escena.duracion_audio_real_ms / 1000).toFixed(2)}s real)` : ''}</span>
            </div>
            
            <div class="scene-resource-grid" style="display: grid; grid-template-columns: 1fr 240px; gap: 16px; align-items: start;">
              <!-- Columna Izquierda: Información de textos y audios -->
              <div style="display: flex; flex-direction: column; gap: 12px;">
                <div>
                  <strong style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; display: block; margin-bottom: 4px;">Locución (Voz):</strong>
                  <div style="font-size: 0.9rem; color: var(--text-primary); line-height: 1.4; background: rgba(0,0,0,0.3); padding: 8px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05);">
                    "${escena.texto_voz}"
                  </div>
                  ${
                    audioUrl
                      ? `<audio controls src="${audioUrl}" style="width: 100%; height: 32px; margin-top: 6px;" preload="none"></audio>`
                      : ''
                  }
                </div>
                
                <div>
                  <strong style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; display: block; margin-bottom: 4px;">Texto en pantalla (Subtítulo):</strong>
                  <div style="font-size: 0.85rem; font-weight: 600; color: var(--accent-3); background: rgba(245, 158, 11, 0.08); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(245, 158, 11, 0.2);">
                    "${escena.texto_pantalla}"
                  </div>
                </div>

                <div>
                  <strong style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; display: block; margin-bottom: 4px;">Descripción Visual / Prompt B-Roll:</strong>
                  <div style="font-size: 0.82rem; color: var(--accent-2); font-style: italic; background: rgba(6, 182, 212, 0.06); padding: 6px 10px; border-radius: 6px; border: 1px solid rgba(6, 182, 212, 0.2);">
                    "${escena.descripcion_visual_broll}"
                  </div>
                </div>

                <div style="font-family: monospace; font-size: 0.75rem; color: var(--text-muted); word-break: break-all;">
                  <strong>Original:</strong> ${escena.broll_path || 'N/A'}<br/>
                  <strong>Procesado:</strong> ${escena.broll_preprocessed_path || 'N/A'}
                </div>
              </div>

              <!-- Columna Derecha: Preview multimedia y Acciones -->
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <div style="position: relative; width: 100%; aspect-ratio: 9/16; background: #000; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid rgba(255,255,255,0.15); box-shadow: 0 4px 12px rgba(0,0,0,0.5);">
                  ${mediaPreviewHtml}
                </div>

                <div style="display: flex; flex-direction: column; gap: 6px; width: 100%;">
                  <button class="btn-copy" onclick="closeResourcesModal(); openIaBrollModal('${job.id}', ${escena.id}, '${(escena.descripcion_visual_broll || '').replace(/'/g, "\\'")}')" data-tooltip="Generar una nueva imagen con IA (Gemini) usando un prompt personalizado." style="width: 100%; justify-content: center; font-size: 0.78rem; padding: 6px 10px; background: rgba(168, 85, 247, 0.15); border-color: rgba(168, 85, 247, 0.4); color: #a855f7; font-weight: 600;">
                    <i data-lucide="sparkles" style="width: 13px; height: 13px;"></i> 🤖 Generar IA
                  </button>
                  <div style="display: flex; gap: 6px;">
                    <button class="btn-copy" onclick="closeResourcesModal(); openBrollSearchModal('${job.id}', ${escena.id}, '${(escena.descripcion_visual_broll || '').replace(/'/g, "\\'")}')" data-tooltip="Buscar y asignar un video de stock para esta escena." style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 5px 6px; background: rgba(6, 182, 212, 0.1); border-color: rgba(6, 182, 212, 0.3); color: #06b6d4;">
                      <i data-lucide="video" style="width: 12px; height: 12px;"></i> Stock
                    </button>
                    <button class="btn-copy" onclick="closeResourcesModal(); triggerBrollUpload('${job.id}', ${escena.id})" data-tooltip="Subir video o imagen local para esta escena." style="flex: 1; justify-content: center; font-size: 0.75rem; padding: 5px 6px;">
                      <i data-lucide="upload" style="width: 12px; height: 12px;"></i> Local
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      });
      contentArea.innerHTML = html;
      lucide.createIcons();
    } else {
      contentArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📂</div>
          <p>No se encontraron datos estructurados en este job.</p>
        </div>`;
    }
  } catch (err) {
    contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Error: ${err.message}</p>
      </div>`;
  }
}

function closeResourcesModal() {
  document.getElementById('resources-modal').classList.add('hidden');
}

function closeMetadataModal() {
  document.getElementById('metadata-modal').classList.add('hidden');
  metadataJobId = null;
}

async function regenerateDeliverables() {
  if (!metadataJobId) return;

  const btn = document.getElementById('btn-regenerate-metadata');
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML =
    '<i data-lucide="loader" class="spin" style="width: 14px; height: 14px"></i> Regenerando...';
  lucide.createIcons();

  const contentArea = document.getElementById('meta-tab-content');
  contentArea.innerHTML = '<div class="empty-state">⏳ Regenerando entregables con IA...</div>';

  try {
    const res = await fetch(`${API}/jobs/${metadataJobId}/regenerate-metadata`, {
      method: 'POST',
    });

    if (!res.ok) {
      const err = await res.json();

      throw new Error(err.error || 'No se pudo regenerar la metadata');
    }

    const data = await res.json();
    showToast('¡Textos de redes regenerados con éxito!', 'success');

    loadedVideoEntregables = data.entregables;
    switchMetaTab('youtube');
  } catch (err) {
    showToast(err.message, 'error');
    contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <p>Error al regenerar: ${err.message}</p>
      </div>`;
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
    lucide.createIcons();
  }
}

let currentBrollJobId = null;
let currentBrollSceneId = null;

function openIaBrollModal(jobId, sceneId, defaultPrompt) {
  currentBrollJobId = jobId;
  currentBrollSceneId = sceneId;

  const modal = document.getElementById('ia-broll-modal');
  const input = document.getElementById('ia-broll-prompt-input');

  if (input) input.value = defaultPrompt || '';
  if (modal) modal.classList.remove('hidden');
}

function closeIaBrollModal() {
  const modal = document.getElementById('ia-broll-modal');
  if (modal) modal.classList.add('hidden');
}

async function submitIaBrollGeneration() {
  if (!currentBrollJobId || !currentBrollSceneId) return;

  const promptInput = document.getElementById('ia-broll-prompt-input');
  const prompt = promptInput?.value?.trim();

  if (!prompt || prompt.length < 3) {
    showToast(
      'Ingresa un prompt o descripción para generar la imagen (mínimo 3 caracteres)',
      'error',
    );
    return;
  }

  const btn = document.getElementById('btn-submit-ia-broll');
  btn.disabled = true;
  const origHtml = btn.innerHTML;
  btn.innerHTML =
    '<i data-lucide="loader" class="animate-spin" style="width: 14px; height: 14px;"></i> Generando...';
  lucide.createIcons();

  showToast('Generando nueva imagen con IA (Gemini)... 🎨', 'info');

  try {
    const res = await fetch(
      `${API}/jobs/${currentBrollJobId}/scenes/${currentBrollSceneId}/broll/generate-ia`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      },
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al generar la imagen con IA');
    }

    const data = await res.json();
    showToast('¡Imagen generada por IA aplicada con éxito!', 'success');

    closeIaBrollModal();
    openJobDetail(currentBrollJobId);

    if (data.re_triggered) {
      showToast('Re-generando video completo con la nueva imagen...', 'info');
      startPolling(currentBrollJobId);
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHtml;
    lucide.createIcons();
  }
}

function openBrollSearchModal(jobId, sceneId, defaultQuery) {
  currentBrollJobId = jobId;
  currentBrollSceneId = sceneId;

  const modal = document.getElementById('broll-search-modal');
  const input = document.getElementById('broll-search-input');
  const resultsArea = document.getElementById('broll-search-results');

  input.value = defaultQuery || '';
  resultsArea.innerHTML = '';
  modal.classList.remove('hidden');

  if (defaultQuery) {
    performBrollSearch();
  }
}

function closeBrollSearchModal() {
  document.getElementById('broll-search-modal').classList.add('hidden');
}

async function performBrollSearch() {
  const query = document.getElementById('broll-search-input').value.trim();
  const resultsArea = document.getElementById('broll-search-results');

  if (!query) {
    showToast('Ingresa un término de búsqueda', 'error');
    return;
  }

  resultsArea.innerHTML =
    '<div class="empty-state" style="grid-column: 1/-1;">⏳ Buscando videos de stock...</div>';

  try {
    const res = await fetch(`${API}/broll/search?query=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('No se pudieron obtener resultados de stock');

    const data = await res.json();
    const results = data.results || [];

    if (results.length === 0) {
      resultsArea.innerHTML =
        '<div class="empty-state" style="grid-column: 1/-1;">📭 No se encontraron videos. Intenta otra palabra clave en inglés.</div>';
      return;
    }

    let html = '';
    results.forEach((v) => {
      html += `
        <div class="broll-search-item" onclick="selectBrollVideo('${v.download_url}', '${v.source || 'pexels'}')" style="cursor: pointer; position: relative; border-radius: var(--radius-sm); overflow: hidden; border: 1px solid var(--border-color); background: rgba(0,0,0,0.2); transition: all 0.2s;">
          <img src="${v.image}" style="width: 100%; height: 100px; object-fit: cover; display: block;" />
          <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 4px 6px; background: rgba(0,0,0,0.7); font-size: 0.7rem; color: #fff; display: flex; justify-content: space-between;">
            <span>⏱ ${v.duration}s</span>
            <span style="color: var(--accent-2);">${v.source || 'pexels'}</span>
          </div>
          <div class="hover-overlay" style="position: absolute; top:0; left:0; right:0; bottom:0; background: rgba(168, 85, 247, 0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s;">
            <span style="background: var(--accent-1); color: #fff; font-size: 0.75rem; padding: 4px 8px; border-radius: var(--radius-sm); font-weight: 600;">Seleccionar</span>
          </div>
        </div>
      `;
    });
    resultsArea.innerHTML = html;

    // Configurar overlays
    const items = resultsArea.querySelectorAll('.broll-search-item');
    items.forEach((item) => {
      item.addEventListener('mouseenter', () => {
        item.querySelector('.hover-overlay').style.opacity = '1';
        item.style.borderColor = 'var(--accent-1)';
      });
      item.addEventListener('mouseleave', () => {
        item.querySelector('.hover-overlay').style.opacity = '0';
        item.style.borderColor = 'var(--border-color)';
      });
    });

    // Traducir los iconos que acabamos de meter
    lucide.createIcons();
  } catch (err) {
    resultsArea.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">⚠️ Error: ${err.message}</div>`;
  }
}

async function selectBrollVideo(downloadUrl, source = 'pexels') {
  if (!currentBrollJobId || !currentBrollSceneId) return;

  closeBrollSearchModal();
  showToast('Descargando y aplicando nuevo B-Roll...', 'info');

  try {
    const res = await fetch(
      `${API}/jobs/${currentBrollJobId}/scenes/${currentBrollSceneId}/broll`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ download_url: downloadUrl, source }),
      },
    );

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Error al asignar el video');
    }

    const data = await res.json();
    showToast(data.message, 'success');

    openJobDetail(currentBrollJobId);
    if (data.re_triggered) {
      showToast('Re-generando video completo con el nuevo B-Roll...', 'info');
      startPolling(currentBrollJobId);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function triggerBrollUpload(jobId, sceneId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'video/mp4,video/quicktime,image/jpeg,image/png,image/webp';
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) uploadLocalBroll(jobId, sceneId, file);
  };
  input.click();
}

async function uploadLocalBroll(jobId, sceneId, file) {
  showToast('Subiendo material local...', 'info');
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await fetch(`${API}/jobs/${jobId}/scenes/${sceneId}/broll/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'No se pudo subir el material local');
    }
    const data = await res.json();
    showToast(data.message, 'success');
    openJobDetail(jobId);
    if (data.re_triggered) {
      startPolling(jobId);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function playStaticVoicePreview(selectId, audioPlayerId = 'voice-preview-player') {
  const selectEl = document.getElementById(selectId);

  if (!selectEl) return;

  let voiceName = selectEl.value;

  if (!voiceName) {
    voiceName = 'Puck'; // default voice name
  }

  const audioEl = document.getElementById(audioPlayerId);

  if (!audioEl) return;

  showToast(`Reproduciendo preview estático de ${voiceName}...`, 'info');
  audioEl.src = `/audio/voices/${voiceName.toLowerCase()}.mp3`;
  audioEl.classList.remove('hidden');
  audioEl.style.display = 'block';
  audioEl.play().catch((err) => {
    console.warn('No se pudo reproducir el preview estático:', err);
    showToast('No se pudo cargar el audio estático de esta voz.', 'warning');
  });
}

async function previewVoice() {
  const audioEl = document.getElementById('voice-preview-player');
  const geminiVoice = document.getElementById('gemini-voice').value || undefined;
  const voiceInstructions = document.getElementById('voice-instructions').value.trim() || undefined;
  const voiceStyle = document.getElementById('voice-style').value || undefined;
  const selectedTTSProvider = document.getElementById('tts-provider').value || undefined;

  const previewText = document.getElementById('topic-input').value.trim();
  const isDefaultText =
    !previewText || previewText === 'Hola, este es un preview de voz para Short IA.';

  // Si no hay personalizaciones de entonación o estilo, reproducimos el audio estático para ahorrar tokens
  if (
    isDefaultText &&
    !voiceInstructions &&
    !voiceStyle &&
    (!selectedTTSProvider || selectedTTSProvider === 'gemini')
  ) {
    const voiceName = geminiVoice || 'Puck';
    showToast(`Reproduciendo preview estático de ${voiceName} (ahorrando tokens)...`, 'success');
    audioEl.src = `/audio/voices/${voiceName.toLowerCase()}.mp3`;
    audioEl.classList.remove('hidden');
    audioEl.style.display = 'block';
    await audioEl.play().catch(() => {});
    return;
  }

  const payload = {
    text: previewText || 'Hola, este es un preview de voz para Short IA.',
    tts_provider:
      selectedTTSProvider ||
      (shouldForceGeminiTTS(geminiVoice, voiceInstructions, voiceStyle) ? 'gemini' : undefined),
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
  };

  showToast('Generando preview de voz...', 'info');
  try {
    const res = await fetch(`${API}/tts/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'No se pudo generar el preview');
    }
    const blob = await res.blob();
    audioEl.src = URL.createObjectURL(blob);
    audioEl.classList.remove('hidden');
    audioEl.style.display = 'block';
    await audioEl.play().catch(() => {});
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadBgmTracks() {
  const select = document.getElementById('bgm-track');

  if (!select) return;

  try {
    const res = await fetch(`${API}/bgm`);

    if (!res.ok) return;

    const data = await res.json();
    localTracksCached = data.tracks || [];
    updateBgmTrackState();
  } catch (err) {
    console.warn('No se pudieron cargar pistas BGM', err);
  }
}

// ── Re-render Modal ───────────────────────────────────────────────

let rerenderJobId = null;

function openRerenderModal(jobId) {
  rerenderJobId = jobId;
  const modal = document.getElementById('rerender-modal');
  modal.classList.remove('hidden');

  // Resetear checkbox de regenerar
  const regCheck = document.getElementById('rr-regenerate-audio');
  if (regCheck) regCheck.checked = false;

  // Ocultar preview player de la modal
  const previewPlayer = document.getElementById('rr-voice-preview-player');
  if (previewPlayer) previewPlayer.classList.add('hidden');

  // Pre-cargar opciones actuales del job si están disponibles
  fetch(`${API}/jobs/${jobId}`)
    .then((r) => r.json())
    .then((job) => {
      const opts = job.options || job.script?.options;
      if (!opts) return;
      // BGM
      const bgm = opts.bgm;
      if (bgm) {
        const modeEl = document.getElementById('rr-bgm-mode');
        const trackEl = document.getElementById('rr-bgm-track');
        const volEl = document.getElementById('rr-bgm-volume');
        const volDisplay = document.getElementById('rr-bgm-volume-display');
        if (bgm.mode && modeEl) modeEl.value = bgm.mode;
        if (bgm.filename && trackEl) {
          const opt = Array.from(trackEl.options).find((o) => o.value === bgm.filename);
          if (opt) trackEl.value = bgm.filename;
        }
        if (bgm.volume !== undefined && volEl) {
          volEl.value = bgm.volume;
          if (volDisplay) volDisplay.textContent = parseFloat(bgm.volume).toFixed(2);
        }
        updateRerenderBgmState();
      }
      // Subtítulos
      const sub = opts.subtitle_style;
      if (sub) {
        const fontEl = document.getElementById('rr-sub-font');
        const sizeEl = document.getElementById('rr-sub-size');
        const posEl = document.getElementById('rr-sub-position');
        const colorEl = document.getElementById('rr-sub-color');
        const activeEl = document.getElementById('rr-sub-active-color');
        const wordsEl = document.getElementById('rr-sub-words');
        const uppercaseEl = document.getElementById('rr-sub-uppercase');

        if (sub.font_name && fontEl) fontEl.value = sub.font_name;
        if (sub.font_size && sizeEl) sizeEl.value = sub.font_size;
        if (sub.position && posEl) posEl.value = sub.position;
        if (sub.primary_color && colorEl) colorEl.value = sub.primary_color;
        if (sub.active_color && activeEl) activeEl.value = sub.active_color;
        if (sub.words_per_block && wordsEl) wordsEl.value = sub.words_per_block;

        if (typeof sub.uppercase === 'boolean' && uppercaseEl) uppercaseEl.checked = sub.uppercase;
      }
      // Voz
      const voiceName = opts.gemini_voice || '';
      const voiceInstructions = opts.voice_instructions || '';
      const voiceStyle = opts.voice_style || '';
      const nameEl = document.getElementById('rr-voice-name');
      const instEl = document.getElementById('rr-voice-instructions');
      const styleEl = document.getElementById('rr-voice-style');
      if (nameEl) nameEl.value = voiceName;
      if (instEl) instEl.value = voiceInstructions;
      if (styleEl) styleEl.value = voiceStyle;
    })
    .catch(() => {});

  lucide.createIcons();
}

function closeRerenderModal() {
  document.getElementById('rerender-modal').classList.add('hidden');
  rerenderJobId = null;
}

function updateRerenderBgmState() {
  const mode = document.getElementById('rr-bgm-mode')?.value;
  const trackEl = document.getElementById('rr-bgm-track');

  if (!trackEl) return;

  const needsTrack = mode === 'freesound' || mode === 'specific';
  trackEl.disabled = !needsTrack;
}

async function previewRerenderVoice(event) {
  event.preventDefault();
  const audioEl = document.getElementById('rr-voice-preview-player');
  const geminiVoice = document.getElementById('rr-voice-name').value || undefined;
  const voiceInstructions =
    document.getElementById('rr-voice-instructions').value.trim() || undefined;
  const voiceStyle = document.getElementById('rr-voice-style').value || undefined;

  // Si no hay instrucciones ni estilos especiales, reproducimos el audio estático para ahorrar tokens
  if (!voiceInstructions && !voiceStyle) {
    const voiceName = geminiVoice || 'Puck';
    showToast(`Reproduciendo preview estático de ${voiceName} (ahorrando tokens)...`, 'success');
    audioEl.src = `/audio/voices/${voiceName.toLowerCase()}.mp3`;
    audioEl.classList.remove('hidden');
    audioEl.style.display = 'block';
    await audioEl.play().catch(() => {});
    return;
  }

  const payload = {
    text: 'Hola, este es un preview de la nueva voz seleccionada para el re-renderizado.',
    tts_provider: 'gemini',
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
  };

  showToast('Generando preview de la nueva voz...', 'info');
  try {
    const res = await fetch(`${API}/tts/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'No se pudo generar el preview');
    }

    const blob = await res.blob();
    audioEl.src = URL.createObjectURL(blob);
    audioEl.classList.remove('hidden');
    audioEl.style.display = 'block';

    await audioEl.play().catch(() => {});
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function submitRerender() {
  if (!rerenderJobId) return;

  const btn = document.getElementById('rr-submit-btn');
  const btnText = btn.querySelector('.btn-text');
  btn.disabled = true;
  btnText.textContent = 'Procesando...';

  // Opciones de BGM
  const bgmMode = document.getElementById('rr-bgm-mode').value;
  const bgmTrackValue = document.getElementById('rr-bgm-track').value;
  const bgmVolume = parseFloat(document.getElementById('rr-bgm-volume').value);

  let bgmFilename = bgmTrackValue;

  if (bgmTrackValue === 'custom') {
    const term = prompt('Escribe el término de búsqueda para la música en Freesound (en inglés):');

    if (term && term.trim() !== '') {
      bgmFilename = term.trim();
    } else {
      bgmFilename = 'auto';
    }
  }

  const bgm = { mode: bgmMode, filename: bgmFilename, volume: bgmVolume };

  // Opciones de subtítulos
  const subtitle_style = {
    font_name: document.getElementById('rr-sub-font').value,
    font_size: parseInt(document.getElementById('rr-sub-size').value, 10),
    position: document.getElementById('rr-sub-position').value,
    primary_color: document.getElementById('rr-sub-color').value,
    active_color: document.getElementById('rr-sub-active-color').value,
    words_per_block: parseInt(document.getElementById('rr-sub-words').value, 10),
    uppercase: document.getElementById('rr-sub-uppercase').checked,
  };

  // Opciones de Voz
  const geminiVoice = document.getElementById('rr-voice-name').value || undefined;
  const voiceInstructions =
    document.getElementById('rr-voice-instructions').value.trim() || undefined;
  const voiceStyle = document.getElementById('rr-voice-style').value || undefined;

  const regenerateAudio = document.getElementById('rr-regenerate-audio')?.checked;
  const rebuildVideo = document.getElementById('rr-rebuild-video')?.checked;

  try {
    if (regenerateAudio || rebuildVideo) {
      let guionPayload = undefined;

      if (rebuildVideo) {
        // Obtener el script actual para limpiar los brolls no manuales
        const jobRes = await fetch(`${API}/jobs/${rerenderJobId}`);
        const job = await jobRes.json();

        if (job.script?.escenas) {
          const cleanedEscenas = job.script.escenas.map((escena) => {
            if (escena.broll_source === 'local') return escena;
            return {
              ...escena,
              broll_path: undefined,
              broll_preprocessed_path: undefined,
              broll_source: undefined,
              broll_type: undefined,
            };
          });
          guionPayload = { escenas: cleanedEscenas };
        }
      }

      // Relanzar el pipeline en background
      const res = await fetch(`${API}/jobs/${rerenderJobId}/continue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_voice: geminiVoice,
          voice_instructions: voiceInstructions,
          voice_style: voiceStyle,
          subtitle_style,
          bgm,
          guion: guionPayload,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'Error al relanzar pipeline');
      }

      showToast(
        rebuildVideo
          ? '¡Reconstrucción completa del video iniciada! 🎬'
          : '¡Relanzada la generación de voz conservando visuales! 🎙️',
        'success',
      );
      closeRerenderModal();

      // Abrir detalles e iniciar polling de progreso en la UI
      openJobDetail(rerenderJobId);
    } else {
      // Flujo de re-render rápido (Subtítulos + BGM sobre video limpio existente)
      const res = await fetch(`${API}/jobs/${rerenderJobId}/subtitles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subtitle_style, bgm }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'Error al re-renderizar');
      }

      showToast('¡Video re-renderizado con éxito! 🎬', 'success');
      closeRerenderModal();

      // Abrir automáticamente el detalle del job para que el usuario reproduzca el video finalizado
      openJobDetail(rerenderJobId);

      const gallerySection = document.getElementById('section-gallery');
      if (gallerySection && gallerySection.classList.contains('active')) {
        loadGallery();
      }

      if (currentJobId === rerenderJobId) {
        const videoEl = document.getElementById('preview-video-player');

        if (videoEl) {
          videoEl.src = `${API}/output/${rerenderJobId}/stream?t=${Date.now()}`;
          videoEl.load();
        }

        const downloadBtn = document.getElementById('download-btn');

        if (downloadBtn) {
          downloadBtn.href = `${API}/output/${rerenderJobId}?t=${Date.now()}`;
        }
      }
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btnText.textContent = 'Re-renderizar';
  }
}

// ── Init ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  checkServerHealth();
  checkYoutubeStatus();
  await loadBgmTracks();

  // Inicializar persistencia de configuración
  initSettingsPersistence();

  setInterval(() => {
    checkServerHealth();
    checkYoutubeStatus();
  }, 30000);

  lucide.createIcons();

  const bgmMode = document.getElementById('bgm-mode');
  const bgmTrack = document.getElementById('bgm-track');

  if (bgmMode) {
    bgmMode.addEventListener('change', updateBgmTrackState);
  }

  if (bgmTrack) {
    bgmTrack.addEventListener('change', () => {
      if (bgmTrack.value === 'custom') {
        const term = prompt(
          'Escribe el término de búsqueda para la música en Freesound (en inglés):',
        );

        if (term && term.trim() !== '') {
          const option = document.createElement('option');
          option.value = term.trim();
          option.textContent = term.trim();
          bgmTrack.insertBefore(option, bgmTrack.lastElementChild);
          bgmTrack.value = term.trim();
        } else {
          bgmTrack.value = 'auto';
        }
      }
    });
  }

  updateBgmTrackState();

  document.getElementById('topic-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) createJob();
  });

  document.getElementById('broll-search-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') performBrollSearch();
  });

  const fontSelect = document.getElementById('sub-font-name');
  const sizeSelect = document.getElementById('sub-font-size');
  const posSelect = document.getElementById('sub-position');
  const primaryColor = document.getElementById('sub-primary-color');
  const activeColor = document.getElementById('sub-active-color');
  const outlineSize = document.getElementById('sub-outline-size');
  const uppercase = document.getElementById('sub-uppercase');
  const wordsPerBlock = document.getElementById('sub-words-per-block');

  if (fontSelect) fontSelect.addEventListener('change', updateLiveSubtitlePreview);
  if (sizeSelect) sizeSelect.addEventListener('change', updateLiveSubtitlePreview);
  if (posSelect) posSelect.addEventListener('change', updateLiveSubtitlePreview);
  if (primaryColor) primaryColor.addEventListener('input', updateLiveSubtitlePreview);
  if (activeColor) activeColor.addEventListener('input', updateLiveSubtitlePreview);
  if (outlineSize) outlineSize.addEventListener('input', updateLiveSubtitlePreview);
  if (uppercase) uppercase.addEventListener('change', updateLiveSubtitlePreview);

  if (wordsPerBlock)
    wordsPerBlock.addEventListener('input', () => {
      if (currentScript) {
        buildSubtitlesTimeline(currentScript);
        updateLiveSubtitlePreview();
      }
    });
});
