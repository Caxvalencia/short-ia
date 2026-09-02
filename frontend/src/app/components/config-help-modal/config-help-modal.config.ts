import { AppLanguage, Provider } from '@short-ia/shared';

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

export const HELP_GUIDES_ES: Record<string, HelpGuide> = {
  [Provider.GEMINI]: {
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

  [Provider.OPENAI]: {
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

  [Provider.OPENROUTER]: {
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

  [Provider.ELEVENLABS]: {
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

  [Provider.PEXELS]: {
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

  [Provider.PIXABAY]: {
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

  [Provider.UNSPLASH]: {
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

  [Provider.FREESOUND]: {
    key: Provider.FREESOUND,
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

  [Provider.JAMENDO]: {
    key: Provider.JAMENDO,
    title: 'Obtener Jamendo Client ID',
    subtitle: 'Jamendo Developer Portal — Acceso a más de 500,000 canciones y pistas BGM completas',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    externalUrl: 'https://developer.jamendo.com/v3.0',
    externalUrlLabel: 'Abrir Jamendo Developer Portal',
    steps: [
      {
        number: 1,
        title: 'Crea una cuenta en Jamendo',
        desc: 'Accede a Jamendo y regístrate como usuario o desarrollador.',
      },
      {
        number: 2,
        title: 'Crea una aplicación de API',
        desc: 'Ve a la sección "My Apps" en el portal de desarrolladores de Jamendo y crea una nueva aplicación.',
        link: { url: 'https://developer.jamendo.com/v3.0', label: 'developer.jamendo.com' },
      },
      {
        number: 3,
        title: 'Copia el Client ID',
        desc: 'Copia el identificador Client ID generado para tu aplicación.',
      },
      {
        number: 4,
        title: 'Pégalo en Short-IA',
        desc: 'Pega tu Client ID en el campo correspondiente en Proveedores y guarda los cambios.',
      },
    ],
    note: 'Jamendo incluye una clave pública por defecto en Short-IA, pero puedes configurar tu propio Client ID para mayores límites de consulta.',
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
        desc: 'Ve a "Pantalla de consentimiento OAuth", selecciona tipo "Externo", añade tu email y agrega el scope https://www.googleapis.com/auth/youtube.upload.',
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

  [Provider.GOOGLE_FLOW]: {
    key: Provider.GOOGLE_FLOW,
    title: 'Instalar Short-IA Web Bridge (Extensión)',
    subtitle:
      'Extensión Manifest V3 — Generación gratuita de imágenes (Google Flow) y textos (ChatGPT / Gemini)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #a855f7)',
    accentColor: '#06b6d4',
    externalUrl: 'https://labs.google/fx/tools/flow',
    externalUrlLabel: 'Abrir Google Flow',
    steps: [
      {
        number: 1,
        title: 'Descarga y descomprime la extensión',
        desc: 'Descarga el archivo ZIP de la extensión desde Configuración y descomprímelo en una carpeta de tu equipo.',
      },
      {
        number: 2,
        title: 'Abre la página de extensiones de Chrome',
        desc: 'En la barra de direcciones de Chrome escribe y presiona Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Activa el Modo Desarrollador',
        desc: 'En la esquina superior derecha de la página de extensiones, activa el conmutador "Modo de desarrollador".',
      },
      {
        number: 4,
        title: 'Carga la carpeta de la extensión',
        desc: 'Haz clic en "Cargar extensión sin empaquetar" (o "Cargar descomprimida") y selecciona la carpeta descomprimida.',
      },
      {
        number: 5,
        title: 'Abre Google Labs Flow',
        desc: 'Abre Google Flow en una pestaña. Verás el widget flotante morado "Short-IA Bridge" en la esquina inferior derecha.',
        link: { url: 'https://labs.google/fx/tools/flow', label: 'labs.google/fx/tools/flow' },
      },
    ],
    note: 'Mantén abierta la pestaña de Google Flow mientras ejecutes pipelines en modo Híbrido o Google Flow Bridge.',
    actionText: 'Verificar conexión',
  },

  [Provider.CHATGPT_WEB]: {
    key: Provider.CHATGPT_WEB,
    title: 'Usar ChatGPT Web Gratis (Extensión)',
    subtitle:
      'Extensión Manifest V3 — Generación ilimitada de guiones e ideas en chatgpt.com sin API Key',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://chatgpt.com',
    externalUrlLabel: 'Abrir ChatGPT Web',
    steps: [
      {
        number: 1,
        title: 'Descarga y descomprime la extensión',
        desc: 'Descarga el archivo ZIP de la extensión desde Configuración y descomprímelo en una carpeta de tu equipo.',
      },
      {
        number: 2,
        title: 'Abre la página de extensiones de Chrome',
        desc: 'En la barra de direcciones de Chrome escribe y presiona Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Activa el Modo Desarrollador',
        desc: 'En la esquina superior derecha de la página de extensiones, activa el conmutador "Modo de desarrollador".',
      },
      {
        number: 4,
        title: 'Carga la carpeta de la extensión',
        desc: 'Haz clic en "Cargar extensión sin empaquetar" y selecciona la carpeta descomprimida.',
      },
      {
        number: 5,
        title: 'Abre ChatGPT Web en tu navegador',
        desc: 'Entra en chatgpt.com e inicia sesión. Verás el widget flotante "Short-IA ChatGPT Bridge" con un indicador verde.',
        link: { url: 'https://chatgpt.com', label: 'chatgpt.com' },
      },
    ],
    note: 'Mantén la pestaña de chatgpt.com abierta en segundo plano mientras se generan tus contenidos.',
  },

  [Provider.GEMINI_WEB]: {
    key: Provider.GEMINI_WEB,
    title: 'Usar Gemini Web Gratis (Extensión)',
    subtitle:
      'Extensión Manifest V3 — Generación ilimitada de guiones e ideas en gemini.google.com sin API Key',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#3b82f6',
    externalUrl: 'https://gemini.google.com/app',
    externalUrlLabel: 'Abrir Gemini Web',
    steps: [
      {
        number: 1,
        title: 'Descarga y descomprime la extensión',
        desc: 'Descarga el archivo ZIP de la extensión desde Configuración y descomprímelo en una carpeta de tu equipo.',
      },
      {
        number: 2,
        title: 'Abre la página de extensiones de Chrome',
        desc: 'En la barra de direcciones de Chrome escribe y presiona Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Activa el Modo Desarrollador',
        desc: 'En la esquina superior derecha de la página de extensiones, activa el conmutador "Modo de desarrollador".',
      },
      {
        number: 4,
        title: 'Carga la carpeta de la extensión',
        desc: 'Haz clic en "Cargar extensión sin empaquetar" y selecciona la carpeta descomprimida.',
      },
      {
        number: 5,
        title: 'Abre Gemini Web en tu navegador',
        desc: 'Entra en gemini.google.com/app e inicia sesión con tu cuenta de Google. Verás el widget flotante "Short-IA Gemini Bridge".',
        link: { url: 'https://gemini.google.com/app', label: 'gemini.google.com/app' },
      },
    ],
    note: 'Mantén la pestaña de gemini.google.com/app abierta en tu navegador mientras generas videos.',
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

  [Provider.HYBRID]: {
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

export const HELP_GUIDES_EN: Record<string, HelpGuide> = {
  [Provider.GEMINI]: {
    key: Provider.GEMINI,
    title: 'Get Gemini API Key',
    subtitle: 'Google AI Studio — Free access to Gemini 2.5 Flash, Imagen 3, and Live TTS models',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#60a5fa',
    externalUrl: 'https://aistudio.google.com/app/apikey',
    externalUrlLabel: 'Open Google AI Studio',
    steps: [
      {
        number: 1,
        title: 'Navigate to Google AI Studio',
        desc: 'Open the official API Keys portal in your browser:',
        link: {
          url: 'https://aistudio.google.com/app/apikey',
          label: 'aistudio.google.com/app/apikey',
        },
      },
      {
        number: 2,
        title: 'Sign in with your Google account',
        desc: 'Use any standard Google or Google Workspace account to access the console.',
      },
      {
        number: 3,
        title: 'Create a new API Key',
        desc: 'Click on the blue "Create API key" button. You can link an existing GCP project or create a new one instantly.',
      },
      {
        number: 4,
        title: 'Copy the generated key',
        desc: 'Copy the generated token string. It typically starts with prefix:',
        code: 'AIzaSy...',
      },
      {
        number: 5,
        title: 'Paste it in Short-IA',
        desc: 'Paste the key into the "Gemini API Key" field and click "Save Settings".',
      },
    ],
    note: 'Gemini offers a very generous Free Tier with zero cost for writing scripts, synthesizing audio, and generating images.',
  },

  [Provider.OPENAI]: {
    key: Provider.OPENAI,
    title: 'Get OpenAI API Key',
    subtitle: 'OpenAI Platform — For GPT-4o models and Whisper subtitle generation',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://platform.openai.com/api-keys',
    externalUrlLabel: 'Open OpenAI Platform',
    steps: [
      {
        number: 1,
        title: 'Access OpenAI Platform',
        desc: 'Go to the credentials section on OpenAI developer dashboard:',
        link: {
          url: 'https://platform.openai.com/api-keys',
          label: 'platform.openai.com/api-keys',
        },
      },
      {
        number: 2,
        title: 'Sign in or register',
        desc: 'Sign in to your OpenAI account or create a new one if you do not have one.',
      },
      {
        number: 3,
        title: 'Create a Project Secret Key',
        desc: 'Click on "+ Create new secret key". Provide a descriptive name like "Short-IA".',
      },
      {
        number: 4,
        title: 'Copy the secret token',
        desc: 'Copy the secret key immediately (it is only shown once). It has format:',
        code: 'sk-proj-...',
      },
      {
        number: 5,
        title: 'Save in Short-IA',
        desc: 'Paste the key into "OpenAI API Key" and click "Save Settings".',
      },
    ],
    note: 'If you leave the OpenAI key blank, Short-IA automatically activates the 100% free local subtitle algorithm.',
  },

  [Provider.OPENROUTER]: {
    key: Provider.OPENROUTER,
    title: 'Get OpenRouter API Key',
    subtitle: 'OpenRouter — Unified access to DeepSeek, Claude 3.5, Llama 3, and more',
    colorGradient: 'linear-gradient(135deg, #6366f1, #a855f7)',
    accentColor: '#6366f1',
    externalUrl: 'https://openrouter.ai/settings/keys',
    externalUrlLabel: 'Open OpenRouter Keys',
    steps: [
      {
        number: 1,
        title: 'Go to OpenRouter',
        desc: 'Open the API keys section in OpenRouter settings:',
        link: { url: 'https://openrouter.ai/settings/keys', label: 'openrouter.ai/settings/keys' },
      },
      {
        number: 2,
        title: 'Generate a new token',
        desc: 'Click "Create Key". You can set an optional credit limit for security.',
      },
      {
        number: 3,
        title: 'Copy your API Key',
        desc: 'Copy the resulting token starting with:',
        code: 'sk-or-v1-...',
      },
      {
        number: 4,
        title: 'Configure in Short-IA',
        desc: 'Paste it into "OpenRouter API Key" and click "Save Settings".',
      },
    ],
    note: 'OpenRouter lets you leverage cost-effective models like Gemini 2.5 Flash Lite and DeepSeek for social media metadata and scripts.',
  },

  [Provider.ELEVENLABS]: {
    key: Provider.ELEVENLABS,
    title: 'Get ElevenLabs API Key',
    subtitle: 'ElevenLabs — Hyperrealistic synthetic voiceovers and voice cloning',
    colorGradient: 'linear-gradient(135deg, #f59e0b, #ec4899)',
    accentColor: '#f59e0b',
    externalUrl: 'https://elevenlabs.io/app/settings/api-keys',
    externalUrlLabel: 'Open ElevenLabs API Keys',
    steps: [
      {
        number: 1,
        title: 'Open ElevenLabs',
        desc: 'Sign in to ElevenLabs and navigate to API settings:',
        link: {
          url: 'https://elevenlabs.io/app/settings/api-keys',
          label: 'elevenlabs.io/app/settings/api-keys',
        },
      },
      {
        number: 2,
        title: 'Copy or create your API Key',
        desc: 'Click the eye icon to reveal your existing key or generate a new access key.',
      },
      {
        number: 3,
        title: 'Paste into Short-IA',
        desc: 'Insert the key into "ElevenLabs API Key" in settings.',
      },
    ],
    note: 'ElevenLabs provides a free monthly tier of 10,000 characters for voice generation.',
  },

  [Provider.PEXELS]: {
    key: Provider.PEXELS,
    title: 'Get Pexels API Key',
    subtitle: 'Pexels — High-quality free vertical HD stock videos and photos',
    colorGradient: 'linear-gradient(135deg, #059669, #10b981)',
    accentColor: '#059669',
    externalUrl: 'https://www.pexels.com/api/',
    externalUrlLabel: 'Open Pexels API',
    steps: [
      {
        number: 1,
        title: 'Access Pexels API portal',
        desc: 'Open the official Pexels developer page:',
        link: { url: 'https://www.pexels.com/api/', label: 'pexels.com/api' },
      },
      {
        number: 2,
        title: 'Sign in or create a free account',
        desc: 'Create a Pexels account (100% free, no credit card required).',
      },
      {
        number: 3,
        title: 'Request your API Key',
        desc: 'Click "Your API Key" or "Get Started". Fill in a brief project description (e.g. "Automated short video creator"). Approval is instant.',
      },
      {
        number: 4,
        title: 'Copy the 56-character key',
        desc: 'Copy your assigned token and paste it into the "Pexels API Key" field.',
      },
    ],
    note: 'Pexels offers 20,000 free requests per month, plenty to produce hundreds of video shorts.',
  },

  [Provider.PIXABAY]: {
    key: Provider.PIXABAY,
    title: 'Get Pixabay API Key',
    subtitle: 'Pixabay — Royalty-free stock multimedia (HD videos and photos)',
    colorGradient: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    accentColor: '#0284c7',
    externalUrl: 'https://pixabay.com/api/docs/',
    externalUrlLabel: 'Open Pixabay API Docs',
    steps: [
      {
        number: 1,
        title: 'Sign in to Pixabay',
        desc: 'Open the official Pixabay API documentation while logged in:',
        link: { url: 'https://pixabay.com/api/docs/', label: 'pixabay.com/api/docs' },
      },
      {
        number: 2,
        title: 'Locate the GREEN box in the Parameters table',
        desc: 'Pixabay generates your key dynamically. When logged in, scroll to "Parameters" and you will see your key highlighted in a bright green box next to "Your API key:".',
        code: 'Your API key: 56841156-bb162658c31297a1acdb16932',
      },
      {
        number: 3,
        title: 'Copy the key and paste into Short-IA',
        desc: 'Copy the full string in the green box (format: `numbers-letters`) and paste it into "Pixabay API Key".',
      },
    ],
    note: '💡 Note: Pixabay does not require project review or app creation. Your personal API key is always visible in the green box as long as your session is open.',
  },

  [Provider.UNSPLASH]: {
    key: Provider.UNSPLASH,
    title: 'Get Unsplash Access Key',
    subtitle: 'Unsplash Developers — Ultra-HD vertical studio photography',
    colorGradient: 'linear-gradient(135deg, #000000, #4b5563)',
    accentColor: '#9ca3af',
    externalUrl: 'https://unsplash.com/developers',
    externalUrlLabel: 'Open Unsplash Developers',
    steps: [
      {
        number: 1,
        title: 'Open Unsplash Developers',
        desc: 'Go to the Unsplash developer console:',
        link: { url: 'https://unsplash.com/developers', label: 'unsplash.com/developers' },
      },
      {
        number: 2,
        title: 'Create a new application',
        desc: 'Sign in and click "New Application". Accept the standard commercial license terms.',
      },
      {
        number: 3,
        title: 'Copy Access Key',
        desc: 'In the "Keys" section, copy the string labeled "Access Key".',
      },
      {
        number: 4,
        title: 'Configure in Short-IA',
        desc: 'Paste it into "Unsplash API Key" and click "Save Settings".',
      },
    ],
    note: 'Unsplash provides 50 requests/hour in Demo mode and up to 5,000/hour when requesting production approval for free.',
  },

  [Provider.FREESOUND]: {
    key: Provider.FREESOUND,
    title: 'Get Freesound API Key',
    subtitle: 'Freesound.org — Dynamic background music (BGM) matching video tone',
    colorGradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
    accentColor: '#d97706',
    externalUrl: 'https://freesound.org/apiv2/apply',
    externalUrlLabel: 'Open Freesound API Form',
    steps: [
      {
        number: 1,
        title: 'Register on Freesound',
        desc: 'Create a free account on Freesound.org and sign in.',
      },
      {
        number: 2,
        title: 'Open the API form',
        desc: 'Navigate to the credentials request form:',
        link: { url: 'https://freesound.org/apiv2/apply', label: 'freesound.org/apiv2/apply' },
      },
      {
        number: 3,
        title: 'Fill out the form',
        desc: 'Enter your application name (e.g. "Short-IA BGM") and accept terms.',
      },
      {
        number: 4,
        title: 'Copy Client Secret / API Key',
        desc: 'Copy the assigned key and paste it into "Freesound API Key".',
      },
    ],
    note: 'When Freesound is enabled, Short-IA automatically queries instrumental tracks that match your selected video tone.',
  },

  [Provider.JAMENDO]: {
    key: Provider.JAMENDO,
    title: 'Get Jamendo Client ID',
    subtitle:
      'Jamendo Developer Portal — Access to 500,000+ royalty-free songs and BGM soundtracks',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    externalUrl: 'https://developer.jamendo.com/v3.0',
    externalUrlLabel: 'Open Jamendo Developer Portal',
    steps: [
      {
        number: 1,
        title: 'Create a Jamendo account',
        desc: 'Visit Jamendo and sign up for a free user or developer account.',
      },
      {
        number: 2,
        title: 'Create an API application',
        desc: 'Go to the "My Apps" section in the Jamendo Developer portal and create a new application.',
        link: { url: 'https://developer.jamendo.com/v3.0', label: 'developer.jamendo.com' },
      },
      {
        number: 3,
        title: 'Copy the Client ID',
        desc: 'Copy the generated Client ID identifier for your application.',
      },
      {
        number: 4,
        title: 'Paste it in Short-IA',
        desc: 'Paste your Client ID in the Providers screen and save your changes.',
      },
    ],
    note: 'Short-IA includes a default public key for Jamendo, but you can configure your own Client ID for higher query limits.',
  },

  youtube: {
    key: 'youtube',
    title: 'Configure YouTube OAuth 2.0',
    subtitle: 'Google Cloud Console — Direct video publishing to YouTube Shorts',
    colorGradient: 'linear-gradient(135deg, #e11d48, #fb7185)',
    accentColor: '#fb7185',
    externalUrl: 'https://console.cloud.google.com/apis/credentials',
    externalUrlLabel: 'Open Google Cloud Credentials',
    steps: [
      {
        number: 1,
        title: 'Create a Google Cloud project',
        desc: 'Open Google Cloud Console and create a new project (e.g. "Short-IA Publisher").',
        link: {
          url: 'https://console.cloud.google.com/apis/credentials',
          label: 'console.cloud.google.com',
        },
      },
      {
        number: 2,
        title: 'Enable YouTube Data API v3',
        desc: 'Go to "API Library", search for "YouTube Data API v3", and click "Enable".',
      },
      {
        number: 3,
        title: 'Configure OAuth Consent Screen',
        desc: 'Go to "OAuth consent screen", select "External", add your email, and include scope https://www.googleapis.com/auth/youtube.upload.',
      },
      {
        number: 4,
        title: 'Create OAuth Client ID credentials',
        desc: 'In "Credentials" -> "Create Credentials" -> "OAuth Client ID". Type: Web Application.',
      },
      {
        number: 5,
        title: 'Add Authorized Redirect URI',
        desc: 'Under "Authorized redirect URIs", add exactly:',
        code: 'http://localhost:3030/api/publish/youtube/callback',
      },
      {
        number: 6,
        title: 'Copy Client ID and Client Secret',
        desc: 'Copy Client ID and Secret to Short-IA settings, click Save, and click "Connect Channel with OAuth".',
      },
    ],
    note: 'The OAuth callback requires the Short-IA backend to be running on localhost:3030.',
  },

  [Provider.GOOGLE_FLOW]: {
    key: Provider.GOOGLE_FLOW,
    title: 'Install Short-IA Web Bridge (Extension)',
    subtitle:
      'Manifest V3 Extension — Free image generation (Google Flow) and text generation (ChatGPT / Gemini)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #a855f7)',
    accentColor: '#06b6d4',
    externalUrl: 'https://labs.google/fx/tools/flow',
    externalUrlLabel: 'Open Google Flow',
    steps: [
      {
        number: 1,
        title: 'Download and extract extension',
        desc: 'Download the extension ZIP file from Settings and extract it into a folder on your computer.',
      },
      {
        number: 2,
        title: 'Open Chrome extensions page',
        desc: 'In your Chrome address bar, type and press Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Enable Developer Mode',
        desc: 'In the top right corner of the extensions page, toggle on "Developer mode".',
      },
      {
        number: 4,
        title: 'Load unpacked extension folder',
        desc: 'Click "Load unpacked" and select the extracted extension directory.',
      },
      {
        number: 5,
        title: 'Navigate to Google Labs Flow',
        desc: 'Open Google Flow in a tab. You will see the purple floating "Short-IA Bridge" widget in the bottom right corner.',
        link: { url: 'https://labs.google/fx/tools/flow', label: 'labs.google/fx/tools/flow' },
      },
    ],
    note: 'Keep the Google Flow browser tab open while running pipelines in Hybrid or Flow Bridge mode.',
    actionText: 'Check connection',
  },

  [Provider.CHATGPT_WEB]: {
    key: Provider.CHATGPT_WEB,
    title: 'Use Free ChatGPT Web (Extension)',
    subtitle:
      'Manifest V3 Extension — Unlimited script & idea generation on chatgpt.com without API Key',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://chatgpt.com',
    externalUrlLabel: 'Open ChatGPT Web',
    steps: [
      {
        number: 1,
        title: 'Download and extract extension',
        desc: 'Download the extension ZIP file from Settings and extract it into a folder on your computer.',
      },
      {
        number: 2,
        title: 'Open Chrome extensions page',
        desc: 'In your Chrome address bar, type and press Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Enable Developer Mode',
        desc: 'In the top right corner of the extensions page, toggle on "Developer mode".',
      },
      {
        number: 4,
        title: 'Load unpacked extension folder',
        desc: 'Click "Load unpacked" and select the extracted extension directory.',
      },
      {
        number: 5,
        title: 'Open ChatGPT Web in your browser',
        desc: 'Go to chatgpt.com and log in. You will see the floating "Short-IA ChatGPT Bridge" widget with a green dot.',
        link: { url: 'https://chatgpt.com', label: 'chatgpt.com' },
      },
    ],
    note: 'Keep the chatgpt.com tab open in your browser while generating content.',
  },

  [Provider.GEMINI_WEB]: {
    key: Provider.GEMINI_WEB,
    title: 'Use Free Gemini Web (Extension)',
    subtitle:
      'Manifest V3 Extension — Unlimited script & idea generation on gemini.google.com without API Key',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#3b82f6',
    externalUrl: 'https://gemini.google.com/app',
    externalUrlLabel: 'Open Gemini Web',
    steps: [
      {
        number: 1,
        title: 'Download and extract extension',
        desc: 'Download the extension ZIP file from Settings and extract it into a folder on your computer.',
      },
      {
        number: 2,
        title: 'Open Chrome extensions page',
        desc: 'In your Chrome address bar, type and press Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Enable Developer Mode',
        desc: 'In the top right corner of the extensions page, toggle on "Developer mode".',
      },
      {
        number: 4,
        title: 'Load unpacked extension folder',
        desc: 'Click "Load unpacked" and select the extracted extension directory.',
      },
      {
        number: 5,
        title: 'Open Gemini Web in your browser',
        desc: 'Go to gemini.google.com/app and log in. You will see the floating "Short-IA Gemini Bridge" widget.',
        link: { url: 'https://gemini.google.com/app', label: 'gemini.google.com/app' },
      },
    ],
    note: 'Keep the gemini.google.com/app tab open in your browser while generating videos.',
  },

  llm: {
    key: 'llm',
    title: 'LLM Providers Guide (Script Writing)',
    subtitle: 'Available language models to structure scripts, hooks, and social media copy',
    colorGradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
    accentColor: '#8b5cf6',
    steps: [
      {
        number: 1,
        title: 'Google Gemini (Recommended)',
        desc: 'Uses Gemini 2.5 Flash. Ultra-fast, multilingual excellence, and support for Google Search Grounding for real-time factual validation.',
      },
      {
        number: 2,
        title: 'OpenAI (ChatGPT)',
        desc: 'Uses GPT-4o / GPT-4o-mini. Ideal for punchy, highly viral, structured video scripts.',
      },
      {
        number: 3,
        title: 'OpenRouter',
        desc: 'Routes to models such as DeepSeek-R1, Claude 3.5 Sonnet, and Llama 3 with flexible pricing.',
      },
    ],
    note: 'You can change the active provider at any time in settings or during individual job creation.',
  },

  tts: {
    key: 'tts',
    title: 'TTS Providers Guide (Voiceover)',
    subtitle: 'High-fidelity speech synthesis engines with emotional tone control',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    steps: [
      {
        number: 1,
        title: 'Google Gemini Live TTS (Recommended)',
        desc: 'Real-time synthesizer with 5 native voices (Puck, Charon, Kore, Fenrir, Aoede), pitch control, and emotional tone instructions in natural language.',
      },
      {
        number: 2,
        title: 'ElevenLabs',
        desc: 'Hyperrealistic professional synthetic voices. Supports custom voice cloning and voice ID selection.',
      },
      {
        number: 3,
        title: 'OpenAI Speech',
        desc: 'Clean, crisp neutral voices including Alloy, Echo, Fable, Onyx, Nova, and Shimmer.',
      },
    ],
    note: 'You can preview any voice tone using the Preview button in the creation form.',
  },

  image: {
    key: 'image',
    title: 'B-Roll & Multimedia Providers Guide',
    subtitle: 'Visual acquisition options per scene (AI + Free Stock)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #10b981)',
    accentColor: '#06b6d4',
    steps: [
      {
        number: 1,
        title: 'Hybrid Mode (Recommended)',
        desc: 'Classifies every scene with AI. Generates AI images for abstract/fantasy concepts and pulls vertical stock video for real-world scenes.',
      },
      {
        number: 2,
        title: 'Google Flow Bridge (Free)',
        desc: 'Generates AI visuals using Google web models via Chrome extension 100% free.',
      },
      {
        number: 3,
        title: 'Stock (Pexels / Pixabay / Coverr / NASA / Unsplash)',
        desc: 'Searches high-definition video clips and photos across copyright-free stock libraries.',
      },
    ],
    note: 'If a stock provider fails, the pipeline automatically falls back to the next provider in the resilience chain.',
  },

  [Provider.HYBRID]: {
    key: Provider.HYBRID,
    title: 'Smart Hybrid Mode (AI + Multimodal Stock)',
    subtitle:
      'Automated scene classification and intelligent routing across 7 video and image providers',
    colorGradient: 'linear-gradient(135deg, #a855f7, #06b6d4)',
    accentColor: '#a855f7',
    steps: [
      {
        number: 1,
        title: 'Smart Scene Classification (Gemini LLM)',
        desc: 'Each script scene is analyzed by the AI model and automatically categorized into 3 domains: AI (fantasy/abstract), NASA (space/astronomy), or STOCK (real physical world).',
      },
      {
        number: 2,
        title: 'Specialized Routing by Scene Nature',
        desc: '🌌 Space / Astronomy → NASA Library API (cosmos/rocket videos and photos).\n🎨 Fantasy / Abstract → Google Flow Bridge (Chrome Ext) → Gemini API.\n📽️ Real World → Pexels Stock → Pixabay (Videos/Photos) → Coverr HD → Unsplash.',
      },
      {
        number: 3,
        title: 'Anti-Repetition & Dynamic Rhythm Control',
        desc: 'The algorithm monitors generation history. If it detects 2 consecutive static images, it automatically enforces real vertical stock video to guarantee pacing and visual movement.',
      },
    ],
    note: '💡 Hybrid Mode is the recommended option because it blends AI generative creativity for impossible concepts with the photorealistic clarity of professional stock video.',
  },
};

export const HELP_GUIDES_PT: Record<string, HelpGuide> = {
  [Provider.GEMINI]: {
    key: Provider.GEMINI,
    title: 'Obter Chave da API Gemini',
    subtitle: 'Google AI Studio — Acesso gratuito aos modelos Gemini 2.5 Flash, Imagen 3 e TTS',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#60a5fa',
    externalUrl: 'https://aistudio.google.com/app/apikey',
    externalUrlLabel: 'Abrir Google AI Studio',
    steps: [
      {
        number: 1,
        title: 'Acesse o Google AI Studio',
        desc: 'Abra o portal oficial de chaves de API do Google AI Studio no seu navegador:',
        link: {
          url: 'https://aistudio.google.com/app/apikey',
          label: 'aistudio.google.com/app/apikey',
        },
      },
      {
        number: 2,
        title: 'Faça login com sua conta Google',
        desc: 'Use qualquer conta padrão Google ou Google Workspace para acessar o painel.',
      },
      {
        number: 3,
        title: 'Crie uma nova chave de API',
        desc: 'Clique no botão azul "Create API key". Vincule a um projeto GCP existente ou crie um novo com um clique.',
      },
      {
        number: 4,
        title: 'Copie o token gerado',
        desc: 'Copie a sequência gerada. Começa normalmente com o prefixo:',
        code: 'AIzaSy...',
      },
      {
        number: 5,
        title: 'Cole no Short-IA',
        desc: 'Cole a chave no campo "Gemini API Key" e clique em "Salvar Configurações".',
      },
    ],
    note: 'O Gemini oferece uma camada gratuita (Free Tier) muito generosa para roteiros, áudio TTS e geração de imagens.',
  },

  [Provider.OPENAI]: {
    key: Provider.OPENAI,
    title: 'Obter Chave da API OpenAI',
    subtitle: 'OpenAI Platform — Para modelos GPT-4o e legendas com Whisper',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://platform.openai.com/api-keys',
    externalUrlLabel: 'Abrir OpenAI Platform',
    steps: [
      {
        number: 1,
        title: 'Acesse a OpenAI Platform',
        desc: 'Entre na seção de credenciais da plataforma para desenvolvedores da OpenAI:',
        link: {
          url: 'https://platform.openai.com/api-keys',
          label: 'platform.openai.com/api-keys',
        },
      },
      {
        number: 2,
        title: 'Faça login ou cadastre-se',
        desc: 'Faça login na sua conta OpenAI ou crie uma nova conta.',
      },
      {
        number: 3,
        title: 'Crie uma Secret Key do projeto',
        desc: 'Clique em "+ Create new secret key" e atribua um nome como "Short-IA".',
      },
      {
        number: 4,
        title: 'Copie o token secreto',
        desc: 'Copie a chave imediatamente (só será exibida uma vez). Formato:',
        code: 'sk-proj-...',
      },
      {
        number: 5,
        title: 'Salve nas configurações',
        desc: 'Cole a chave no campo "OpenAI API Key" e clique em "Salvar Configurações".',
      },
    ],
    note: 'Se deixar a chave da OpenAI em branco, o Short-IA ativa automaticamente o algoritmo local de legendas 100% gratuito.',
  },

  [Provider.OPENROUTER]: {
    key: Provider.OPENROUTER,
    title: 'Obter Chave da API OpenRouter',
    subtitle: 'OpenRouter — Acesso unificado a múltiplos modelos de IA (DeepSeek, Claude, Llama 3)',
    colorGradient: 'linear-gradient(135deg, #6366f1, #a855f7)',
    accentColor: '#6366f1',
    externalUrl: 'https://openrouter.ai/settings/keys',
    externalUrlLabel: 'Abrir OpenRouter Keys',
    steps: [
      {
        number: 1,
        title: 'Acesse o OpenRouter',
        desc: 'Abra a seção de chaves de API nas configurações do OpenRouter:',
        link: { url: 'https://openrouter.ai/settings/keys', label: 'openrouter.ai/settings/keys' },
      },
      {
        number: 2,
        title: 'Gere um novo token',
        desc: 'Clique no botão "Create Key". Você pode definir um limite de crédito de segurança opcional.',
      },
      {
        number: 3,
        title: 'Copie sua chave de API',
        desc: 'Copie o token resultante que começa com:',
        code: 'sk-or-v1-...',
      },
      {
        number: 4,
        title: 'Configure no Short-IA',
        desc: 'Cole no campo "OpenRouter API Key" e clique em "Salvar Configurações".',
      },
    ],
    note: 'O OpenRouter permite usar modelos rápidos e econômicos como Gemini 2.5 Flash Lite para metadados e posts sociais.',
  },

  [Provider.ELEVENLABS]: {
    key: Provider.ELEVENLABS,
    title: 'Obter Chave da API ElevenLabs',
    subtitle: 'ElevenLabs — Vozes sintéticas hiper-realistas e clonagem de voz',
    colorGradient: 'linear-gradient(135deg, #f59e0b, #ec4899)',
    accentColor: '#f59e0b',
    externalUrl: 'https://elevenlabs.io/app/settings/api-keys',
    externalUrlLabel: 'Abrir ElevenLabs API Keys',
    steps: [
      {
        number: 1,
        title: 'Abra o ElevenLabs',
        desc: 'Faça login na plataforma ElevenLabs e vá para as configurações de API:',
        link: {
          url: 'https://elevenlabs.io/app/settings/api-keys',
          label: 'elevenlabs.io/app/settings/api-keys',
        },
      },
      {
        number: 2,
        title: 'Copie ou crie sua chave',
        desc: 'Clique no ícone de olho para revelar sua chave de API ou gere uma nova.',
      },
      {
        number: 3,
        title: 'Cole no Short-IA',
        desc: 'Insira a chave no campo "ElevenLabs API Key" nas configurações.',
      },
    ],
    note: 'O ElevenLabs oferece uma cota gratuita mensal de 10.000 caracteres para locuções.',
  },

  [Provider.PEXELS]: {
    key: Provider.PEXELS,
    title: 'Obter Chave da API Pexels',
    subtitle: 'Pexels — Vídeos e fotos de stock em vertical HD de alta qualidade grátis',
    colorGradient: 'linear-gradient(135deg, #059669, #10b981)',
    accentColor: '#059669',
    externalUrl: 'https://www.pexels.com/api/',
    externalUrlLabel: 'Abrir Pexels API',
    steps: [
      {
        number: 1,
        title: 'Acesse o portal da API Pexels',
        desc: 'Abra a página oficial de desenvolvedores do Pexels:',
        link: { url: 'https://www.pexels.com/api/', label: 'pexels.com/api' },
      },
      {
        number: 2,
        title: 'Faça login ou crie uma conta gratuita',
        desc: 'Crie uma conta no Pexels (100% gratuita, sem cartão de crédito).',
      },
      {
        number: 3,
        title: 'Solicite sua chave de API',
        desc: 'Clique em "Your API Key" ou "Get Started". Preencha uma breve descrição do projeto. A aprovação é imediata.',
      },
      {
        number: 4,
        title: 'Copie a chave de 56 caracteres',
        desc: 'Copie o token atribuído e cole no campo "Pexels API Key".',
      },
    ],
    note: 'O Pexels oferece 20.000 solicitações por mês gratuitamente para seus vídeos.',
  },

  [Provider.PIXABAY]: {
    key: Provider.PIXABAY,
    title: 'Obter Chave da API Pixabay',
    subtitle: 'Pixabay — Multimídia de stock livre de direitos (Vídeos e Fotos HD)',
    colorGradient: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    accentColor: '#0284c7',
    externalUrl: 'https://pixabay.com/api/docs/',
    externalUrlLabel: 'Abrir Pixabay API Docs',
    steps: [
      {
        number: 1,
        title: 'Faça login no Pixabay',
        desc: 'Abra a documentação da API do Pixabay com sua conta conectada:',
        link: { url: 'https://pixabay.com/api/docs/', label: 'pixabay.com/api/docs' },
      },
      {
        number: 2,
        title: 'Localize o quadro VERDE na tabela de parâmetros',
        desc: 'O Pixabay gera sua chave dinamicamente na seção "Parameters" em um quadro verde junto ao texto "Your API key:".',
        code: 'Your API key: 56841156-bb162658c31297a1acdb16932',
      },
      {
        number: 3,
        title: 'Copie a chave e cole no app',
        desc: 'Copie o token do quadro verde e cole no campo "Pixabay API Key".',
      },
    ],
    note: '💡 Nota: O Pixabay não exige criar app ou aprovação de projeto. Sua chave pessoal fica visível enquanto a sessão estiver aberta.',
  },

  [Provider.UNSPLASH]: {
    key: Provider.UNSPLASH,
    title: 'Obter Chave da API Unsplash',
    subtitle: 'Unsplash Developers — Fotografias verticais profissionais em ultra-HD',
    colorGradient: 'linear-gradient(135deg, #000000, #4b5563)',
    accentColor: '#9ca3af',
    externalUrl: 'https://unsplash.com/developers',
    externalUrlLabel: 'Abrir Unsplash Developers',
    steps: [
      {
        number: 1,
        title: 'Abra o Unsplash Developers',
        desc: 'Acesse o console de desenvolvedores do Unsplash:',
        link: { url: 'https://unsplash.com/developers', label: 'unsplash.com/developers' },
      },
      {
        number: 2,
        title: 'Crie uma nova aplicação',
        desc: 'Faça login e clique em "New Application". Aceite os termos de licença.',
      },
      {
        number: 3,
        title: 'Copie a Access Key',
        desc: 'Na seção "Keys", copie a chave indicada como "Access Key".',
      },
      {
        number: 4,
        title: 'Configure no Short-IA',
        desc: 'Cole no campo "Unsplash API Key" e clique em "Salvar Configurações".',
      },
    ],
    note: 'O Unsplash oferece 50 requisições/hora em modo Demo e até 5.000/hora em produção sem custo.',
  },

  [Provider.FREESOUND]: {
    key: Provider.FREESOUND,
    title: 'Obter Chave da API Freesound',
    subtitle: 'Freesound.org — Download dinâmico de música de fundo (BGM) conforme o tom',
    colorGradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
    accentColor: '#d97706',
    externalUrl: 'https://freesound.org/apiv2/apply',
    externalUrlLabel: 'Abrir Formulário Freesound API',
    steps: [
      {
        number: 1,
        title: 'Cadastre-se no Freesound',
        desc: 'Crie uma conta gratuita no Freesound.org e faça login.',
      },
      {
        number: 2,
        title: 'Abra o formulário de API',
        desc: 'Acesse o formulário de solicitação de credenciais:',
        link: { url: 'https://freesound.org/apiv2/apply', label: 'freesound.org/apiv2/apply' },
      },
      {
        number: 3,
        title: 'Preencha a solicitação',
        desc: 'Insira o nome da aplicação (ex: "Short-IA BGM") e aceite os termos.',
      },
      {
        number: 4,
        title: 'Copie o Client Secret / API Key',
        desc: 'Copie a chave atribuída e cole no campo "Freesound API Key".',
      },
    ],
    note: 'Com o Freesound ativo, o Short-IA buscará automaticamente faixas instrumentais ideais para o tom do seu vídeo.',
  },

  [Provider.JAMENDO]: {
    key: Provider.JAMENDO,
    title: 'Obter Jamendo Client ID',
    subtitle: 'Jamendo Developer Portal — Acesso a mais de 500.000 músicas e faixas BGM completas',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    externalUrl: 'https://developer.jamendo.com/v3.0',
    externalUrlLabel: 'Abrir Jamendo Developer Portal',
    steps: [
      {
        number: 1,
        title: 'Crie uma conta no Jamendo',
        desc: 'Acesse o Jamendo e registre-se como usuário ou desenvolvedor.',
      },
      {
        number: 2,
        title: 'Crie uma aplicação de API',
        desc: 'Vá até a seção "My Apps" no portal de desenvolvedores do Jamendo e crie uma nova aplicação.',
        link: { url: 'https://developer.jamendo.com/v3.0', label: 'developer.jamendo.com' },
      },
      {
        number: 3,
        title: 'Copie o Client ID',
        desc: 'Copie o identificador Client ID gerado para sua aplicação.',
      },
      {
        number: 4,
        title: 'Cole no Short-IA',
        desc: 'Cole seu Client ID no campo correspondente em Provedores e salve as alterações.',
      },
    ],
    note: 'O Short-IA inclui uma chave pública padrão para o Jamendo, mas você pode configurar seu próprio Client ID para maiores limites de consulta.',
  },

  youtube: {
    key: 'youtube',
    title: 'Configurar YouTube OAuth 2.0',
    subtitle: 'Google Cloud Console — Publicação direta de vídeos no YouTube Shorts',
    colorGradient: 'linear-gradient(135deg, #e11d48, #fb7185)',
    accentColor: '#fb7185',
    externalUrl: 'https://console.cloud.google.com/apis/credentials',
    externalUrlLabel: 'Abrir Google Cloud Credentials',
    steps: [
      {
        number: 1,
        title: 'Crie um projeto no Google Cloud',
        desc: 'Abra o Google Cloud Console e crie um novo projeto (ex: "Short-IA Publisher").',
        link: {
          url: 'https://console.cloud.google.com/apis/credentials',
          label: 'console.cloud.google.com',
        },
      },
      {
        number: 2,
        title: 'Ative a YouTube Data API v3',
        desc: 'Vá para "Biblioteca de APIs", procure por "YouTube Data API v3" e clique em "Ativar".',
      },
      {
        number: 3,
        title: 'Configure a tela de consentimento OAuth',
        desc: 'Em "Tela de consentimento OAuth", selecione "Externo", adicione seu e-mail e adicione o escopo https://www.googleapis.com/auth/youtube.upload.',
      },
      {
        number: 4,
        title: 'Crie credenciais de ID do cliente OAuth',
        desc: 'Em "Credenciais" -> "Criar credenciais" -> "ID do cliente OAuth". Tipo: Aplicativo da Web.',
      },
      {
        number: 5,
        title: 'Adicione a URI de Redirecionamento Autorizada',
        desc: 'Em "URIs de redirecionamento autorizados", insira exatamente:',
        code: 'http://localhost:3030/api/publish/youtube/callback',
      },
      {
        number: 6,
        title: 'Copie Client ID e Client Secret',
        desc: 'Copie o Client ID e Client Secret para as configurações do Short-IA, salve e clique em "Conectar Canal com OAuth".',
      },
    ],
    note: 'O callback do OAuth requer que o backend do Short-IA esteja rodando em localhost:3030.',
  },

  [Provider.GOOGLE_FLOW]: {
    key: Provider.GOOGLE_FLOW,
    title: 'Instalar Short-IA Web Bridge (Extensão)',
    subtitle:
      'Extensão Manifest V3 — Geração gratuita de imagens (Google Flow) e textos (ChatGPT / Gemini)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #a855f7)',
    accentColor: '#06b6d4',
    externalUrl: 'https://labs.google/fx/tools/flow',
    externalUrlLabel: 'Abrir Google Flow',
    steps: [
      {
        number: 1,
        title: 'Baixe e extraia a extensão',
        desc: 'Baixe o arquivo ZIP da extensão nas Configurações e descompacte-o em uma pasta no seu computador.',
      },
      {
        number: 2,
        title: 'Abra a página de extensões do Chrome',
        desc: 'Na barra de endereços do Chrome digite e pressione Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Ative o Modo de Desenvolvedor',
        desc: 'No canto superior direito da página de extensões, ative a chave "Modo de desenvolvedor".',
      },
      {
        number: 4,
        title: 'Carregue a pasta da extensão',
        desc: 'Clique em "Carregar sem compactação" e selecione a pasta da extensão descompactada.',
      },
      {
        number: 5,
        title: 'Acesse o Google Labs Flow',
        desc: 'Abra o Google Flow em uma aba. O widget roxo "Short-IA Bridge" aparecerá no canto inferior direito.',
        link: { url: 'https://labs.google/fx/tools/flow', label: 'labs.google/fx/tools/flow' },
      },
    ],
    note: 'Mantenha a aba do Google Flow aberta enquanto executa pipelines no modo Híbrido ou Flow Bridge.',
    actionText: 'Verificar conexão',
  },

  [Provider.CHATGPT_WEB]: {
    key: Provider.CHATGPT_WEB,
    title: 'Usar ChatGPT Web Grátis (Extensão)',
    subtitle:
      'Extensão Manifest V3 — Geração ilimitada de roteiros e ideias no chatgpt.com sem chave de API',
    colorGradient: 'linear-gradient(135deg, #10a37f, #06b6d4)',
    accentColor: '#10a37f',
    externalUrl: 'https://chatgpt.com',
    externalUrlLabel: 'Abrir ChatGPT Web',
    steps: [
      {
        number: 1,
        title: 'Baixe e extraia a extensão',
        desc: 'Baixe o arquivo ZIP da extensão nas Configurações e descompacte-o em uma pasta no seu computador.',
      },
      {
        number: 2,
        title: 'Abra a página de extensões do Chrome',
        desc: 'Na barra de endereços do Chrome digite e pressione Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Ative o Modo de Desenvolvedor',
        desc: 'No canto superior direito da página de extensões, ative a chave "Modo de desenvolvedor".',
      },
      {
        number: 4,
        title: 'Carregue a pasta da extensão',
        desc: 'Clique em "Carregar sem compactação" e selecione a pasta da extensão descompactada.',
      },
      {
        number: 5,
        title: 'Abra o ChatGPT Web no seu navegador',
        desc: 'Acesse chatgpt.com e faça login. O widget flutuante "Short-IA ChatGPT Bridge" aparecerá com ponto verde.',
        link: { url: 'https://chatgpt.com', label: 'chatgpt.com' },
      },
    ],
    note: 'Mantenha a aba do chatgpt.com aberta enquanto seus roteiros e ideias são gerados.',
  },

  [Provider.GEMINI_WEB]: {
    key: Provider.GEMINI_WEB,
    title: 'Usar Gemini Web Grátis (Extensão)',
    subtitle:
      'Extensão Manifest V3 — Geração ilimitada de roteiros e ideias no gemini.google.com sem chave de API',
    colorGradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    accentColor: '#3b82f6',
    externalUrl: 'https://gemini.google.com/app',
    externalUrlLabel: 'Abrir Gemini Web',
    steps: [
      {
        number: 1,
        title: 'Baixe e extraia a extensão',
        desc: 'Baixe o arquivo ZIP da extensão nas Configurações e descompacte-o em uma pasta no seu computador.',
      },
      {
        number: 2,
        title: 'Abra a página de extensões do Chrome',
        desc: 'Na barra de endereços do Chrome digite e pressione Enter:',
        code: 'chrome://extensions',
      },
      {
        number: 3,
        title: 'Ative o Modo de Desenvolvedor',
        desc: 'No canto superior direito da página de extensões, ative a chave "Modo de desenvolvedor".',
      },
      {
        number: 4,
        title: 'Carregue a pasta da extensão',
        desc: 'Clique em "Carregar sem compactação" e selecione a pasta da extensão descompactada.',
      },
      {
        number: 5,
        title: 'Abra o Gemini Web no seu navegador',
        desc: 'Acesse gemini.google.com/app e faça login com sua conta Google. O widget flutuante "Short-IA Gemini Bridge" aparecerá.',
        link: { url: 'https://gemini.google.com/app', label: 'gemini.google.com/app' },
      },
    ],
    note: 'Mantenha a aba do gemini.google.com/app aberta no seu navegador durante a geração.',
  },

  llm: {
    key: 'llm',
    title: 'Guia de Provedores LLM (Roteirização)',
    subtitle: 'Modelos de linguagem disponíveis para criar roteiros e copys sociais',
    colorGradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
    accentColor: '#8b5cf6',
    steps: [
      {
        number: 1,
        title: 'Google Gemini (Recomendado)',
        desc: 'Usa Gemini 2.5 Flash. Ultra-rápido, excelente qualidade em múltiplos idiomas e suporte ao Google Search Grounding para fatos em tempo real.',
      },
      {
        number: 2,
        title: 'OpenAI (ChatGPT)',
        desc: 'Usa GPT-4o / GPT-4o-mini. Ideal para roteiros com ganchos virais estruturados e dinâmicos.',
      },
      {
        number: 3,
        title: 'OpenRouter',
        desc: 'Permite roteamento para modelos como DeepSeek-R1, Claude 3.5 Sonnet e Llama 3 com preços flexíveis.',
      },
    ],
    note: 'Você pode alterar o provedor ativo a qualquer momento nas configurações ou na criação de vídeos.',
  },

  tts: {
    key: 'tts',
    title: 'Guia de Provedores TTS (Locução de Voz)',
    subtitle: 'Motores de síntesis de voz com modulação emocional',
    colorGradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
    accentColor: '#ec4899',
    steps: [
      {
        number: 1,
        title: 'Google Gemini Live TTS (Recomendado)',
        desc: 'Sintetizador em tempo real com 5 vozes nativas (Puck, Charon, Kore, Fenrir, Aoede), controle de sotaque e instruções emocionais em linguagem natural.',
      },
      {
        number: 2,
        title: 'ElevenLabs',
        desc: 'Vozes sintéticas hiper-realistas de padrão profissional. Suporta clonagem de voz e seleção por ID.',
      },
      {
        number: 3,
        title: 'OpenAI Speech',
        desc: 'Vozes límpidas e neutras como Alloy, Echo, Fable, Onyx, Nova e Shimmer.',
      },
    ],
    note: 'Você pode ouvir uma prévia de qualquer voz pelo botão Preview no formulário de criação.',
  },

  image: {
    key: 'image',
    title: 'Guia de Provedores B-Roll e Multimídia',
    subtitle: 'Opções visuais por cena (IA + Stock Livre de Direitos)',
    colorGradient: 'linear-gradient(135deg, #06b6d4, #10b981)',
    accentColor: '#06b6d4',
    steps: [
      {
        number: 1,
        title: 'Modo Híbrido (Recomendado)',
        desc: 'Classifica cada cena com IA. Usa imagens geradas para conceitos abstratos/fantasia e vídeos verticais de stock para o mundo real.',
      },
      {
        number: 2,
        title: 'Google Flow Bridge (Grátis)',
        desc: 'Gera imagens IA usando os modelos do Google na web via extensão do Chrome 100% grátis.',
      },
      {
        number: 3,
        title: 'Stock (Pexels / Pixabay / Coverr / NASA / Unsplash)',
        desc: 'Busca clipes de vídeo e fotos em alta definição em bibliotecas livres de copyright.',
      },
    ],
    note: 'Se um provedor falhar, o pipeline avança automaticamente para o próximo provedor da cadeia.',
  },

  [Provider.HYBRID]: {
    key: Provider.HYBRID,
    title: 'Modo Híbrido Inteligente (IA + Stock Multimodal)',
    subtitle:
      'Classificação automática por cena e roteamento inteligente de 7 provedores de vídeo e imagens',
    colorGradient: 'linear-gradient(135deg, #a855f7, #06b6d4)',
    accentColor: '#a855f7',
    steps: [
      {
        number: 1,
        title: 'Classificação Inteligente por Cena (Gemini LLM)',
        desc: 'Cada cena do roteiro é analisada pelo modelo de IA e classificada em 3 categorias: AI (fantasia/abstrato), NASA (espaço/astronomia) ou STOCK (mundo físico real).',
      },
      {
        number: 2,
        title: 'Roteamento Especializado por Natureza da Cena',
        desc: '🌌 Espaço / Astronomia → NASA Library API (vídeos/fotos de cosmos e foguetes).\n🎨 Fantasia / Abstrato → Google Flow Bridge (Chrome Ext) → Gemini API.\n📽️ Mundo Real → Pexels Stock → Pixabay (Vídeos/Fotos) → Coverr HD → Unsplash.',
      },
      {
        number: 3,
        title: 'Controle Anti-Repetição e Ritmo Dinámico',
        desc: 'O algoritmo monitora o histórico de geração. Ao detectar 2 imagens estáticas consecutivas, força automaticamente a busca de vídeo real para garantir ritmo e movimento ativo no vídeo final.',
      },
    ],
    note: '💡 O Modo Híbrido é a opção recomendada porque une a criatividade gerativa da IA para conceitos impossíveis com a nitidez fotorrealista do stock profissional.',
  },
};

export function getHelpGuides(lang: AppLanguage | string): Record<string, HelpGuide> {
  if (lang === AppLanguage.ENGLISH) {
    return HELP_GUIDES_EN;
  }

  if (lang === AppLanguage.PORTUGUESE) {
    return HELP_GUIDES_PT;
  }

  return HELP_GUIDES_ES;
}
