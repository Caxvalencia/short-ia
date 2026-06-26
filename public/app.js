// Short-IA — Frontend App
'use strict';

const API = '/api';
let currentJobId = null;
let pollingInterval = null;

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
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  document.getElementById(`nav-${name}`).classList.add('active');
  if (name === 'jobs') loadJobs();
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

  const body = {
    topic,
    tone: document.getElementById('tone-input').value,
    language: document.getElementById('language-input').value,
    llm_provider: document.getElementById('llm-provider').value || undefined,
    tts_provider: document.getElementById('tts-provider').value || undefined,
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
  document.getElementById('current-job-id').textContent = `JOB · ${jobId.slice(0, 8).toUpperCase()}`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function startPolling(jobId) {
  if (pollingInterval) clearInterval(pollingInterval);
  pollingInterval = setInterval(() => pollJobStatus(jobId), 2000);
  pollJobStatus(jobId); // primera llamada inmediata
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
  step1_done: '✓ Guión listo — esperando siguiente paso',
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

    // Mostrar guión si está disponible
    if (job.script && job.script.escenas) {
      renderScript(job.script);
    }

    // Detener polling si terminó
    if (job.status === 'done' || job.status === 'failed') {
      clearInterval(pollingInterval);
      const btn = document.getElementById('generate-btn');
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = 'Generar Otro Video';

      if (job.status === 'done') {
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

  // Conectores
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
  else if (status !== 'pending') el.classList.add('running');

  if (error && status === 'failed') {
    el.textContent = `❌ ${error.slice(0, 100)}`;
  }
}

// ── Render del guión ──────────────────────────────────────────────

let scriptRendered = false;

function renderScript(script) {
  if (scriptRendered) return;
  scriptRendered = true;

  const resultEl = document.getElementById('script-result');
  const metaEl = document.getElementById('script-meta-info');
  const container = document.getElementById('scenes-container');

  const { meta, escenas } = script;
  metaEl.textContent = `${escenas.length} escenas · ~${meta.duracion_estimada_segundos}s · ${meta.tono}`;
  container.innerHTML = '';

  escenas.forEach((escena, idx) => {
    const card = document.createElement('div');
    card.className = 'scene-card';
    card.style.animationDelay = `${idx * 0.06}s`;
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
    container.appendChild(card);
  });

  resultEl.classList.remove('hidden');
}

// ── Jobs list ─────────────────────────────────────────────────────

async function loadJobs() {
  const container = document.getElementById('jobs-list');
  container.innerHTML = '<div class="empty-state"><div class="empty-icon">⏳</div><p>Cargando...</p></div>';

  try {
    const res = await fetch(`${API}/jobs`);
    const data = await res.json();

    if (!data.jobs || data.jobs.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No hay jobs aún. ¡Crea tu primer video!</p></div>';
      return;
    }

    container.innerHTML = '';
    data.jobs.forEach(job => {
      const isRunning = !['done', 'failed', 'pending'].includes(job.status);
      const statusClass = job.status === 'done' ? 'done'
        : job.status === 'failed' ? 'failed'
        : isRunning ? 'running' : 'pending';

      const row = document.createElement('div');
      row.className = 'job-row';
      row.onclick = () => openJobDetail(job.id);
      row.innerHTML = `
        <div class="job-status-badge ${statusClass}">${job.status.replace(/_/g, ' ')}</div>
        <div class="job-info">
          <div class="job-topic">${job.topic}</div>
          <div class="job-date">${formatDate(job.created_at)}</div>
        </div>
        <div class="job-id-text">${job.id.slice(0, 8)}</div>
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
  showSection('create');

  showProgressPanel(jobId);

  const res = await fetch(`${API}/jobs/${jobId}`);
  const job = await res.json();

  updateStepsUI(job.status);
  updateStatusText(job.status, job.error);
  if (job.script?.escenas) renderScript(job.script);
}

// ── Init ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  checkServerHealth();
  setInterval(checkServerHealth, 30000);

  // Enter en el textarea para enfocar el botón (no submit directo)
  document.getElementById('topic-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) createJob();
  });
});
