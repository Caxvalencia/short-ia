// Short-IA — Frontend App v3.0 (Editor de Guión + Ken Burns)
'use strict';

const API = '/api';
let currentJobId = null;
let pollingInterval = null;
let currentJobOptions = {}; // Guarda gemini_voice/voice_instructions para usarlos en continue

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

// ── Crear Job ─────────────────────────────────────────────────────

async function createJob() {
  const topic = document.getElementById('topic-input').value.trim();
  if (!topic) {
    showToast('Por favor escribe el tema del video', 'error');
    return;
  }

  const btn = document.getElementById('generate-btn');
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Generando guión...';

  const geminiVoice = document.getElementById('gemini-voice').value || undefined;
  const voiceInstructions = document.getElementById('voice-instructions').value.trim() || undefined;
  const voiceStyle = document.getElementById('voice-style').value || undefined;

  // Si está desmarcado el checkbox de editar guión, auto_mode es true
  const editScriptCheckbox = document.getElementById('edit-script-checkbox');
  const autoMode = editScriptCheckbox ? !editScriptCheckbox.checked : false;

  // Guardamos para usarlos cuando el usuario confirme el guión
  currentJobOptions = {
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
  };

  const body = {
    topic,
    tone: document.getElementById('tone-input').value,
    language: document.getElementById('language-input').value,
    llm_provider: document.getElementById('llm-provider').value || undefined,
    tts_provider: document.getElementById('tts-provider').value || undefined,
    gemini_voice: geminiVoice,
    voice_instructions: voiceInstructions,
    voice_style: voiceStyle,
    auto_mode: autoMode,
  };

  try {
    const res = await fetch(`${API}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Error al crear el job');
    }

    const data = await res.json();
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

function startPolling(jobId) {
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

async function pollJobStatus(jobId) {
  try {
    const res = await fetch(`${API}/jobs/${jobId}`);
    if (!res.ok) return;
    const job = await res.json();

    updateStepsUI(job.status);
    updateStatusText(job.status, job.error);

    if (job.script && job.script.escenas) {
      renderScript(job.script, job.status);
    }

    if (job.status === 'done' || job.status === 'failed') {
      clearInterval(pollingInterval);
      const btn = document.getElementById('generate-btn');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = 'Generar Otro Video';

      if (job.status === 'done') {
        const downloadArea = document.getElementById('download-area');
        const downloadBtn = document.getElementById('download-btn');
        downloadBtn.href = `${API}/output/${jobId}`;
        downloadBtn.setAttribute('download', `short-ia-${jobId.slice(0, 8)}.mp4`);
        downloadArea.classList.remove('hidden');
        document.getElementById('editor-confirm-area').classList.add('hidden');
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

  const isEditable = status === 'step1_done' || status === 'failed';

  escenas.forEach((escena, idx) => {
    const card = document.createElement('div');
    card.className = `scene-card${isEditable ? ' scene-card--editable' : ''}`;
    card.style.animationDelay = `${idx * 0.06}s`;
    card.dataset.sceneId = escena.id;

    if (isEditable) {
      card.innerHTML = `
        <div class="scene-card-header">
          <span class="scene-id">Escena ${escena.id}</span>
          <span class="scene-duration">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            ${escena.duracion_escena_segundos}s
          </span>
          <span class="scene-edit-badge">✏️ Editable</span>
        </div>
        <div class="scene-field-label">🎙 Texto de voz (narración)</div>
        <div class="scene-editable" data-field="texto_voz" contenteditable="true" spellcheck="true">${escena.texto_voz}</div>
        <div class="scene-field-label">📱 Texto en pantalla</div>
        <div class="scene-editable" data-field="texto_pantalla" contenteditable="true">${escena.texto_pantalla}</div>
        <div class="scene-field-label">🎬 Descripción visual (B-Roll)</div>
        <div class="scene-editable scene-broll-edit" data-field="descripcion_visual_broll" contenteditable="true">${escena.descripcion_visual_broll}</div>
      `;
    } else {
      card.innerHTML = `
        <div class="scene-card-header">
          <span class="scene-id">Escena ${escena.id}</span>
          <span class="scene-duration">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            ${escena.duracion_escena_segundos}s
          </span>
        </div>
        <div class="scene-voz">${escena.texto_voz}</div>
        <div class="scene-subtitle">▶ ${escena.texto_pantalla}</div>
        <div class="scene-broll">🎬 ${escena.descripcion_visual_broll}</div>
      `;
    }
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <strong>El pipeline falló.</strong> Puedes corregir el guión abajo y reintentar desde el paso del fallo.
      `;
      hintEl.textContent =
        'Los pasos ya completados con éxito se saltarán automáticamente para ahorrar recursos.';
      btnEl.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
        Reintentar Generación de Video
      `;
    } else {
      msgEl.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        <strong>¡Guión listo!</strong> Revisa y edita las escenas antes de generar el video.
      `;
      hintEl.textContent = 'Haz clic en cualquier texto de las escenas para editarlo directamente.';
      btnEl.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        Confirmar Guión y Generar Video
      `;
    }
    editorConfirmArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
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
    return {
      id: sceneId,
      texto_voz: getText('texto_voz'),
      texto_pantalla: getText('texto_pantalla'),
      descripcion_visual_broll: getText('descripcion_visual_broll'),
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

    showToast('¡Guión confirmado! Generando audio y video...', 'success', 5000);
    document.getElementById('editor-confirm-area').classList.add('hidden');
    scriptRendered = false; // Permitir re-render cuando llegue el script actualizado
    startPolling(currentJobId);
  } catch (err) {
    showToast(err.message, 'error');
    confirmBtn.disabled = false;
    confirmBtn.textContent = '✓ Confirmar Guión y Generar Video';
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
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 3L19 12L5 21V3Z" fill="currentColor"/></svg>
            SHORT
          </div>
        </div>
        <div class="video-card-info">
          <div class="video-title">${video.topic}</div>
          <div class="video-date">${formatDate(video.created_at)}</div>
          <div class="video-card-actions">
            <a href="${video.download_url}" class="btn-download-sm" download>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Descargar
            </a>

            <button class="btn-info-sm" onclick="showVideoDetails('${video.id}')" title="Copys de Redes Sociales">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
            </button>
            <button class="btn-info-sm" onclick="showVideoResources('${video.id}')" title="Recursos Usados" style="background: rgba(6,182,212,0.08); border-color: rgba(6,182,212,0.25); color: var(--accent-2);">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            </button>

            <button class="btn-delete-sm" onclick="deleteJob('${video.id}', this)" title="Eliminar video">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
            <span class="video-id-badge">${video.id.slice(0, 8)}</span>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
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
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        </a>`
            : ''
        }
      `;
      container.appendChild(row);
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>Error: ${err.message}</p></div>`;
  }
}

