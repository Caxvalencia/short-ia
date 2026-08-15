import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  ExternalLink,
  HelpCircle,
  Key,
  Lightbulb,
  LucideAngularModule,
  RefreshCw,
  X,
} from 'lucide-angular';

export interface HelpStep {
  number: number;
  title: string;
  desc: string;
  code?: string;
  link?: { url: string; label: string };
}

export interface HelpGuide {
  key: string;
  title: string;
  subtitle: string;
  iconName?: string;
  colorGradient: string;
  accentColor: string;
  externalUrl?: string;
  externalUrlLabel?: string;
  steps: HelpStep[];
  note?: string;
  actionText?: string;
}

const HELP_GUIDES: Record<string, HelpGuide> = {
  gemini: {
    key: 'gemini',
    title: 'Obtener Gemini API Key',
    subtitle: 'Google AI Studio — Acceso gratuito a modelos Gemini 2.5 Flash, Imagen 3 y TTS',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#60a5fa',
    externalUrl: 'https://aistudio.google.com/app/apikey',
    externalUrlLabel: 'Abrir Google AI Studio',
    steps: [
      {
        number: 1,
        title: 'Navega a Google AI Studio',
        desc: 'Abre el portal oficial de API Keys de Google AI Studio en tu navegador:',
        link: {
          url: 'https://aistudio.google.com/app/apikey',
          label: 'aistudio.google.com/app/apikey',
        },
      },
      {
        number: 2,
        title: 'Inicia sesión con tu cuenta de Google',
        desc: 'Usa cualquier cuenta estándar de Google o Google Workspace para acceder al panel.',
      },
      {
        number: 3,
        title: 'Crea una nueva API Key',
        desc: 'Haz clic en el botón azul "Create API key". Puedes asociarla a un proyecto existente de GCP o crear uno nuevo con un solo clic.',
      },
      {
        number: 4,
        title: 'Copia el token generado',
        desc: 'Copia la cadena generada. Comienza típicamente con el prefijo:',
        code: 'AIzaSy...',
      },
      {
        number: 5,
        title: 'Pégala en Short-IA',
        desc: 'Pega la clave en el campo "Gemini API Key" de esta pantalla y haz clic en "Guardar Ajustes".',
      },
    ],
    note: 'Gemini ofrece una capa gratuita (Free Tier) extremadamente generosa sin costo alguno para redactar guiones, generar audio TTS y procesar imágenes.',
  },

  openai: {
    key: 'openai',
    title: 'Obtener OpenAI API Key',
    subtitle: 'OpenAI Platform — Para modelos GPT-4o y subtítulos con Whisper',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://platform.openai.com/api-keys',
    externalUrlLabel: 'Abrir OpenAI Platform',
    steps: [
      {
        number: 1,
        title: 'Accede a OpenAI Platform',
        desc: 'Entra a la sección de credenciales de la plataforma de desarrolladores de OpenAI:',
        link: {
          url: 'https://platform.openai.com/api-keys',
          label: 'platform.openai.com/api-keys',
        },
      },
      {
        number: 2,
        title: 'Inicia sesión o regístrate',
        desc: 'Inicia sesión en tu cuenta de OpenAI o crea una nueva si no dispones de una.',
      },
      {
        number: 3,
        title: 'Crea una Secret Key de proyecto',
        desc: 'Haz clic en el botón "+ Create new secret key". Asigna un nombre descriptivo como "Short-IA".',
      },
      {
        number: 4,
        title: 'Copia el token secreto',
        desc: 'Copia la clave inmediatamente (solo se mostrará una vez). Tiene el formato:',
        code: 'sk-proj-...',
      },
      {
        number: 5,
        title: 'Guarda en la configuración',
        desc: 'Inserta la clave en el campo "OpenAI API Key" y haz clic en "Guardar Ajustes".',
      },
    ],
    note: 'Si dejas la clave de OpenAI vacía, Short-IA activará automáticamente el algoritmo local de subtítulos 100% gratuito.',
  },

  openrouter: {
    key: 'openrouter',
    title: 'Obtener OpenRouter API Key',
    subtitle: 'OpenRouter — Acceso unificado a múltiples modelos de IA (DeepSeek, Claude, Llama 3)',
    colorGradient: 'linear-gradient(135deg, #6366f1, #a855f7)',
    accentColor: '#6366f1',
    externalUrl: 'https://openrouter.ai/settings/keys',
    externalUrlLabel: 'Abrir OpenRouter Keys',
    steps: [
      {
        number: 1,
        title: 'Entra a OpenRouter',
        desc: 'Abre la sección de claves API en la configuración de OpenRouter:',
        link: { url: 'https://openrouter.ai/settings/keys', label: 'openrouter.ai/settings/keys' },
      },
      {
        number: 2,
        title: 'Genera un nuevo token',
        desc: 'Haz clic en el botón "Create Key". Puedes establecer un límite opcional de crédito de seguridad.',
      },
      {
        number: 3,
        title: 'Copia tu API Key',
        desc: 'Copia el token resultante que comienza con:',
        code: 'sk-or-v1-...',
      },
      {
        number: 4,
        title: 'Configura en Short-IA',
        desc: 'Pégala en el campo "OpenRouter API Key" y presiona "Guardar Ajustes".',
      },
    ],
    note: 'OpenRouter permite utilizar modelos ultrarrápidos y económicos como Gemini 2.5 Flash Lite para la generación de metadatos y copys de redes sociales.',
  },

  elevenlabs: {
    key: 'elevenlabs',
    title: 'Obtener ElevenLabs API Key',
    subtitle: 'ElevenLabs — Voces sintéticas hiperrealistas y clonación de voz',
    colorGradient: 'linear-gradient(135deg, #f59e0b, #ec4899)',
    accentColor: '#f59e0b',
    externalUrl: 'https://elevenlabs.io/app/settings/api-keys',
    externalUrlLabel: 'Abrir ElevenLabs API Keys',
    steps: [
      {
        number: 1,
        title: 'Abre ElevenLabs',
        desc: 'Inicia sesión en la plataforma de ElevenLabs y dirígete a los ajustes de API:',
        link: {
          url: 'https://elevenlabs.io/app/settings/api-keys',
          label: 'elevenlabs.io/app/settings/api-keys',
        },
      },
      {
        number: 2,
        title: 'Copia o crea tu API Key',
        desc: 'Haz clic en el ícono de ojo para revelar tu API Key o genera una nueva clave de acceso.',
      },
      {
        number: 3,
        title: 'Pégala en Short-IA',
        desc: 'Inserta la clave en el campo "ElevenLabs API Key" de los ajustes.',
      },
    ],
    note: 'Recuerda que ElevenLabs cuenta con una cuota gratuita mensual de 10,000 caracteres para locuciones.',
  },

  pexels: {
    key: 'pexels',
    title: 'Obtener Pexels API Key',
    subtitle: 'Pexels — Videos y fotos de stock en vertical HD de alta calidad gratis',
    colorGradient: 'linear-gradient(135deg, #059669, #10b981)',
    accentColor: '#059669',
    externalUrl: 'https://www.pexels.com/api/',
    externalUrlLabel: 'Abrir Pexels API',
    steps: [
      {
        number: 1,
        title: 'Accede al portal de Pexels API',
        desc: 'Abre la página oficial de desarrolladores de Pexels:',
        link: { url: 'https://www.pexels.com/api/', label: 'pexels.com/api' },
      },
      {
        number: 2,
        title: 'Inicia sesión o crea una cuenta gratis',
        desc: 'Crea una cuenta en Pexels (es 100% gratuita y no requiere tarjeta).',
      },
      {
        number: 3,
        title: 'Solicita tu API Key',
        desc: 'Haz clic en "Your API Key" o "Get Started". Llena una breve descripción del proyecto (ej. "Generación automática de videos cortos"). La aprobación es instantánea.',
      },
      {
        number: 4,
        title: 'Copia la clave de 56 caracteres',
        desc: 'Copia el token asignado a tu aplicación y pégalo en el campo "Pexels API Key".',
      },
    ],
    note: 'Pexels ofrece 20,000 solicitudes por mes de forma gratuita, suficiente para crear cientos de videos.',
  },

  pixabay: {
    key: 'pixabay',
    title: 'Obtener Pixabay API Key',
    subtitle: 'Pixabay — Stock multimedia libre de derechos (Videos e Imágenes HD)',
    colorGradient: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    accentColor: '#0284c7',
    externalUrl: 'https://pixabay.com/api/docs/',
    externalUrlLabel: 'Abrir Pixabay API Docs',
    steps: [
      {
        number: 1,
        title: 'Inicia sesión en Pixabay',
        desc: 'Abre la página oficial de documentación de la API de Pixabay e inicia sesión con tu cuenta:',
        link: { url: 'https://pixabay.com/api/docs/', label: 'pixabay.com/api/docs' },
      },
      {
        number: 2,
        title: 'Ubica el recuadro VERDE en la tabla de parámetros',
        desc: 'Pixabay genera tu clave dinámicamente. Al estar logueado, navega hasta la sección "Parameters" y verás tu clave resaltada en un recuadro verde brillante junto al texto "Your API key:".',
        code: 'Your API key: 56841156-bb162658c31297a1acdb16932',
      },
      {
        number: 3,
        title: 'Copia el código hash y pégalo en la app',
        desc: 'Copia todo el texto del bloque verde (formato `números-letras`, ej. `56841156-bb16...`) y pégalo en el campo "Pixabay API Key".',
      },
    ],
    note: '💡 Nota: Pixabay no requiere crear una app ni aprobar un proyecto. Tu clave API personal siempre estará visible en el recuadro verde de la documentación mientras mantengas la sesión abierta.',
  },

  unsplash: {
    key: 'unsplash',
    title: 'Obtener Unsplash API Key',
    subtitle: 'Unsplash Developers — Fotografías de estudio verticales en ultra-HD',
    colorGradient: 'linear-gradient(135deg, #000000, #4b5563)',
    accentColor: '#9ca3af',
    externalUrl: 'https://unsplash.com/developers',
    externalUrlLabel: 'Abrir Unsplash Developers',
    steps: [
      {
        number: 1,
        title: 'Abre Unsplash Developers',
        desc: 'Navega a la consola de desarrolladores de Unsplash:',
        link: { url: 'https://unsplash.com/developers', label: 'unsplash.com/developers' },
      },
      {
        number: 2,
        title: 'Crea una nueva aplicación',
        desc: 'Inicia sesión y haz clic en "New Application". Acepta los términos de licencia comercial.',
      },
      {
        number: 3,
        title: 'Copia el Access Key',
        desc: 'En la sección "Keys", copia la clave etiquetada como "Access Key".',
      },
      {
        number: 4,
        title: 'Configura en Short-IA',
        desc: 'Pégala en el campo "Unsplash API Key" y haz clic en "Guardar Ajustes".',
      },
    ],
    note: 'Unsplash ofrece 50 solicitudes por hora en modo Demo y hasta 5,000 por hora al solicitar pase a producción sin costo.',
  },

  freesound: {
    key: 'freesound',
    title: 'Obtener Freesound API Key',
    subtitle: 'Freesound.org — Descarga dinámica de música de fondo (BGM) según el tono',
    colorGradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
    accentColor: '#d97706',
    externalUrl: 'https://freesound.org/apiv2/apply',
    externalUrlLabel: 'Abrir Freesound API Form',
    steps: [
      {
        number: 1,
        title: 'Regístrate en Freesound',
        desc: 'Crea una cuenta gratuita en Freesound.org e inicia sesión.',
      },
      {
        number: 2,
        title: 'Abre el formulario de API',
        desc: 'Navega al formulario de solicitud de credenciales:',
        link: { url: 'https://freesound.org/apiv2/apply', label: 'freesound.org/apiv2/apply' },
      },
      {
        number: 3,
        title: 'Llena la solicitud',
        desc: 'Introduce el nombre de la aplicación (ej. "Short-IA BGM") y acepta los términos.',
      },
      {
        number: 4,
        title: 'Copia el Client Secret / API Key',
        desc: 'Copia la clave asignada y pégala en el campo "Freesound API Key".',
      },
    ],
    note: 'Al activar Freesound, Short-IA buscará automáticamente pistas de fondo instrumentales adecuadas al tono del video.',
  },

  youtube: {
    key: 'youtube',
    title: 'Configurar YouTube OAuth 2.0',
    subtitle: 'Google Cloud Console — Publicación directa de videos a YouTube Shorts',
    colorGradient: 'linear-gradient(135deg, #e11d48, #fb7185)',
    accentColor: '#fb7185',
    externalUrl: 'https://console.cloud.google.com/apis/credentials',
    externalUrlLabel: 'Abrir Google Cloud Credentials',
    steps: [
      {
        number: 1,
        title: 'Crea un proyecto en Google Cloud',
        desc: 'Abre Google Cloud Console y crea un proyecto nuevo (ej. "Short-IA Publisher").',
        link: {
          url: 'https://console.cloud.google.com/apis/credentials',
          label: 'console.cloud.google.com',
        },
      },
      {
        number: 2,
        title: 'Habilita la YouTube Data API v3',
        desc: 'Ve a "Biblioteca de APIs", busca "YouTube Data API v3" y haz clic en "Habilitar".',
      },
      {
        number: 3,
        title: 'Configura la pantalla de consentimiento OAuth',
        desc: 'Ve a "Pantalla de consentimiento OAuth", selecciona tipo "Externo", añade tu email y agrega el scope `https://www.googleapis.com/auth/youtube.upload`.',
      },
      {
        number: 4,
        title: 'Crea las credenciales de ID de cliente OAuth',
        desc: 'En "Credenciales" -> "Crear credenciales" -> "ID de cliente de OAuth". Tipo: Aplicación Web.',
      },
      {
        number: 5,
        title: 'Agrega la URI de Redirección Autorizada',
        desc: 'En "URIs de redireccionamiento autorizados", agrega exactamente:',
        code: 'http://localhost:3030/api/publish/youtube/callback',
      },
      {
        number: 6,
        title: 'Copia Client ID y Client Secret',
        desc: 'Copia el Client ID y Client Secret a la pantalla de configuración de Short-IA, guarda los ajustes y haz clic en "Conectar Canal con OAuth".',
      },
    ],
    note: 'El callback de OAuth requiere que el backend de Short-IA esté corriendo en localhost:3030.',
  },

  flow: {
    key: 'flow',
    title: '🔌 Instalar Google Flow Bridge',
    subtitle: 'Extensión Manifest V3 — Generación gratuita de imágenes con Google Labs Flow',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #a855f7)',
    accentColor: '#06b6d4',
    externalUrl: 'https://labs.google/fx/tools/flow',
    externalUrlLabel: 'Abrir Google Flow',
    steps: [
      {
        number: 1,
        title: 'Abre la página de extensiones de Chrome',
        desc: 'En la barra de direcciones de Chrome escribe y presiona Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 2,
        title: 'Activa el Modo Desarrollador',
        desc: 'En la esquina superior derecha de la página de extensiones, activa el conmutador "Modo de desarrollador".',
      },
      {
        number: 3,
        title: 'Haz clic en "Cargar extensión sin empaquetar"',
        desc: 'Selecciona la carpeta local del proyecto:',
        code: 'short-ia/tools/chrome-extension/',
      },
      {
        number: 4,
        title: 'Verifica la instalación',
        desc: 'Comprueba que aparezca "Short-IA Flow Bridge" en tu lista de extensiones de Chrome.',
      },
      {
        number: 5,
        title: 'Navega a Google Labs Flow',
        desc: 'Abre Google Flow en una pestaña. Verás el widget flotante morado "Short-IA Bridge" en la esquina inferior derecha.',
        link: { url: 'https://labs.google/fx/tools/flow', label: 'labs.google/fx/tools/flow' },
      },
    ],
    note: 'Mantén abierta la pestaña de Google Flow mientras ejecutes pipelines en modo Híbrido o Google Flow Bridge.',
    actionText: 'Verificar conexión',
  },

  llm: {
    key: 'llm',
    title: 'Guía de Proveedores LLM (Redacción de Guión)',
    subtitle: 'Modelos de lenguaje disponibles para estructurar el guión y los copys sociales',
    colorGradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
    accentColor: '#8b5cf6',
    steps: [
      {
        number: 1,
        title: 'Google Gemini (Recomendado)',
        desc: 'Usa Gemini 2.5 Flash. Excelente calidad en español, ultra-rápido y con soporte de Google Search Grounding (búsqueda web en vivo para hechos verídicos).',
      },
      {
        number: 2,
        title: 'OpenAI (ChatGPT)',
        desc: 'Usa GPT-4o / GPT-4o-mini. Ideal para guiones con hooks virales muy estructurados y concisos.',
      },
      {
        number: 3,
        title: 'OpenRouter',
        desc: 'Permite enrutar hacia modelos como DeepSeek-R1, Claude 3.5 Sonnet o Llama 3 con tarifación flexible.',
      },
    ],
    note: 'Puedes cambiar el proveedor activo en cualquier momento desde esta pantalla o al crear un job individual.',
  },

  tts: {
    key: 'tts',
    title: 'Guía de Proveedores TTS (Locución de Voz)',
    subtitle: 'Motores de síntesis de voz en español con entonación emocional',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    steps: [
      {
        number: 1,
        title: 'Google Gemini Live TTS (Recomendado)',
        desc: 'Sintetizador en tiempo real con 5 voces nativas (Puck, Charon, Kore, Fenrir, Aoede), control de acento e instrucciones de tono emocional en lenguaje natural.',
      },
      {
        number: 2,
        title: 'ElevenLabs',
        desc: 'Voces sintéticas hiperrealistas de grado profesional. Soporta clonación de voz y selección por ID.',
      },
      {
        number: 3,
        title: 'OpenAI Speech',
        desc: 'Voces limpias y neutras como Alloy, Echo, Fable, Onyx, Nova y Shimmer.',
      },
    ],
    note: 'Puedes previsualizar el tono de cualquier voz desde el botón de Preview en el formulario de creación.',
  },

  image: {
    key: 'image',
    title: 'Guía de Proveedores B-Roll y Multimedia',
    subtitle: 'Opciones de adquisición visual por escena (IA + Stock Libre)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #10b981)',
    accentColor: '#06b6d4',
    steps: [
      {
        number: 1,
        title: 'Modo Híbrido (Recomendado)',
        desc: 'Clasifica cada escena con IA. Usa imágenes generadas para conceptos abstractos/fantasía y stock de video vertical para conceptos reales.',
      },
      {
        number: 2,
        title: 'Google Flow Bridge (Gratis)',
        desc: 'Genera imágenes IA usando los modelos de Google en la web vía la extensión de Chrome de forma 100% gratuita.',
      },
      {
        number: 3,
        title: 'Stock (Pexels / Pixabay / Coverr / NASA / Unsplash)',
        desc: 'Busca clips de video y fotografías de alta calidad en bibliotecas de stock libres de copyright.',
      },
    ],
    note: 'Si un proveedor de stock falla, el pipeline conmuta automáticamente al siguiente proveedor de la cadena de resiliencia.',
  },

  hybrid: {
    key: 'hybrid',
    title: 'Modo Híbrido Inteligente (IA + Stock Multimodal)',
    subtitle:
      'Clasificación automática por escena y ruteo inteligente de 7 proveedores de video e imágenes',
    colorGradient: 'linear-gradient(135deg, #a855f7, #06b6d4)',
    accentColor: '#a855f7',
    steps: [
      {
        number: 1,
        title: 'Clasificación Inteligente por Escena (Gemini LLM)',
        desc: 'Cada escena del guión es analizada por el modelo de IA y clasificada automáticamente en 3 categorías: AI (fantasía/abstracto), NASA (espacio/astronomía) o STOCK (mundo físico real).',
      },
      {
        number: 2,
        title: 'Ruteo Especializado por Naturaleza de la Escena',
        desc: '🌌 Espacio / Astronomía → NASA Library API (videos/fotos de cosmos y cohetes).\n🎨 Fantasía / Abstracto → Google Flow Bridge (Chrome Ext) → Gemini API.\n📽️ Mundo Real → Pexels Stock → Pixabay (Videos/Fotos) → Coverr HD → Unsplash.',
      },
      {
        number: 3,
        title: 'Control Anti-Repetición y Ritmo Dinámico',
        desc: 'El algoritmo monitorea el historial de generación. Si detecta 2 imágenes estáticas consecutivas, fuerza automáticamente la búsqueda de video real de stock para garantizar movimiento y ritmo activo en el video final.',
      },
    ],
    note: '💡 El Modo Híbrido es la opción recomendada porque combina la creatividad generativa de la IA para conceptos imposibles de grabar con la nitidez fotorrealista del stock de video profesional.',
  },
};

