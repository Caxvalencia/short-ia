import { ES_TRANSLATIONS } from './es';

export const PT_TRANSLATIONS: typeof ES_TRANSLATIONS = {
  coverr: {
    noVideosFound: 'Nenhum vídeo encontrado no Coverr para "{query}"',
    invalidUrl: 'URL de vídeo inválido na resposta do Coverr',
    downloaded: '[CoverrService] [Job:{jobId}] Vídeo do Coverr baixado para a cena {sceneId}',
    error: '[CoverrService] [Job:{jobId}] Erro ao consultar Coverr: {error}',
  },
  pexels: {
    searching: '[PexelsService] [Job:{jobId}] Buscando B-Roll no Pexels para: "{query}"',
    downloaded: '[PexelsService] [Job:{jobId}] B-Roll do Pexels baixado para a cena {sceneId}',
    error:
      '[PexelsService] [Job:{jobId}] Erro ao consultar Pexels: {error}. Tentando Pixabay/Picsum.',
    pixabayFallbackFailed:
      '[PexelsService] [Job:{jobId}] Fallback do Pixabay falhou: {error}. Tentando Coverr.',
    coverrFallbackFailed:
      '[PexelsService] [Job:{jobId}] Fallback do Coverr falhou: {error}. Tentando NASA.',
    nasaFallbackFailed:
      '[PexelsService] [Job:{jobId}] Fallback da NASA falhou: {error}. Usando fallback final Picsum.',
  },
  pixabay: {
    searching: '[PixabayService] [Job:{jobId}] Buscando no Pixabay para: "{query}"',
    downloaded: '[PixabayService] [Job:{jobId}] B-Roll do Pixabay baixado para a cena {sceneId}',
    error: '[PixabayService] [Job:{jobId}] Erro ao consultar Pixabay: {error}',
    noApiKey: 'PIXABAY_API_KEY não configurada no sistema',
  },
  unsplash: {
    searching: '[UnsplashService] [Job:{jobId}] Buscando imagem no Unsplash para: "{query}"',
    downloaded: '[UnsplashService] [Job:{jobId}] Imagem do Unsplash baixada para a cena {sceneId}',
    error: '[UnsplashService] [Job:{jobId}] Erro ao consultar Unsplash: {error}',
    noApiKey: 'UNSPLASH_API_KEY não configurada no sistema',
  },
  freesound: {
    searching: '[FreesoundService] Buscando música BGM para tags: "{tags}"',
    downloaded: '[FreesoundService] Áudio BGM baixado: {path}',
    error: '[FreesoundService] Erro ao consultar Freesound: {error}',
  },
  geminiImage: {
    generating: '[GeminiImage] Gerando imagem com o modelo "{model}" para a cena {sceneId}...',
    success: '[GeminiImage] Imagem IA gerada com sucesso: {path}',
    generatedSuccess: '[GeminiImageService] [Job:{jobId}] Imagem gerada com sucesso: {path}',
    invalidImage: 'A resposta do SDK do Gemini não incluiu uma imagem base64 válida',
    noApiKey: 'GEMINI_API_KEY não configurada para o GeminiImageService',
    error: '[GeminiImage] Erro ao gerar imagem com o Gemini: {error}',
    errorFallback:
      '[GeminiImageService] [Job:{jobId}] Erro ao gerar imagem com o Gemini SDK: {error}. Usando fallback de estoque.',
  },
  geminiTts: {
    generating:
      '[GeminiTTS] Sintetizando áudio com o modelo "{model}" e voz "{voice}" para a cena {sceneId}...',
    success: '[GeminiTTS] Áudio gerado com sucesso ({duration}s): {path}',
    noApiKey: 'GEMINI_API_KEY não está configurada ou é inválida para gerar áudio.',
    error: '[GeminiTTS] Erro ao sintetizar voz com o Gemini: {error}',
  },
  gemini: {
    generatingScript:
      '[Gemini] Iniciando geração de roteiro para o tema: "{topic}" usando modelo {model}',
    scriptGenerated: '[Gemini] Roteiro gerado com sucesso com {count} cenas',
    invalidJson: '[Gemini] Estrutura JSON inválida recebida do modelo',
    noApiKey: 'GEMINI_API_KEY não está configurada',
  },
  llmFactory: {
    usingProvider: '[LLMFactory] Usando provedor LLM: {provider}{model}',
  },
  hybridImage: {
    modeImage: '[HybridImage] Gerando imagem IA com o Gemini para a cena {sceneId}...',
    modeStock: '[HybridImage] Buscando vídeo/imagem de estoque no Pexels para a cena {sceneId}...',
  },
  nasa: {
    searching: '[NasaService] [Job:{jobId}] Buscando imagens da NASA para: "{query}"',
    downloaded: '[NasaService] [Job:{jobId}] Imagem da NASA baixada para a cena {sceneId}',
    imageFound: '[NasaService] [Job:{jobId}] Imagem da NASA encontrada para a cena {sceneId}',
    noMediaFound: 'Sem arquivos multimídia baixáveis nos resultados da NASA para "{query}"',
    error: '[NasaService] [Job:{jobId}] Erro ao consultar a NASA: {error}',
  },
  openai: {
    generatingScript: '[OpenAI] Gerando roteiro para: "{topic}" com o modelo {model}',
    scriptGenerated: '[OpenAI] Roteiro gerado: {count} cenas',
    emptyResponse: '[OpenAI] Resposta vazia do modelo',
    invalidScript: '[OpenAI] Roteiro inválido: {errors}',
    noApiKey: 'OPENAI_API_KEY não está configurada',
  },
  openaiTts: {
    generating:
      '[OpenAITTS] Gerando áudio com o modelo "{model}" e voz "{voice}" para a cena {sceneId}...',
    success: '[OpenAITTS] Áudio gerado com sucesso: {path}',
    noApiKey: 'OPENAI_API_KEY não está configurada ou é inválida para o OpenAI TTS.',
  },
  elevenlabs: {
    generating:
      '[ElevenLabs] Gerando voz com voice_id "{voiceId}" e modelo "{modelId}" para a cena {sceneId}...',
    success: '[ElevenLabs] Áudio salvo com sucesso: {path}',
    noApiKey: 'ELEVENLABS_API_KEY não está configurada para gerar áudio com o ElevenLabs.',
  },
  openrouter: {
    generatingScript: '[OpenRouter] Gerando roteiro para: "{topic}" usando o modelo {model}',
    scriptGenerated: '[OpenRouter] Roteiro gerado: {count} cenas',
    emptyResponse: '[OpenRouter] Resposta vazia do modelo',
    invalidScript: '[OpenRouter] Roteiro inválido: {errors}',
    noApiKey: 'OPEN_ROUTER_API_KEY não está configurada',
  },

  whisper: {
    transcribing: '[WhisperService] [Job:{jobId}] Usando OpenAI Whisper API para a cena {sceneId}',
    heuristicFallback:
      '[WhisperService] [Job:{jobId}] Chave da OpenAI ausente ou inválida. Usando Alinhamento Heurístico Proporcional.',
  },
  flowBridge: {
    unknownTask: '[FlowBridge] ACK recebido para tarefa desconhecida ou expirada: {taskId}',
    connected: '[FlowBridge] Extensão Google Flow conectada com sucesso',
    taskTimeout: '[FlowBridge] Tempo limite esgotado para a tarefa {taskId}',
  },
  verifier: {
    success: 'Conexão bem-sucedida! A chave API do {provider} funciona corretamente.',
    noKey: 'Por favor insira uma chave API para {provider} antes de testar.',
    unsupported: 'Provedor não suportado: {provider}',
    invalidKey:
      'A chave API do {provider} está incorreta ou não tem permissões. Verifique se foi copiada corretamente.',
    quotaExhausted:
      'A conta do {provider} atingiu o limite de cota ou não possui saldo disponível.',
    networkError:
      'Não foi possível conectar aos servidores do {provider}. Verifique sua conexão com a internet.',
    genericRejected: 'A chave foi rejeitada pelo servidor do provedor.',
    errorPrefix: 'Erro em {provider}: {error}',
  },
  pipeline: {
    step1Start: '[ETAPA-1] Gerando roteiro narrativo...',
    step2Start: '[ETAPA-2] Sintetizando voz e áudio...',
    step3Start: '[ETAPA-3] Gerando legendas animadas...',
    step4Start: '[ETAPA-4] Obtendo material B-Roll (vídeos/fotos)...',
    step5Start: '[ETAPA-5] Montando sequências e clipes...',
    step6Start: '[ETAPA-6] Renderização final e masterização...',
    stepSuccess: 'Etapa {step} concluída com sucesso ✓',
    stepFailed: 'Etapa {step} FALHOU: {error}',
    stepError: '[Etapa {step} - {name}] {error}',
    pipelineStart: '=== Iniciando pipeline para job: {jobId} ===',
    pipelineTopic: 'Tema: "{topic}"',
    step1DoneScenes: '✓ Etapa 1 concluída — {count} cenas geradas',
    autoModeResume: 'Modo automático ativo: Retomando automaticamente com os passos 2 a 6...',
    pipelinePausedStep1: 'Pipeline pausado em step1_done — aguardando confirmação do usuário.',
    pipelineFailedStep1: 'Pipeline falhou na Etapa 1: {error}',
    pipelineResumeStep2: '=== Retomando pipeline do Passo 2 para job: {jobId} ===',
    step2AudioValidated: '✓ Etapa 2 concluída — Áudio TTS gerado e durações validadas',
    step3BrollAcquired: '✓ Etapa 3 concluída — Recursos B-Roll adquiridos',
    step4SubtitlesDone: '✓ Etapa 4 concluída — Legendas geradas com timestamps',
    step5PreprocessDone: '✓ Etapa 5 concluída — Clipes de B-Roll redimensionados e ajustados',
    pipelineSuccess: '=== Pipeline concluído com sucesso para job: {jobId} ===',
    finalVideoExported: 'Vídeo final exportado em: {path}',
    pipelineFailed: 'Pipeline falhou: {error}',
    step1GeneratedSummary: 'Roteiro gerado: {scenes} cenas, {duration}s de duração total',
    step1GeneratingDeliverables:
      'Gerando entregáveis para redes sociais (YouTube, TikTok, Instagram, Facebook)...',
    step1DeliverablesError: 'Erro não crítico ao gerar entregáveis: {error}',
    step2AudioCached: '[Cena {sceneId}] Áudio já gerado anteriormente em {path}. Pulando geração.',
    step6Phase1: 'Fase 1/3: Montando faixas de áudio e vídeo por cena...',
    step6MissingResources:
      'Recursos visuais ou de áudio ausentes na cena {sceneId} para renderização.',
    step6Phase2: 'Fase 2/3: Concatenando cenas individuais...',
    step6CleanVideoCopied: 'Vídeo limpo base copiado para: {path}',
    step6Phase3:
      'Fase 3/3: Gravando legendas dinâmicas (ASS) e mixando música de fundo no vídeo final...',
    step6AssNotFound: 'Arquivo de legendas consolidadas não encontrado em: {path}',
    step6BgmSkipped: 'BGM ignorada (modo={mode}).',
    step2SceneDuration: '[Cena {sceneId}] Duração planejada: {plan}s | Duração real: {real}s',
    step2VoiceCadence:
      '[Cena {sceneId}] Cadência de voz dentro do alcance esperado (+{diff}s). Duração ajustada para {duration}s',
    step2VideoDuration: 'Etapa 2 concluída com sucesso ✓. Nova duração total do vídeo: {duration}s',
    step3BrollExists:
      '[Cena {sceneId}{indexSuffix}] B-Roll já existe em {path}. Ignorando aquisição.',
    step3LibraryFound:
      '[Cena {sceneId}{indexSuffix}] [Biblioteca] Recurso B-Roll correspondente encontrado: {path}.',
    step3LibraryCopied:
      '[Cena {sceneId}{indexSuffix}] [Biblioteca] Clipe da biblioteca copiado para: {path}',
    step3SearchingBroll: '[Cena {sceneId}{indexSuffix}] Buscando B-Roll para: "{desc}..."',
    step3LibrarySaved:
      '[Cena {sceneId}{indexSuffix}] [Biblioteca] Novo B-Roll registrado na biblioteca.',
    step3LibrarySaveError:
      '[Cena {sceneId}{indexSuffix}] [Biblioteca] Não foi possível salvar o B-Roll na biblioteca: {error}',
    step3ResourceAcquired: '[Cena {sceneId}] Recurso visual adquirido: ({type}) em {path}',
    step3FailedTitle: '[Etapa 3 - Aquisição de B-Roll] {error}',
    step4MissingAudio:
      'Dados de áudio ausentes para a cena {sceneId}. Por favor, verifique a etapa 2.',
    step4SubtitlesExist: '[Cena {sceneId}] Legendas já existem em {path}. Ignorando transcrição.',
    step4SubtitlesOutdated:
      '[Cena {sceneId}] Legendas anteriores continham tags entre colchetes desatualizadas. Regenerando legendas limpas...',
    step4ConsolidatedSrt: 'Arquivo SRT consolidado salvo em: {path}',
    step4ConsolidatedAss: 'Arquivo ASS consolidado salvo em: {path}',
    step5MissingBroll:
      'Arquivo B-Roll ausente para a cena {sceneId}. Por favor, verifique a etapa 3.',
    step5PreprocessingMultiTakes:
      '[Cena {sceneId}] Pré-processando {count} tomadas visuais múltiplas (duração total do áudio: {duration}s)...',
    step5MissingBrollTake: 'Arquivo B-Roll ausente na tomada {takeIndex} da cena {sceneId}.',
    step5FormattingTake:
      '[Cena {sceneId} - Tomada {takeIndex}/{totalTakes}] Formatando clipe ({type}, {duration}s): {filename}',
    step5ConcatenatingTakes: '[Cena {sceneId}] Concatenando {count} tomadas no clipe da cena...',
    step5FormattingClip: '[Cena {sceneId}] Formatando clipe: {filename}',
    step5ClipPreprocessed:
      '[Cena {sceneId}] Clipe já pré-processado em {path}. Ignorando pré-processamento.',
    renderSuccess: 'RENDERIZAÇÃO CONCLUÍDA COM SUCESSO! Vídeo salvo em: {finalVideoPath}',
    cleanupTemp: 'Limpando arquivos temporários do Job...',
    skipCleanup:
      'Ignorando a limpeza de arquivos temporários (CLEANUP_ON_COMPLETE=false) para permitir edição futura.',
  },
  webSearch: {
    searching: '[Pesquisa Web] 🌐 Fase 1: Pesquisando no Google sobre o tema: "{topic}"...',
    resultsFound:
      '[Pesquisa Web] ✓ {count} fontes encontradas. Contexto enriquecido para o roteiro.',
    fallback:
      '[Pesquisa Web] Resultados insuficientes da pesquisa web. Prosseguindo com conhecimento base do LLM.',
  },
  ffmpeg: {
    usingPath: '[FFmpegService] Usando ffmpeg de FFMPEG_PATH: {path}',
    preprocessingClip:
      '[FFMpegService] [Job:{jobId}] Pré-processando clipe visual {type}: {filename}',
    params:
      '[FFMpegService] [Job:{jobId}] Parâmetros: duracao={duration}s, resolucao={width}x{height}, fps={fps}',
    kenBurnsVariant:
      '[FFMpegService] [Job:{jobId}] Variante Ken Burns {variant} — frames: {frames}',
    videoSlowdownSetpts:
      '[FFMpegService] [Job:{jobId}] Vídeo original dura {sourceDuration}s < cena de {targetDuration}s. Aplicando desaceleração de {ptsFactor}x (setpts) para cobrir toda a cena.',
    videoSlowdownLoop:
      '[FFMpegService] [Job:{jobId}] Vídeo original dura {sourceDuration}s << cena de {targetDuration}s. Aplicando desaceleração de 2.0x (setpts) + loop (-stream_loop).',
    zoomCut: '[FFMpegService] [Job:{jobId}] Aplicando Zoom Cut aos 1.5s para a cena {sceneId}',
    doubleZoomCut:
      '[FFMpegService] [Job:{jobId}] Aplicando Double Zoom Cut a 1s e 2.5s para a cena {sceneId}',
    slowZoomIn:
      '[FFMpegService] [Job:{jobId}] Aplicando Slow Zoom-In contínuo (Ken Burns vídeo) para a cena {sceneId}',
    fixedZoom: '[FFMpegService] [Job:{jobId}] Aplicando Zoom Fixo base para a cena {sceneId}',
    cmdStart: '[FFMpegService] [Job:{jobId}] Comando FFmpeg{action}: {cmdline}',
    preprocessFinished:
      '[FFMpegService] [Job:{jobId}] Pré-processamento concluído para: {filename}',
    preprocessError: '[FFMpegService] [Job:{jobId}] Erro no FFmpeg ao pré-processar clipe:',
    assemblingScene: '[FFMpegService] [Job:{jobId}] Montando vídeo e áudio para a cena: {filename}',
    assembleError: '[FFMpegService] [Job:{jobId}] Erro ao montar cena:',
    concatClips: '[FFMpegService] [Job:{jobId}] Concatenando {count} clipes de vídeo...',
    concatListCreated: '[FFMpegService] [Job:{jobId}] Arquivo de lista concat criado em: {path}',
    concatFinished: '[FFMpegService] [Job:{jobId}] Concatenação concluída em: {path}',
    concatError: '[FFMpegService] [Job:{jobId}] Erro ao concatenar clipes:',
    burningSubtitles:
      '[FFMpegService] [Job:{jobId}] Gravando legendas consolidadas no vídeo final...',
    mixingBgm:
      '[FFMpegService] [Job:{jobId}] Misturando música de fundo (BGM): {filename} com autoducking...',
    relativeSrtPath:
      '[FFMpegService] [Job:{jobId}] Caminho relativo das legendas para o FFmpeg: "{path}"',
    burnFinished:
      '[FFMpegService] [Job:{jobId}] Legendas gravadas (e mixagem de áudio) com sucesso em: {path}',
    burnError: '[FFMpegService] [Job:{jobId}] Erro ao processar renderização final:',
  },
  electron: {
    menu: {
      about: 'Sobre o {appName}',
      hide: 'Ocultar',
      hideOthers: 'Ocultar outros',
      unhide: 'Mostrar tudo',
      quit: 'Sair',
      edit: 'Edição',
      undo: 'Desfazer',
      redo: 'Refazer',
      cut: 'Cortar',
      copy: 'Copiar',
      paste: 'Colar',
      selectAll: 'Selecionar tudo',
      view: 'Exibir',
      reload: 'Recarregar',
      forceReload: 'Forçar recarga',
      devTools: 'Ferramentas de desenvolvedor',
      resetZoom: 'Tamanho original',
      zoomIn: 'Aumentar zoom',
      zoomOut: 'Reduzir zoom',
      fullScreen: 'Tela cheia',
      window: 'Janela',
      minimize: 'Minimizar',
      zoom: 'Zoom',
      bringToFront: 'Traz tudo para a frente',
      help: 'Ajuda',
      aboutApp: 'Sobre o {appName}',
    },
    dialogs: {
      aboutDetail:
        'Plataforma para geração automatizada de vídeos curtos com inteligência artificial.',
      selectOutputFolder: 'Selecionar pasta de saída para vídeos',
    },
    biometrics: {
      prompt: 'Autentique-se para visualizar ou copiar a chave mestra',
      authCancelled: 'Autenticação cancelada',
    },
    youtube: {
      authSuccessTitle: 'Autenticação do YouTube Bem-Sucedida! 🎉',
      authSuccessDesc: 'As credenciais foram salvas. Você já pode fechar esta janela.',
      missingCode: 'Código de autorização do Google ausente.',
      oauthError: 'Erro na troca de tokens OAuth: {error}',
    },
  },
  metadata: {
    generating:
      '[MetadataService] Gerando entregáveis para redes sociais usando provedor: {provider}',
    noOpenAiKey: 'OPENAI_API_KEY não configurada para gerar metadados de redes',
    noGeminiKey: 'GEMINI_API_KEY não configurada para gerar metadados de redes',
    noOpenRouterKey: 'OPEN_ROUTER_API_KEY não configurada para gerar metadados de redes',
    emptyOpenAiResponse: 'Resposta vazia do OpenAI ao gerar metadados',
    emptyGeminiResponse: 'Resposta vazia do Gemini ao gerar metadados',
    emptyOpenRouterResponse: 'Resposta vazia do OpenRouter ao gerar metadados',
  },
  ideas: {
    generating: '[IdeasService] Gerando ideias de conteúdo científico usando provedor: {provider}',
    emptyResponse: 'Resposta vazia do modelo ao gerar ideias',
    invalidFormat: 'O modelo não retornou um formato JSON válido de ideias',
  },
};
