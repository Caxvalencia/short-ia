import { ES_TRANSLATIONS } from './es';

export const EN_TRANSLATIONS: typeof ES_TRANSLATIONS = {
  coverr: {
    noVideosFound: 'No videos found on Coverr for "{query}"',
    invalidUrl: 'Invalid video URL in Coverr response',
    downloaded: '[CoverrService] [Job:{jobId}] Coverr video downloaded for scene {sceneId}',
    error: '[CoverrService] [Job:{jobId}] Error querying Coverr: {error}',
  },
  pexels: {
    searching: '[PexelsService] [Job:{jobId}] Searching B-Roll on Pexels for: "{query}"',
    downloaded: '[PexelsService] [Job:{jobId}] Pexels B-Roll downloaded for scene {sceneId}',
    error: '[PexelsService] [Job:{jobId}] Error querying Pexels: {error}. Trying Pixabay/Picsum.',
    pixabayFallbackFailed:
      '[PexelsService] [Job:{jobId}] Pixabay fallback failed: {error}. Trying Coverr.',
    coverrFallbackFailed:
      '[PexelsService] [Job:{jobId}] Coverr fallback failed: {error}. Trying NASA.',
    nasaFallbackFailed:
      '[PexelsService] [Job:{jobId}] NASA fallback failed: {error}. Using final Picsum fallback.',
  },
  pixabay: {
    searching: '[PixabayService] [Job:{jobId}] Searching on Pixabay for: "{query}"',
    downloaded: '[PixabayService] [Job:{jobId}] Pixabay B-Roll downloaded for scene {sceneId}',
    error: '[PixabayService] [Job:{jobId}] Error querying Pixabay: {error}',
    noApiKey: 'PIXABAY_API_KEY is not configured in system',
  },
  unsplash: {
    searching: '[UnsplashService] [Job:{jobId}] Searching image on Unsplash for: "{query}"',
    downloaded: '[UnsplashService] [Job:{jobId}] Unsplash image downloaded for scene {sceneId}',
    error: '[UnsplashService] [Job:{jobId}] Error querying Unsplash: {error}',
    noApiKey: 'UNSPLASH_API_KEY is not configured in system',
  },
  freesound: {
    searching: '[FreesoundService] Searching BGM music for tags: "{tags}"',
    downloaded: '[FreesoundService] BGM Audio downloaded: {path}',
    error: '[FreesoundService] Error querying Freesound: {error}',
  },
  geminiImage: {
    generating: '[GeminiImage] Generating image with model "{model}" for scene {sceneId}...',
    success: '[GeminiImage] AI Image successfully generated: {path}',
    generatedSuccess: '[GeminiImageService] [Job:{jobId}] Image successfully generated: {path}',
    invalidImage: 'Gemini SDK response did not include a valid base64 image',
    noApiKey: 'GEMINI_API_KEY is not configured for GeminiImageService',
    error: '[GeminiImage] Error generating image with Gemini: {error}',
    errorFallback:
      '[GeminiImageService] [Job:{jobId}] Error generating image with Gemini SDK: {error}. Using stock fallback.',
  },
  geminiTts: {
    generating:
      '[GeminiTTS] Synthesizing audio with model "{model}" and voice "{voice}" for scene {sceneId}...',
    success: '[GeminiTTS] Audio successfully generated ({duration}s): {path}',
    noApiKey: 'GEMINI_API_KEY is not configured or invalid for audio synthesis.',
    error: '[GeminiTTS] Error synthesizing voice with Gemini: {error}',
  },
  gemini: {
    generatingScript: '[Gemini] Generating script for topic: "{topic}"',
    scriptGenerated: '[Gemini] Script successfully generated with {count} scenes',
    invalidJson: '[Gemini] Invalid JSON structure received from model',
    noApiKey: 'GEMINI_API_KEY is not configured for GeminiService',
  },
  hybridImage: {
    modeImage: '[HybridImage] Generating AI image with Gemini for scene {sceneId}...',
    modeStock: '[HybridImage] Searching stock video/image on Pexels for scene {sceneId}...',
  },
  nasa: {
    searching: '[NasaService] [Job:{jobId}] Searching NASA images for: "{query}"',
    downloaded: '[NasaService] [Job:{jobId}] NASA image downloaded for scene {sceneId}',
    imageFound: '[NasaService] [Job:{jobId}] NASA image found for scene {sceneId}',
    noMediaFound: 'No downloadable media files in NASA results for "{query}"',
    error: '[NasaService] [Job:{jobId}] Error querying NASA API: {error}',
  },
  openai: {
    generatingScript: '[OpenAI] Generating script for: "{topic}" with model {model}',
    scriptGenerated: '[OpenAI] Script successfully generated with {count} scenes',
    noApiKey: 'OPENAI_API_KEY is not configured in system',
  },
  openaiTts: {
    generating:
      '[OpenAITTS] Generating audio with model "{model}" and voice "{voice}" for scene {sceneId}...',
    success: '[OpenAITTS] Audio successfully generated: {path}',
    noApiKey: 'OPENAI_API_KEY is not configured or invalid for OpenAI TTS.',
  },
  elevenlabs: {
    generating:
      '[ElevenLabs] Generating voice with voice_id "{voiceId}" and model "{modelId}" for scene {sceneId}...',
    success: '[ElevenLabs] Audio saved successfully: {path}',
    noApiKey: 'ELEVENLABS_API_KEY is not configured for ElevenLabs TTS.',
  },
  openrouter: {
    generatingScript: '[OpenRouter] Generating script for: "{topic}" using model {model}',
    scriptGenerated: '[OpenRouter] Script successfully generated with {count} scenes',
    noApiKey: 'OPEN_ROUTER_API_KEY is not configured in system',
  },
  whisper: {
    transcribing: '[WhisperService] [Job:{jobId}] Using OpenAI Whisper API for scene {sceneId}',
    heuristicFallback:
      '[WhisperService] [Job:{jobId}] OpenAI key missing or invalid. Using Proportional Heuristic Alignment.',
  },
  flowBridge: {
    unknownTask: '[FlowBridge] ACK received for unknown or expired task: {taskId}',
    connected: '[FlowBridge] Google Flow extension connected successfully',
    taskTimeout: '[FlowBridge] Timeout expired for task {taskId}',
  },
  verifier: {
    success: 'Connection successful! The API Key for {provider} works properly.',
    noKey: 'Please enter an API Key for {provider} before testing.',
    unsupported: 'Unsupported provider: {provider}',
    invalidKey:
      'The API Key for {provider} is incorrect or lacks permissions. Please check that it is copied correctly.',
    quotaExhausted:
      'The account for {provider} has reached its quota limit or has no balance available.',
    networkError: 'Could not connect to {provider} servers. Please check your internet connection.',
    genericRejected: 'The key was rejected by the provider server.',
    errorPrefix: 'Error in {provider}: {error}',
  },
  pipeline: {
    step1Start: '[STEP-1] Generating narrative script...',
    step2Start: '[STEP-2] Synthesizing voice and audio...',
    step3Start: '[STEP-3] Generating animated subtitles...',
    step4Start: '[STEP-4] Fetching B-Roll assets (videos/photos)...',
    step5Start: '[STEP-5] Assembling sequences and clips...',
    step6Start: '[STEP-6] Final rendering and mastering...',
    stepSuccess: 'Step {step} completed successfully ✓',
    stepFailed: 'Step {step} FAILED: {error}',
    stepError: '[Step {step} - {name}] {error}',
    step2SceneDuration: '[Scene {sceneId}] Planned duration: {plan}s | Real duration: {real}s',
    step2VoiceCadence:
      '[Scene {sceneId}] Voice cadence within expected range (+{diff}s). Duration adjusted to {duration}s',
    step2VideoDuration: 'Step 2 completed successfully ✓. New total video duration: {duration}s',
    step4MissingAudio: 'Audio data missing for scene {sceneId}. Please check step 2.',
    step4SubtitlesExist:
      '[Scene {sceneId}] Subtitles already exist at {path}. Skipping transcription.',
    step4SubtitlesOutdated:
      '[Scene {sceneId}] Previous subtitles contained outdated bracket tags. Regenerating clean subtitles...',
    step4ConsolidatedSrt: 'Consolidated SRT file saved at: {path}',
    step4ConsolidatedAss: 'Consolidated ASS file saved at: {path}',
    step5MissingBroll: 'B-Roll file missing for scene {sceneId}. Please check step 3.',
    step5FormattingClip: '[Scene {sceneId}] Formatting clip: {filename}',
    step5ClipPreprocessed:
      '[Scene {sceneId}] Clip already preprocessed at {path}. Skipping preprocessing.',
    renderSuccess: 'RENDER COMPLETED SUCCESSFULLY! Video saved at: {finalVideoPath}',
    cleanupTemp: 'Cleaning up temporary job files...',
    skipCleanup:
      'Skipping temporary file cleanup (CLEANUP_ON_COMPLETE=false) to allow future editing.',
  },
  electron: {
    menu: {
      about: 'About {appName}',
      hide: 'Hide',
      hideOthers: 'Hide Others',
      unhide: 'Show All',
      quit: 'Quit',
      edit: 'Edit',
      undo: 'Undo',
      redo: 'Redo',
      cut: 'Cut',
      copy: 'Copy',
      paste: 'Paste',
      selectAll: 'Select All',
      view: 'View',
      reload: 'Reload',
      forceReload: 'Force Reload',
      devTools: 'Developer Tools',
      resetZoom: 'Actual Size',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      fullScreen: 'Toggle Full Screen',
      window: 'Window',
      minimize: 'Minimize',
      zoom: 'Zoom',
      bringToFront: 'Bring All to Front',
      help: 'Help',
      aboutApp: 'About {appName}',
    },
    dialogs: {
      aboutDetail:
        'Platform for automated generation of short videos with artificial intelligence.',
      selectOutputFolder: 'Select output folder for videos',
    },
  },
};