@Component({
  selector: 'app-config-help-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (showModal && guide) {
      <div class="modal-overlay" (click)="close()" style="z-index: 99999;">
        <div class="card modal-card" (click)="$event.stopPropagation()">
          <!-- Header modal con degradado dinámico (Fijo) -->
          <div
            style="flex-shrink: 0; display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--border);"
          >
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <lucide-icon
                  [img]="HelpCircleIcon"
                  size="20"
                  [style.color]="guide.accentColor"
                ></lucide-icon>

                <h3
                  [style.color]="guide.accentColor"
                  style="margin:0; font-size: 1.25rem; font-weight: 700; font-family: var(--font-display); line-height: 1.3;"
                >
                  {{ guide.title }}
                </h3>
              </div>

              <p style="font-size: 0.83rem; color: var(--text-muted); margin: 0; line-height: 1.4;">
                {{ guide.subtitle }}
              </p>
            </div>

            <button
              (click)="close()"
              class="btn-secondary"
              style="padding: 6px; border-radius: 50%; flex-shrink: 0;"
            >
              <lucide-icon [img]="XIcon" size="18"></lucide-icon>
            </button>
          </div>

          <!-- Cuerpo Con Scroll Interno -->
          <div
            style="flex: 1; overflow-y: auto; padding-right: 6px; display: flex; flex-direction: column; gap: 16px;"
          >
            <!-- Pasos de ayuda -->
            <div style="display: flex; flex-direction: column; gap: 16px;">
              @for (step of guide.steps; track step.number) {
                <div style="display: flex; gap: 14px; align-items: flex-start;">
                  <!-- Número de paso en círculo -->
                  <div
                    [style.background]="guide.colorGradient"
                    style="color: white; font-weight: 700; font-size: 0.85rem; min-width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; box-shadow: 0 4px 12px rgba(0,0,0,0.25);"
                  >
                    {{ step.number }}
                  </div>

                  <div style="flex: 1;">
                    <div
                      style="font-weight: 600; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 4px;"
                    >
                      {{ step.title }}
                    </div>

                    <div
                      style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.5;"
                    >
                      {{ step.desc }}
                    </div>

                    @if (step.link) {
                      <a [href]="step.link.url" target="_blank" class="help-link-pill">
                        {{ step.link.label }}
                        <lucide-icon [img]="ExternalLinkIcon" size="12"></lucide-icon>
                      </a>
                    }

                    @if (step.code) {
                      <code class="help-code-block">{{ step.code }}</code>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Nota informativa opcional -->
            @if (guide.note) {
              <div
                style="margin-top: 4px; padding: 12px 16px; background: rgba(168,85,247,0.08); border: 1px solid rgba(168,85,247,0.25); border-radius: 10px; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.6; display: flex; align-items: flex-start; gap: 8px;"
              >
                <lucide-icon
                  [img]="LightbulbIcon"
                  size="16"
                  style="color: #a855f7; flex-shrink: 0; margin-top: 2px;"
                ></lucide-icon>
                <span>
                  <strong style="color: var(--text-primary);">Nota importante:</strong>
                  {{ guide.note }}
                </span>
              </div>
            }
          </div>

          <!-- Footer con botones (Fijo) -->
          <div
            style="flex-shrink: 0; margin-top: 22px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 14px;"
          >
            @if (guide.externalUrl) {
              <a
                [href]="guide.externalUrl"
                target="_blank"
                class="btn-secondary"
                style="font-size: 0.83rem; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px;"
              >
                {{ guide.externalUrlLabel || 'Abrir panel oficial' }}
                <lucide-icon [img]="ExternalLinkIcon" size="13"></lucide-icon>
              </a>
            } @else {
              <div></div>
            }

            <div style="display: flex; gap: 8px;">
              @if (guide.actionText) {
                <button
                  (click)="onAction()"
                  class="btn-secondary"
                  style="font-size: 0.85rem; display: flex; align-items: center; gap: 6px;"
                >
                  <lucide-icon [img]="RefreshCwIcon" size="13"></lucide-icon>
                  {{ guide.actionText }}
                </button>
              }
              <button
                (click)="close()"
                class="btn-primary"
                style="font-size: 0.85rem; width: auto; margin: 0; padding: 8px 18px;"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-card {
        width: 100%;
        max-width: 640px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        background: var(--bg-card);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--border);
        border-radius: 24px;
        padding: 28px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        overflow: hidden;
      }

      .help-code-block {
        display: block;
        margin-top: 8px;
        padding: 8px 14px;
        border-radius: 10px;
        font-size: 0.84rem;
        font-weight: 600;
        font-family:
          'Fira Code', 'JetBrains Mono', SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        word-break: break-all;
        letter-spacing: -0.01em;
        transition: all 0.2s ease;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--border);
        color: #38bdf8;
      }

      :host-context([data-theme='light']) .help-code-block {
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #0284c7;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
      }

      :host-context([data-theme='dark']) .help-code-block {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--border);
        color: #38bdf8;
      }

      .help-link-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
        font-size: 0.82rem;
        font-weight: 600;
        text-decoration: none;
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 8px;
        padding: 6px 12px;
        background: rgba(56, 189, 248, 0.12);
        color: #38bdf8 !important;
        transition: all 0.2s ease;
      }

      .help-link-pill:hover {
        background: rgba(56, 189, 248, 0.24);
        border-color: #38bdf8;
        transform: translateY(-1px);
        color: #7dd3fc !important;
      }

      :host-context([data-theme='light']) .help-link-pill {
        color: #0284c7 !important;
        background: rgba(2, 132, 199, 0.08);
        border: 1px solid rgba(2, 132, 199, 0.25);
      }

      :host-context([data-theme='light']) .help-link-pill:hover {
        background: rgba(2, 132, 199, 0.16);
        border-color: #0284c7;
        color: #0369a1 !important;
      }

      :host-context([data-theme='dark']) .help-link-pill {
        color: #38bdf8 !important;
        background: rgba(56, 189, 248, 0.12);
        border: 1px solid rgba(56, 189, 248, 0.35);
      }

      :host-context([data-theme='dark']) .help-link-pill:hover {
        background: rgba(56, 189, 248, 0.24);
        border-color: #38bdf8;
        color: #7dd3fc !important;
      }
    `,
  ],
})
export class ConfigHelpModalComponent {
  HelpCircleIcon = HelpCircle;
  XIcon = X;
  ExternalLinkIcon = ExternalLink;
  LightbulbIcon = Lightbulb;
  RefreshCwIcon = RefreshCw;
  KeyIcon = Key;

  @Input() guideKey: string | null = null;
  @Input() isOpen = false;
  @Output() closeEvent = new EventEmitter<void>();
  @Output() closeModal = new EventEmitter<void>();
  @Output() actionEvent = new EventEmitter<string>();

  get guide(): HelpGuide | null {
    if (!this.guideKey) return null;
    return HELP_GUIDES[this.guideKey] || null;
  }

  get showModal(): boolean {
    return this.isOpen && !!this.guideKey && !!this.guide;
  }

  close() {
    this.closeEvent.emit();
    this.closeModal.emit();
  }

  onAction() {
    if (this.guideKey) {
      this.actionEvent.emit(this.guideKey);
    }
  }
}
