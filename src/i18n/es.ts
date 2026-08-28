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
    generatingScript:
      '[Gemini] Iniciando generación de guión para el tema: "{topic}" usando modelo {model}',
    scriptGenerated: '[Gemini] Guión generado exitosamente con {count} escenas',
    invalidJson: '[Gemini] Estructura JSON inválida recibida del modelo',
    noApiKey: 'GEMINI_API_KEY no está configurada',
  },
  llmFactory: {
    usingProvider: '[LLMFactory] Usando proveedor LLM: {provider}{model}',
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
    scriptGenerated: '[OpenAI] Guión generado: {count} escenas',
    emptyResponse: '[OpenAI] Respuesta vacía del modelo',
    invalidScript: '[OpenAI] Guión inválido: {errors}',
    noApiKey: 'OPENAI_API_KEY no está configurada',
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
    scriptGenerated: '[OpenRouter] Guión generado: {count} escenas',
    emptyResponse: '[OpenRouter] Respuesta vacía del modelo',
    invalidScript: '[OpenRouter] Guión inválido: {errors}',
    noApiKey: 'OPEN_ROUTER_API_KEY no está configurada',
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
    pipelineStart: '=== Iniciando pipeline para job: {jobId} ===',
    pipelineTopic: 'Tema: "{topic}"',
    step1DoneScenes: '✓ Paso 1 completado — {count} escenas generadas',
    autoModeResume: 'Modo automático activo: Reanudando automáticamente con los pasos 2 al 6...',
    pipelinePausedStep1: 'Pipeline pausado en step1_done — esperando confirmación del usuario.',
    pipelineFailedStep1: 'Pipeline fallido en Paso 1: {error}',
    pipelineResumeStep2: '=== Reanudando pipeline desde Paso 2 para job: {jobId} ===',
    step2AudioValidated: '✓ Paso 2 completado — Audio TTS generado y duraciones validadas',
    step3BrollAcquired: '✓ Paso 3 completado — Recursos B-Roll adquiridos',
    step4SubtitlesDone: '✓ Paso 4 completado — Subtítulos generados con timestamps',
    step5PreprocessDone: '✓ Paso 5 completado — Clips de B-Roll redimensionados y ajustados',
    pipelineSuccess: '=== Pipeline completado con éxito para job: {jobId} ===',
    finalVideoExported: 'Video final exportado en: {path}',
    pipelineFailed: 'Pipeline fallido: {error}',
    step1GeneratedSummary: 'Guión generado: {scenes} escenas, {duration}s de duración total',
    step1GeneratingDeliverables:
      'Generando entregables de redes sociales (YouTube, TikTok, Instagram, Facebook)...',
    step1DeliverablesError: 'Error no crítico al generar entregables: {error}',
    step2AudioCached:
      '[Escena {sceneId}] Audio ya generado previamente en {path}. Saltando generación.',
    step6Phase1: 'Fase 1/3: Ensamblando pistas de audio y video por escena...',
    step6MissingResources:
      'Faltan recursos visuales o de audio en escena {sceneId} para el render.',
    step6Phase2: 'Fase 2/3: Concatenando escenas individuales...',
    step6CleanVideoCopied: 'Video limpio base copiado a: {path}',
    step6Phase3:
      'Fase 3/3: Quemando subtítulos dinámicos (ASS) y mezclando música de fondo en el video final...',
    step6AssNotFound: 'No se encontró el archivo de subtítulos consolidados en: {path}',
    step6BgmSkipped: 'BGM omitida (modo={mode}).',
    step2SceneDuration: '[Escena {sceneId}] Duración planeada: {plan}s | Duración real: {real}s',
    step2VoiceCadence:
      '[Escena {sceneId}] Cadencia de voz dentro del rango esperado (+{diff}s). Duración ajustada a {duration}s',
    step2VideoDuration:
      'Paso 2 completado exitosamente ✓. Nueva duración total del video: {duration}s',
    step3BrollExists:
      '[Escena {sceneId}{indexSuffix}] B-Roll ya existe en {path}. Saltando adquisición.',
    step3LibraryFound:
      '[Escena {sceneId}{indexSuffix}] [Librería] Encontrado recurso B-Roll coincidente: {path}.',
    step3LibraryCopied:
      '[Escena {sceneId}{indexSuffix}] [Librería] Copiado clip de librería a: {path}',
    step3SearchingBroll: '[Escena {sceneId}{indexSuffix}] Buscando B-Roll para: "{desc}..."',
    step3LibrarySaved:
      '[Escena {sceneId}{indexSuffix}] [Librería] Registrado nuevo B-Roll en la biblioteca.',
    step3LibrarySaveError:
      '[Escena {sceneId}{indexSuffix}] [Librería] No se pudo guardar el B-Roll en la biblioteca: {error}',
    step3ResourceAcquired: '[Escena {sceneId}] Recurso visual adquirido: ({type}) en {path}',
    step3FailedTitle: '[Paso 3 - Adquisición de B-Roll] {error}',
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
    step5PreprocessingMultiTakes:
      '[Escena {sceneId}] Preprocesando {count} tomas visuales múltiples (duración total audio: {duration}s)...',
    step5MissingBrollTake:
      'Falta el archivo de B-Roll en la toma {takeIndex} de la escena {sceneId}.',
    step5FormattingTake:
      '[Escena {sceneId} - Toma {takeIndex}/{totalTakes}] Formateando clip ({type}, {duration}s): {filename}',
    step5ConcatenatingTakes: '[Escena {sceneId}] Concatenando {count} tomas en clip de escena...',
    step5FormattingClip: '[Escena {sceneId}] Formateando clip: {filename}',
    step5ClipPreprocessed:
      '[Escena {sceneId}] Clip ya preprocesado en {path}. Saltando preprocesamiento.',
    renderSuccess: '¡RENDER FINALIZADO EXITOSAMENTE! Video guardado en: {finalVideoPath}',
    cleanupTemp: 'Limpiando archivos temporales del Job...',
    skipCleanup:
      'Omitiendo la limpieza de archivos temporales (CLEANUP_ON_COMPLETE=false) para permitir edición futura.',
  },
  webSearch: {
    searching: '[Búsqueda Web] 🌐 Fase 1: Investigando en Google sobre el tema: "{topic}"...',
    resultsFound:
      '[Búsqueda Web] ✓ {count} fuentes encontradas. Contexto enriquecido para el guión.',
    fallback:
      '[Búsqueda Web] Sin resultados suficientes en búsqueda web. Procediendo con conocimiento base del LLM.',
  },
  ffmpeg: {
    usingPath: '[FFmpegService] Usando ffmpeg desde FFMPEG_PATH: {path}',
    preprocessingClip: '[FFMpegService] [Job:{jobId}] Preprocesando clip visual {type}: {filename}',
    params:
      '[FFMpegService] [Job:{jobId}] Parámetros: duracion={duration}s, resolucion={width}x{height}, fps={fps}',
    kenBurnsVariant:
      '[FFMpegService] [Job:{jobId}] Ken Burns variante {variant} — frames: {frames}',
    videoSlowdownSetpts:
      '[FFMpegService] [Job:{jobId}] Video original dura {sourceDuration}s < escena de {targetDuration}s. Aplicando ralentización de {ptsFactor}x (setpts) para abarcar toda la escena.',
    videoSlowdownLoop:
      '[FFMpegService] [Job:{jobId}] Video original dura {sourceDuration}s << escena de {targetDuration}s. Aplicando ralentización de 2.0x (setpts) + bucle (-stream_loop).',
    zoomCut: '[FFMpegService] [Job:{jobId}] Aplicando Zoom Cut a los 1.5s para escena {sceneId}',
    doubleZoomCut:
      '[FFMpegService] [Job:{jobId}] Aplicando Double Zoom Cut a los 1s y 2.5s para escena {sceneId}',
    slowZoomIn:
      '[FFMpegService] [Job:{jobId}] Aplicando Slow Zoom-In continuo (Ken Burns video) para escena {sceneId}',
    fixedZoom: '[FFMpegService] [Job:{jobId}] Aplicando Zoom Fijo base para escena {sceneId}',
    cmdStart: '[FFMpegService] [Job:{jobId}] Comando FFmpeg{action}: {cmdline}',
    preprocessFinished:
      '[FFMpegService] [Job:{jobId}] Preprocesamiento finalizado para: {filename}',
    preprocessError: '[FFMpegService] [Job:{jobId}] Error en FFmpeg al preprocesar clip:',
    assemblingScene:
      '[FFMpegService] [Job:{jobId}] Ensamblando video y audio para escena: {filename}',
    assembleError: '[FFMpegService] [Job:{jobId}] Error al ensamblar escena:',
    concatClips: '[FFMpegService] [Job:{jobId}] Concatenando {count} clips de video...',
    concatListCreated: '[FFMpegService] [Job:{jobId}] Creado archivo de lista concat en: {path}',
    concatFinished: '[FFMpegService] [Job:{jobId}] Concatenación finalizada en: {path}',
    concatError: '[FFMpegService] [Job:{jobId}] Error al concatenar clips:',
    burningSubtitles:
      '[FFMpegService] [Job:{jobId}] Quemando subtítulos consolidados en el video final...',
    mixingBgm:
      '[FFMpegService] [Job:{jobId}] Mezclando música de fondo (BGM): {filename} con autoducking...',
    relativeSrtPath: '[FFMpegService] [Job:{jobId}] Ruta relativa subtítulos para FFmpeg: "{path}"',
    burnFinished:
      '[FFMpegService] [Job:{jobId}] Subtítulos quemados (y mezcla de audio) exitosamente en: {path}',
    burnError: '[FFMpegService] [Job:{jobId}] Error al procesar render final:',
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
    biometrics: {
      prompt: 'Autentícate para ver o copiar la clave maestra',
      authCancelled: 'Autenticación cancelada',
    },
    youtube: {
      authSuccessTitle: '¡Autenticación con YouTube Exitosa! 🎉',
      authSuccessDesc: 'Las credenciales han sido guardadas. Ya puedes cerrar esta ventana.',
      missingCode: 'Falta el código de autorización de Google.',
      oauthError: 'Error en el intercambio de tokens OAuth: {error}',
    },
  },
  metadata: {
    generating: '[MetadataService] Generando entregables para redes usando proveedor: {provider}',
    noOpenAiKey: 'OPENAI_API_KEY no está configurada para generar metadatos de redes',
    noGeminiKey: 'GEMINI_API_KEY no está configurada para generar metadatos de redes',
    noOpenRouterKey: 'OPEN_ROUTER_API_KEY no está configurada para generar metadatos de redes',
    emptyOpenAiResponse: 'Respuesta vacía de OpenAI al generar metadatos',
    emptyGeminiResponse: 'Respuesta vacía de Gemini al generar metadatos',
    emptyOpenRouterResponse: 'Respuesta vacía de OpenRouter al generar metadatos',
  },
  ideas: {
    generating:
      '[IdeasService] Generando ideas de contenido científico usando proveedor: {provider}',
    emptyResponse: 'Respuesta vacía del modelo al generar ideas',
    invalidFormat: 'El modelo no devolvió un formato JSON válido de ideas',
  },
};