async function openJobDetail(jobId) {
  scriptRendered = false;
  currentJobId = jobId;
  currentJobOptions = {};
  showSection('create');

  document.getElementById('download-area').classList.add('hidden');
  document.getElementById('editor-confirm-area').classList.add('hidden');
  showProgressPanel(jobId);

  const res = await fetch(`${API}/jobs/${jobId}`);
  const job = await res.json();

  updateStepsUI(job.status);
  updateStatusText(job.status, job.error);
  if (job.script?.escenas) renderScript(job.script, job.status);

  if (job.status === 'done') {
    const downloadArea = document.getElementById('download-area');
    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.href = `${API}/output/${jobId}`;
    downloadBtn.setAttribute('download', `short-ia-${jobId.slice(0, 8)}.mp4`);
    downloadArea.classList.remove('hidden');
  }

  // Si está esperando confirmación, iniciar polling para detectar cambios
  if (job.status === 'step1_done') {
    startPolling(jobId);
  }
}

async function applySubtitleStyles() {
  if (!currentJobId) {
    return;
  }

  const btn = document.getElementById('apply-sub-styles-btn');
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.querySelector('.btn-text').textContent = 'Re-generando video...';

  const fontName = document.getElementById('sub-font-name').value;
  const fontSize = parseInt(document.getElementById('sub-font-size').value, 10);
  const position = document.getElementById('sub-position').value;

  try {
    const res = await fetch(`${API}/jobs/${currentJobId}/subtitles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        font_name: fontName,
        font_size: fontSize,
        position: position,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Error al aplicar estilos');
    }

    showToast('¡Estilo aplicado! Video re-generado con éxito.', 'success');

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
             <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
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
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copiar
        </button>
      </div>
      <div class="meta-item-value" id="${platform}-title-val">${data.titulo}</div>
    </div>
    <div class="meta-item">
      <div class="meta-item-header">
        <span class="meta-item-label">Descripción / Copy</span>
        <button class="btn-copy" onclick="copyTextToClipboard('${platform}-desc-val', this)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copiar
        </button>
      </div>
      <div class="meta-item-value" id="${platform}-desc-val">${data.descripcion}</div>
    </div>
    ${tagsHtml}
  `;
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
      
      // Intentar obtener el tono y BGM
      const tono = (job.script.meta?.tono ?? 'educativo').toLowerCase();
      let bgmFilename = 'inspiring.mp3';
      if (tono.includes('dram') || tono.includes('serio') || tono.includes('tension')) {
        bgmFilename = 'dramatic.mp3';
      } else if (tono.includes('happy') || tono.includes('energ') || tono.includes('divert') || tono.includes('alegre')) {
        bgmFilename = 'happy.mp3';
      } else if (tono.includes('educ') || tono.includes('info') || tono.includes('inspir') || tono.includes('standard')) {
        bgmFilename = 'inspiring.mp3';
      }
      
      html += `
        <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 12px 16px; margin-bottom: 16px;">
          <h4 style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 8px; margin-top: 0;">Música de Fondo General (BGM)</h4>
          <div style="font-family: monospace; font-size: 0.85rem; color: var(--accent-2);">resources/bgm/${bgmFilename} <span style="color: var(--text-muted); font-size:0.75rem;">(basado en tono: ${job.script.meta?.tono})</span></div>
        </div>
      `;
      
      job.script.escenas.forEach((escena) => {
        html += `
          <div class="scene-resource-card" style="border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 16px; margin-bottom: 12px; background: rgba(255,255,255,0.01);">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 8px; margin-bottom: 12px;">
              <span class="scene-id">Escena ${escena.id}</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">${escena.duracion_escena_segundos} segs planificados</span>
            </div>
            
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <div>
                <strong style="font-size: 0.78rem; color: var(--text-secondary); text-transform: uppercase; display: block; margin-bottom: 4px;">Textos:</strong>
                <div style="font-size: 0.88rem; margin-bottom: 4px; color: var(--text-primary);"><strong>Voz:</strong> "${escena.texto_voz}"</div>
                <div style="font-size: 0.88rem; color: var(--accent-3);"><strong>Pantalla (Subtítulo):</strong> "${escena.texto_pantalla}"</div>
              </div>
              
              <div>
                <strong style="font-size: 0.78rem; color: var(--text-secondary); text-transform: uppercase; display: block; margin-bottom: 4px;">Audio Generado (TTS):</strong>
                <div style="font-family: monospace; font-size: 0.82rem; color: #a855f7; word-break: break-all;">
                  ${escena.audio_path || 'No disponible'} 
                  <span style="color: var(--text-muted); font-size: 0.75rem;">(${escena.duracion_audio_real_ms ? (escena.duracion_audio_real_ms/1000).toFixed(2) + 's real' : 'N/A'})</span>
                </div>
              </div>
              
              <div>
                <strong style="font-size: 0.78rem; color: var(--text-secondary); text-transform: uppercase; display: block; margin-bottom: 4px;">Video B-Roll de stock:</strong>
                <div style="font-family: monospace; font-size: 0.82rem; color: #06b6d4; word-break: break-all; margin-bottom: 4px;">
                  <strong>Original:</strong> ${escena.broll_path || 'No disponible'}
                </div>
                <div style="font-family: monospace; font-size: 0.82rem; color: #3b82f6; word-break: break-all;">
                  <strong>Procesado:</strong> ${escena.broll_preprocessed_path || 'No disponible'}
                </div>
              </div>
            </div>
          </div>
        `;
      });
      contentArea.innerHTML = html;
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
}

// ── Init ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  checkServerHealth();
  setInterval(checkServerHealth, 30000);

  document.getElementById('topic-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) createJob();
  });
});
