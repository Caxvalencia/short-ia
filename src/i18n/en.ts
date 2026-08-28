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
    generatingScript:
      '[Gemini] Starting script generation for topic: "{topic}" using model {model}',
    scriptGenerated: '[Gemini] Script successfully generated with {count} scenes',
    invalidJson: '[Gemini] Invalid JSON structure received from model',
    noApiKey: 'GEMINI_API_KEY is not configured',
  },
  llmFactory: {
    usingProvider: '[LLMFactory] Using LLM provider: {provider}{model}',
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
    scriptGenerated: '[OpenAI] Script generated: {count} scenes',
    emptyResponse: '[OpenAI] Empty response from model',
    invalidScript: '[OpenAI] Invalid script: {errors}',
    noApiKey: 'OPENAI_API_KEY is not configured',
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
    scriptGenerated: '[OpenRouter] Script generated: {count} scenes',
    emptyResponse: '[OpenRouter] Empty response from model',
    invalidScript: '[OpenRouter] Invalid script: {errors}',
    noApiKey: 'OPEN_ROUTER_API_KEY is not configured',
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
    pipelineStart: '=== Starting pipeline for job: {jobId} ===',
    pipelineTopic: 'Topic: "{topic}"',
    step1DoneScenes: '✓ Step 1 completed — {count} scenes generated',
    autoModeResume: 'Auto mode active: Automatically resuming with steps 2 to 6...',
    pipelinePausedStep1: 'Pipeline paused at step1_done — awaiting user confirmation.',
    pipelineFailedStep1: 'Pipeline failed at Step 1: {error}',
    pipelineResumeStep2: '=== Resuming pipeline from Step 2 for job: {jobId} ===',
    step2AudioValidated: '✓ Step 2 completed — TTS Audio generated and durations validated',
    step3BrollAcquired: '✓ Step 3 completed — B-Roll resources acquired',
    step4SubtitlesDone: '✓ Step 4 completed — Subtitles generated with timestamps',
    step5PreprocessDone: '✓ Step 5 completed — B-Roll clips resized and adjusted',
    pipelineSuccess: '=== Pipeline completed successfully for job: {jobId} ===',
    finalVideoExported: 'Final video exported at: {path}',
    pipelineFailed: 'Pipeline failed: {error}',
    step1GeneratedSummary: 'Script generated: {scenes} scenes, {duration}s total duration',
    step1GeneratingDeliverables:
      'Generating social media deliverables (YouTube, TikTok, Instagram, Facebook)...',
    step1DeliverablesError: 'Non-critical error generating deliverables: {error}',
    step2AudioCached:
      '[Scene {sceneId}] Audio already generated previously at {path}. Skipping generation.',
    step6Phase1: 'Phase 1/3: Assembling audio and video tracks per scene...',
    step6MissingResources: 'Visual or audio resources missing in scene {sceneId} for render.',
    step6Phase2: 'Phase 2/3: Concatenating individual scenes...',
    step6CleanVideoCopied: 'Clean base video copied to: {path}',
    step6Phase3:
      'Phase 3/3: Burning dynamic subtitles (ASS) and mixing background music in final video...',
    step6AssNotFound: 'Consolidated subtitle file not found at: {path}',
    step6BgmSkipped: 'BGM skipped (mode={mode}).',
    step2SceneDuration: '[Scene {sceneId}] Planned duration: {plan}s | Real duration: {real}s',
    step2VoiceCadence:
      '[Scene {sceneId}] Voice cadence within expected range (+{diff}s). Duration adjusted to {duration}s',
    step2VideoDuration: 'Step 2 completed successfully ✓. New total video duration: {duration}s',
    step3BrollExists:
      '[Scene {sceneId}{indexSuffix}] B-Roll already exists at {path}. Skipping acquisition.',
    step3LibraryFound:
      '[Scene {sceneId}{indexSuffix}] [Library] Found matching B-Roll resource: {path}.',
    step3LibraryCopied: '[Scene {sceneId}{indexSuffix}] [Library] Copied library clip to: {path}',
    step3SearchingBroll: '[Scene {sceneId}{indexSuffix}] Searching B-Roll for: "{desc}..."',
    step3LibrarySaved: '[Scene {sceneId}{indexSuffix}] [Library] Registered new B-Roll in library.',
    step3LibrarySaveError:
      '[Scene {sceneId}{indexSuffix}] [Library] Could not save B-Roll to library: {error}',
    step3ResourceAcquired: '[Scene {sceneId}] Visual resource acquired: ({type}) at {path}',
    step3FailedTitle: '[Step 3 - B-Roll Acquisition] {error}',
    step4MissingAudio: 'Audio data missing for scene {sceneId}. Please check step 2.',
    step4SubtitlesExist:
      '[Scene {sceneId}] Subtitles already exist at {path}. Skipping transcription.',
    step4SubtitlesOutdated:
      '[Scene {sceneId}] Previous subtitles contained outdated bracket tags. Regenerating clean subtitles...',
    step4ConsolidatedSrt: 'Consolidated SRT file saved at: {path}',
    step4ConsolidatedAss: 'Consolidated ASS file saved at: {path}',
    step5MissingBroll: 'B-Roll file missing for scene {sceneId}. Please check step 3.',
    step5PreprocessingMultiTakes:
      '[Scene {sceneId}] Preprocessing {count} multiple visual takes (total audio duration: {duration}s)...',
    step5MissingBrollTake: 'B-Roll file missing for take {takeIndex} in scene {sceneId}.',
    step5FormattingTake:
      '[Scene {sceneId} - Take {takeIndex}/{totalTakes}] Formatting clip ({type}, {duration}s): {filename}',
    step5ConcatenatingTakes: '[Scene {sceneId}] Concatenating {count} takes into scene clip...',
    step5FormattingClip: '[Scene {sceneId}] Formatting clip: {filename}',
    step5ClipPreprocessed:
      '[Scene {sceneId}] Clip already preprocessed at {path}. Skipping preprocessing.',
    renderSuccess: 'RENDER COMPLETED SUCCESSFULLY! Video saved at: {finalVideoPath}',
    cleanupTemp: 'Cleaning up temporary job files...',
    skipCleanup:
      'Skipping temporary file cleanup (CLEANUP_ON_COMPLETE=false) to allow future editing.',
  },
  webSearch: {
    searching: '[Web Search] 🌐 Phase 1: Researching on Google for topic: "{topic}"...',
    resultsFound: '[Web Search] ✓ {count} sources found. Context enriched for script.',
    fallback:
      '[Web Search] Insufficient results from web search. Proceeding with base LLM knowledge.',
  },
  ffmpeg: {
    usingPath: '[FFmpegService] Using ffmpeg from FFMPEG_PATH: {path}',
    preprocessingClip: '[FFMpegService] [Job:{jobId}] Preprocessing visual clip {type}: {filename}',
    params:
      '[FFMpegService] [Job:{jobId}] Parameters: duration={duration}s, resolution={width}x{height}, fps={fps}',
    kenBurnsVariant: '[FFMpegService] [Job:{jobId}] Ken Burns variant {variant} — frames: {frames}',
    videoSlowdownSetpts:
      '[FFMpegService] [Job:{jobId}] Original video lasts {sourceDuration}s < scene {targetDuration}s. Applying {ptsFactor}x slowdown (setpts) to cover entire scene.',
    videoSlowdownLoop:
      '[FFMpegService] [Job:{jobId}] Original video lasts {sourceDuration}s << scene {targetDuration}s. Applying 2.0x slowdown (setpts) + loop (-stream_loop).',
    zoomCut: '[FFMpegService] [Job:{jobId}] Applying Zoom Cut at 1.5s for scene {sceneId}',
    doubleZoomCut:
      '[FFMpegService] [Job:{jobId}] Applying Double Zoom Cut at 1s and 2.5s for scene {sceneId}',
    slowZoomIn:
      '[FFMpegService] [Job:{jobId}] Applying continuous Slow Zoom-In (video Ken Burns) for scene {sceneId}',
    fixedZoom: '[FFMpegService] [Job:{jobId}] Applying base Fixed Zoom for scene {sceneId}',
    cmdStart: '[FFMpegService] [Job:{jobId}] FFmpeg command{action}: {cmdline}',
    preprocessFinished: '[FFMpegService] [Job:{jobId}] Preprocessing completed for: {filename}',
    preprocessError: '[FFMpegService] [Job:{jobId}] FFmpeg error while preprocessing clip:',
    assemblingScene:
      '[FFMpegService] [Job:{jobId}] Assembling video and audio for scene: {filename}',
    assembleError: '[FFMpegService] [Job:{jobId}] Error assembling scene:',
    concatClips: '[FFMpegService] [Job:{jobId}] Concatenating {count} video clips...',
    concatListCreated: '[FFMpegService] [Job:{jobId}] Created concat list file at: {path}',
    concatFinished: '[FFMpegService] [Job:{jobId}] Concatenation finished at: {path}',
    concatError: '[FFMpegService] [Job:{jobId}] Error concatenating clips:',
    burningSubtitles:
      '[FFMpegService] [Job:{jobId}] Burning consolidated subtitles into final video...',
    mixingBgm:
      '[FFMpegService] [Job:{jobId}] Mixing background music (BGM): {filename} with autoducking...',
    relativeSrtPath: '[FFMpegService] [Job:{jobId}] Relative subtitles path for FFmpeg: "{path}"',
    burnFinished:
      '[FFMpegService] [Job:{jobId}] Subtitles burned (and audio mixed) successfully at: {path}',
    burnError: '[FFMpegService] [Job:{jobId}] Error processing final render:',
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
    biometrics: {
      prompt: 'Authenticate to view or copy the master key',
      authCancelled: 'Authentication cancelled',
    },
    youtube: {
      authSuccessTitle: 'YouTube Authentication Successful! 🎉',
      authSuccessDesc: 'Credentials have been saved. You can now close this window.',
      missingCode: 'Missing Google authorization code.',
      oauthError: 'OAuth token exchange error: {error}',
    },
  },
  metadata: {
    generating: '[MetadataService] Generating social media deliverables using provider: {provider}',
    noOpenAiKey: 'OPENAI_API_KEY is not configured for social metadata generation',
    noGeminiKey: 'GEMINI_API_KEY is not configured for social metadata generation',
    noOpenRouterKey: 'OPEN_ROUTER_API_KEY is not configured for social metadata generation',
    emptyOpenAiResponse: 'Empty response from OpenAI when generating metadata',
    emptyGeminiResponse: 'Empty response from Gemini when generating metadata',
    emptyOpenRouterResponse: 'Empty response from OpenRouter when generating metadata',
  },
  ideas: {
    generating: '[IdeasService] Generating scientific content ideas using provider: {provider}',
    emptyResponse: 'Empty response from model when generating ideas',
    invalidFormat: 'The model did not return a valid JSON format of ideas',
  },
};
