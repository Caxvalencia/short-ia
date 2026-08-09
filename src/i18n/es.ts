export const ES_TRANSLATIONS = {
  coverr: {
    noVideosFound: 'No se encontraron videos en Coverr para "{query}"',
    invalidUrl: 'URL de video inválida en respuesta de Coverr',
    downloaded: '[CoverrService] [Job:{jobId}] Video Coverr descargado para escena {sceneId}',
    error: '[CoverrService] [Job:{jobId}] Error al consultar Coverr: {error}',
  },
  pexels: {
    searching: '[PexelsService] [Job:{jobId}] Buscando B-Roll en Pexels para: "{query}"',
    downloaded: '[PexelsService] [Job:{jobId}] B-Roll Pexels descargado para escena {sceneId}',
    error:
      '[PexelsService] [Job:{jobId}] Error al consultar Pexels: {error}. Probando Pixabay/Picsum.',
    pixabayFallbackFailed:
      '[PexelsService] [Job:{jobId}] Pixabay fallback falló: {error}. Intentando Coverr.',
    coverrFallbackFailed:
      '[PexelsService] [Job:{jobId}] Coverr fallback falló: {error}. Intentando NASA.',
    nasaFallbackFailed:
      '[PexelsService] [Job:{jobId}] NASA fallback falló: {error}. Usando fallback final Picsum.',
  },
  pixabay: {
    searching: '[PixabayService] [Job:{jobId}] Buscando en Pixabay para: "{query}"',
    downloaded: '[PixabayService] [Job:{jobId}] B-Roll Pixabay descargado para escena {sceneId}',
    error: '[PixabayService] [Job:{jobId}] Error al consultar Pixabay: {error}',
    noApiKey: 'PIXABAY_API_KEY no configurada en el sistema',
  },
  unsplash: {
    searching: '[UnsplashService] [Job:{jobId}] Buscando imagen en Unsplash para: "{query}"',
    downloaded: '[UnsplashService] [Job:{jobId}] Imagen Unsplash descargada para escena {sceneId}',
    error: '[UnsplashService] [Job:{jobId}] Error al consultar Unsplash: {error}',
    noApiKey: 'UNSPLASH_API_KEY no configurada en el sistema',
  },
  freesound: {
    searching: '[FreesoundService] Buscando música BGM para tags: "{tags}"',
    downloaded: '[FreesoundService] Audio BGM descargado: {path}',
    error: '[FreesoundService] Error al consultar Freesound: {error}',
  },
  geminiImage: {
    generating: '[GeminiImage] Generando imagen con modelo "{model}" para escena {sceneId}...',
    success: '[GeminiImage] Imagen IA generada exitosamente: {path}',
    generatedSuccess: '[GeminiImageService] [Job:{jobId}] Imagen generada con éxito: {path}',
    invalidImage: 'La respuesta del SDK de Gemini no incluyó una imagen válida en formato base64',
    noApiKey: 'GEMINI_API_KEY no configurada para GeminiImageService',
    error: '[GeminiImage] Error al generar imagen con Gemini: {error}',
    errorFallback:
      '[GeminiImageService] [Job:{jobId}] Error generando imagen con Gemini SDK: {error}. Usando fallback stock.',
  },
  geminiTts: {
    generating:
      '[GeminiTTS] Sintetizando audio con modelo "{model}" y voz "{voice}" para escena {sceneId}...',
    success: '[GeminiTTS] Audio generado exitosamente ({duration}s): {path}',
    noApiKey: 'GEMINI_API_KEY no está configurada o es inválida para generar audio.',
    error: '[GeminiTTS] Error al sintetizar voz con Gemini: {error}',
  },
  gemini: {
    generatingScript: '[Gemini] Generando guión para el tema: "{topic}"',
    scriptGenerated: '[Gemini] Guión generado exitosamente con {count} escenas',
    invalidJson: '[Gemini] Estructura JSON inválida recibida del modelo',
    noApiKey: 'GEMINI_API_KEY no configurada para GeminiService',
  },
  hybridImage: {
    modeImage: '[HybridImage] Generando imagen IA con Gemini para escena {sceneId}...',
    modeStock: '[HybridImage] Buscando video/imagen de stock en Pexels para escena {sceneId}...',
  },
  nasa: {
    searching: '[NasaService] [Job:{jobId}] Buscando imágenes de la NASA para: "{query}"',
    downloaded: '[NasaService] [Job:{jobId}] Imagen NASA descargada para escena {sceneId}',
    imageFound: '[NasaService] [Job:{jobId}] Imagen NASA encontrada para escena {sceneId}',
    noMediaFound: 'Sin archivos multimedia descargables en resultados NASA para "{query}"',
    error: '[NasaService] [Job:{jobId}] Error al consultar la NASA: {error}',
  },
  openai: {
    generatingScript: '[OpenAI] Generando guión para: "{topic}" con modelo {model}',
    scriptGenerated: '[OpenAI] Guión generado exitosamente con {count} escenas',
    noApiKey: 'OPENAI_API_KEY no configurada en el sistema',
  },
  openaiTts: {
    generating:
      '[OpenAITTS] Generando audio con modelo "{model}" y voz "{voice}" para escena {sceneId}...',
    success: '[OpenAITTS] Audio generado exitosamente: {path}',
    noApiKey: 'OPENAI_API_KEY no está configurada o es inválida para generar audio con OpenAI TTS.',
  },
  elevenlabs: {
    generating:
      '[ElevenLabs] Generando voz con voice_id "{voiceId}" y modelo "{modelId}" para escena {sceneId}...',
    success: '[ElevenLabs] Audio guardado exitosamente: {path}',
    noApiKey: 'ELEVENLABS_API_KEY no está configurada para generar audio con ElevenLabs.',
  },
  openrouter: {
    generatingScript: '[OpenRouter] Generando guión para: "{topic}" usando modelo {model}',
    scriptGenerated: '[OpenRouter] Guión generado exitosamente con {count} escenas',
    noApiKey: 'OPEN_ROUTER_API_KEY no configurada en el sistema',
  },
  whisper: {
    transcribing: '[WhisperService] [Job:{jobId}] Usando OpenAI Whisper API para escena {sceneId}',
    heuristicFallback:
      '[WhisperService] [Job:{jobId}] Clave de OpenAI no configurada o inválida. Usando Alineación Heurística Proporcional.',
  },
  flowBridge: {
    unknownTask: '[FlowBridge] ACK recibido para tarea desconocida o expirada: {taskId}',
    connected: '[FlowBridge] Extensión Google Flow conectada exitosamente',
    taskTimeout: '[FlowBridge] Tiempo de espera agotado para la tarea {taskId}',
  },
  verifier: {
    success: '¡Conexión exitosa! La API Key de {provider} funciona correctamente.',
    noKey: 'Por favor ingresa una API Key para {provider} antes de probar.',
    unsupported: 'Proveedor no soportado: {provider}',
    invalidKey:
      'La clave API Key de {provider} es incorrecta o no tiene permisos. Revisa que esté bien copiada.',
    quotaExhausted:
      'La cuenta de {provider} ha alcanzado su límite de cuotas o no tiene saldo disponible.',
    networkError:
      'No se pudo conectar con los servidores de {provider}. Revisa tu conexión a internet.',
    genericRejected: 'La clave fue rechazada por el servidor del proveedor.',
    errorPrefix: 'Error en {provider}: {error}',
  },
  pipeline: {
    step1Start: '[PASO-1] Generando guión narrativo...',
    step2Start: '[PASO-2] Sintetizando voz y audio...',
    step3Start: '[PASO-3] Generando subtítulos animados...',
    step4Start: '[PASO-4] Obteniendo material B-Roll (videos/fotos)...',
    step5Start: '[PASO-5] Ensamblando secuencias y clips...',
    step6Start: '[PASO-6] Renderizado final y masterización...',
    stepSuccess: 'Paso {step} completado exitosamente ✓',
    stepFailed: 'Paso {step} FALLIDO: {error}',
    stepError: '[Paso {step} - {name}] {error}',
    step2SceneDuration: '[Escena {sceneId}] Duración planeada: {plan}s | Duración real: {real}s',
    step2VoiceCadence:
      '[Escena {sceneId}] Cadencia de voz dentro del rango esperado (+{diff}s). Duración ajustada a {duration}s',
    step2VideoDuration:
      'Paso 2 completado exitosamente ✓. Nueva duración total del video: {duration}s',
    step4MissingAudio:
      'Faltan datos de audio para la escena {sceneId}. Por favor verifica el paso 2.',
    step4SubtitlesExist:
      '[Escena {sceneId}] Subtítulos ya existen en {path}. Saltando transcripción.',
    step4SubtitlesOutdated:
      '[Escena {sceneId}] Los subtítulos anteriores contenían etiquetas entre corchetes desactualizadas. Regenerando subtítulos limpios...',
    step4ConsolidatedSrt: 'Archivo SRT consolidado guardado en: {path}',
    step4ConsolidatedAss: 'Archivo ASS consolidado guardado en: {path}',
    step5MissingBroll:
      'Falta el archivo de B-Roll en la escena {sceneId}. Por favor verifica el paso 3.',
    step5FormattingClip: '[Escena {sceneId}] Formateando clip: {filename}',
    step5ClipPreprocessed:
      '[Escena {sceneId}] Clip ya preprocesado en {path}. Saltando preprocesamiento.',
    renderSuccess: '¡RENDER FINALIZADO EXITOSAMENTE! Video guardado en: {finalVideoPath}',
    cleanupTemp: 'Limpiando archivos temporales del Job...',
    skipCleanup:
      'Omitiendo la limpieza de archivos temporales (CLEANUP_ON_COMPLETE=false) para permitir edición futura.',
  },
  electron: {
    menu: {
      about: 'Acerca de {appName}',
      hide: 'Ocultar',
      hideOthers: 'Ocultar otros',
      unhide: 'Mostrar todo',
      quit: 'Salir',
      edit: 'Edición',
      undo: 'Deshacer',
      redo: 'Rehacer',
      cut: 'Cortar',
      copy: 'Copiar',
      paste: 'Pegar',
      selectAll: 'Seleccionar todo',
      view: 'Ver',
      reload: 'Recargar',
      forceReload: 'Forzar recarga',
      devTools: 'Herramientas de desarrollo',
      resetZoom: 'Tamaño original',
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      fullScreen: 'Pantalla completa',
      window: 'Ventana',
      minimize: 'Minimizar',
      zoom: 'Zoom',
      bringToFront: 'Traer todo al frente',
      help: 'Ayuda',
      aboutApp: 'Acerca de {appName}',
    },
    dialogs: {
      aboutDetail:
        'Plataforma para la generación automatizada de videos cortos con inteligencia artificial.',
      selectOutputFolder: 'Seleccionar carpeta de salida para videos',
    },
  },
};
