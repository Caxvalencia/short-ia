/**
 * Sistema de Internacionalización (i18n) para la Extensión Short-IA Web Bridge
 * Soporta Español (es), Inglés (en) y Portugués (pt)
 */

export type ExtensionLanguage = 'es' | 'en' | 'pt';

let currentLang: ExtensionLanguage = 'en';

try {
  const saved = localStorage.getItem('shortia_ext_lang') as ExtensionLanguage;
  if (saved && (saved === 'es' || saved === 'en' || saved === 'pt')) {
    currentLang = saved;
  }
} catch {
  // Ignorar error de acceso a localStorage en contextos restringidos
}

export const EXTENSION_TRANSLATIONS = {
  es: {
    overlay: {
      expand: 'Expandir',
      minimize: 'Minimizar',
      pause: 'Pausar escucha de tareas',
      resume: 'Reanudar escucha de tareas',
      paused: 'Escucha pausada (Inactivo)',
      connectedWaiting: 'Conectado — Esperando tareas...',
      reconnecting: 'Reconectando... (puerto {port})',
      searchingServer: 'Buscando servidor... (puerto {port})',
      geminiTitle: 'Short-IA Gemini Bridge',
      chatgptTitle: 'Short-IA ChatGPT Bridge',
      flowTitle: 'Short-IA Flow Bridge',
      defaultTitle: 'Short-IA Bridge',
    },
    popup: {
      title: 'Short-IA Web Bridge',
      subtitle: 'Puente con herramientas de IA web',
      listeningToggle: 'Escucha de tareas',
      tabListeningToggle: 'Escucha en esta pestaña',
      tabListeningDescActive: 'Esta pestaña procesa tareas automáticamente para Short-IA.',
      tabListeningDescPaused: 'Escucha pausada en esta pestaña. No tomará nuevas tareas.',
      tabNotBridge:
        'Abre o enfoca una pestaña de Flow, Gemini o ChatGPT para controlar su escucha.',
      defaultDesc: 'Recibe y procesa tareas de video y guiones desde la app Short-IA.',
      listeningActive: 'ACTIVA',
      listeningPaused: 'PAUSADA',
      standby: 'EN ESPERA',
      serverStatus: 'Estado del Servidor',
      connected: 'Conectado (Puerto {port})',
      searching: 'Buscando servidor...',
      quickLinks: 'Plataformas Web',
      openFlow: 'Google Flow',
      openGemini: 'Google Gemini',
      openChatGPT: 'ChatGPT',
    },
    flow: {
      insertingPrompt: 'Insertando prompt en editor...',
      generating: 'Generando medio en Google Flow...',
      waitingMedia: 'Esperando que Google Flow termine de generar...',
      downloading: 'Descargando medio generado...',
      completed: 'Medio completado y enviado a Short-IA ✓',
      error: 'Error: {error}',
    },
    gemini: {
      generating: 'Generando respuesta en Gemini...',
      extracting: 'Extrayendo respuesta...',
      completed: 'Respuesta enviada con éxito ✓',
      error: 'Error al generar en Gemini: {error}',
    },
    chatgpt: {
      generating: 'Generando respuesta en ChatGPT...',
      extracting: 'Extrayendo respuesta...',
      completed: 'Respuesta enviada con éxito ✓',
      error: 'Error al generar en ChatGPT: {error}',
    },
    background: {
      openingTab: 'Abriendo pestaña automáticamente para {platform}: {url}',
      taskDetected: 'Tarea detectada en cola: {taskId} (Escena {sceneId})',
    },
  },
  en: {
    overlay: {
      expand: 'Expand',
      minimize: 'Minimize',
      pause: 'Pause task listening',
      resume: 'Resume task listening',
      paused: 'Listening paused (Inactive)',
      connectedWaiting: 'Connected — Waiting for tasks...',
      reconnecting: 'Reconnecting... (port {port})',
      searchingServer: 'Searching for server... (port {port})',
      geminiTitle: 'Short-IA Gemini Bridge',
      chatgptTitle: 'Short-IA ChatGPT Bridge',
      flowTitle: 'Short-IA Flow Bridge',
      defaultTitle: 'Short-IA Bridge',
    },
    popup: {
      title: 'Short-IA Web Bridge',
      subtitle: 'Web AI Tools Bridge',
      listeningToggle: 'Task Listening',
      tabListeningToggle: 'Listening in this tab',
      tabListeningDescActive: 'This tab is actively processing tasks for Short-IA.',
      tabListeningDescPaused: 'Listening paused in this tab. It will not take new tasks.',
      tabNotBridge: 'Open or focus a Flow, Gemini or ChatGPT tab to control its listening.',
      defaultDesc: 'Receives and processes video and script tasks from Short-IA app.',
      listeningActive: 'ACTIVE',
      listeningPaused: 'PAUSED',
      standby: 'STANDBY',
      serverStatus: 'Server Status',
      connected: 'Connected (Port {port})',
      searching: 'Searching server...',
      quickLinks: 'Web Platforms',
      openFlow: 'Google Flow',
      openGemini: 'Google Gemini',
      openChatGPT: 'ChatGPT',
    },
    flow: {
      insertingPrompt: 'Inserting prompt into editor...',
      generating: 'Generating media in Google Flow...',
      waitingMedia: 'Waiting for Google Flow to finish generating...',
      downloading: 'Downloading generated media...',
      completed: 'Media completed and sent to Short-IA ✓',
      error: 'Error: {error}',
    },
    gemini: {
      generating: 'Generating response in Gemini...',
      extracting: 'Extracting response...',
      completed: 'Response sent successfully ✓',
      error: 'Error generating in Gemini: {error}',
    },
    chatgpt: {
      generating: 'Generating response in ChatGPT...',
      extracting: 'Extracting response...',
      completed: 'Response sent successfully ✓',
      error: 'Error generating in ChatGPT: {error}',
    },
    background: {
      openingTab: 'Opening tab automatically for {platform}: {url}',
      taskDetected: 'Task detected in queue: {taskId} (Scene {sceneId})',
    },
  },
  pt: {
    overlay: {
      expand: 'Expandir',
      minimize: 'Minimizar',
      pause: 'Pausar escuta de tarefas',
      resume: 'Retomar escuta de tarefas',
      paused: 'Escuta pausada (Inativo)',
      connectedWaiting: 'Conectado — Aguardando tarefas...',
      reconnecting: 'Reconectando... (porta {port})',
      searchingServer: 'Procurando servidor... (porta {port})',
      geminiTitle: 'Short-IA Gemini Bridge',
      chatgptTitle: 'Short-IA ChatGPT Bridge',
      flowTitle: 'Short-IA Flow Bridge',
      defaultTitle: 'Short-IA Bridge',
    },
    popup: {
      title: 'Short-IA Web Bridge',
      subtitle: 'Ponte com ferramentas de IA web',
      listeningToggle: 'Escuta de tarefas',
      tabListeningToggle: 'Escuta nesta aba',
      tabListeningDescActive: 'Esta aba está processando tarefas ativamente para o Short-IA.',
      tabListeningDescPaused: 'Escuta pausada nesta aba. Não receberá novas tarefas.',
      tabNotBridge: 'Abra ou foque uma aba do Flow, Gemini ou ChatGPT para controlar a escuta.',
      defaultDesc: 'Recebe e processa tarefas de vídeo e roteiros a partir do app Short-IA.',
      listeningActive: 'ATIVA',
      listeningPaused: 'PAUSADA',
      standby: 'EM ESPERA',
      serverStatus: 'Status do Servidor',
      connected: 'Conectado (Porta {port})',
      searching: 'Procurando servidor...',
      quickLinks: 'Plataformas Web',
      openFlow: 'Google Flow',
      openGemini: 'Google Gemini',
      openChatGPT: 'ChatGPT',
    },
    flow: {
      insertingPrompt: 'Inserindo prompt no editor...',
      generating: 'Gerando mídia no Google Flow...',
      waitingMedia: 'Aguardando o Google Flow terminar a geração...',
      downloading: 'Baixando mídia gerada...',
      completed: 'Mídia concluída e enviada ao Short-IA ✓',
      error: 'Erro: {error}',
    },
    gemini: {
      generating: 'Gerando resposta no Gemini...',
      extracting: 'Extraindo resposta...',
      completed: 'Resposta enviada com sucesso ✓',
      error: 'Erro ao gerar no Gemini: {error}',
    },
    chatgpt: {
      generating: 'Gerando resposta no ChatGPT...',
      extracting: 'Extraindo resposta...',
      completed: 'Resposta enviada com sucesso ✓',
      error: 'Erro ao gerar no ChatGPT: {error}',
    },
    background: {
      openingTab: 'Abrindo aba automaticamente para {platform}: {url}',
      taskDetected: 'Tarefa detectada na fila: {taskId} (Cena {sceneId})',
    },
  },
};

/**
 * Actualiza el idioma activo de la extensión dinámicamente según la respuesta del backend
 */
export function setExtensionLanguage(lang?: string): void {
  if (!lang) return;

  const normalized = lang.toLowerCase().trim() as ExtensionLanguage;

  if (normalized === 'en' || normalized === 'pt' || normalized === 'es') {
    currentLang = normalized;

    try {
      localStorage.setItem('shortia_ext_lang', normalized);
    } catch {}
  }
}

/**
 * Retorna el idioma activo actual
 */
export function getExtensionLanguage(): ExtensionLanguage {
  return currentLang;
}

/**
 * Función de traducción para la extensión
 */
export function tExt(key: string, params?: Record<string, string | number>): string {
  const parts = key.split('.');
  let current: any = EXTENSION_TRANSLATIONS[currentLang] || EXTENSION_TRANSLATIONS.es;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      // Fallback a español
      let fallback: any = EXTENSION_TRANSLATIONS.es;
      for (const p of parts) {
        if (fallback && typeof fallback === 'object' && p in fallback) {
          fallback = fallback[p];
        } else {
          return key;
        }
      }
      current = fallback;
      break;
    }
  }

  if (typeof current !== 'string') {
    return key;
  }

  if (!params) return current;

  return current.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}
