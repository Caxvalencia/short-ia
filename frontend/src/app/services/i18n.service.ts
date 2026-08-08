import { Injectable, signal } from '@angular/core';
import { AppLanguage } from '@short-ia/shared';

export interface Translations {
  [key: string]: string | Translations;
}

const ES_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'Generador de Videos Cortos con IA',
    initialGuide: 'Guía Inicial',
    tabs: {
      create: 'Crear Short',
      gallery: 'Galería',
      jobs: 'Tareas',
      settings: 'Configuración',
    },
  },
  jobs: {
    title: 'Mis Jobs',
    confirmDelete: '¿Estás seguro de que deseas eliminar este trabajo?',
    deleteSuccess: 'Trabajo eliminado correctamente',
    deleteError: 'Error al eliminar el trabajo',
    refreshSuccess: 'Historial de trabajos actualizado',
    refreshError: 'Error al actualizar el historial',
  },
  settings: {
    title: 'Configuración del Sistema',
    subtitle: 'Administra tus credenciales de IA, modelos activos y preferencias del sistema',
    saveSuccess: 'Configuración guardada correctamente',
    saveError: 'Error al guardar la configuración',
    preferences: {
      title: 'Preferencias Generales',
      desc: 'Idioma de interfaz, tema visual y ubicación de almacenamiento',
      languageLabel: 'Idioma de la Aplicación',
      languageDesc: 'Selecciona el idioma de los menús y paneles',
      themeLabel: 'Tema Visual',
      themeDesc: 'Personaliza la apariencia gráfica',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      themeSystem: 'Sistema',
      outputDirLabel: 'Carpeta de Almacenamiento (Output Dir)',
      outputDirDesc: 'Ruta donde se guardan los videos, audios e imágenes generadas',
      browseBtn: 'Examinar Carpeta',
    },
    marketplace: {
      title: 'Proveedores IA',
      subtitle:
        'Conecta y gestiona tus servicios de Inteligencia Artificial para Guiones, Voces y Video',
      filterAll: 'Todos los Proveedores',
      filterLlm: 'Guión & LLM',
      filterTts: 'Voces & TTS',
      filterVisuals: 'Video & Fotos',
      filterAudio: 'Audio BGM',
      connected: 'Conectado',
      notConfigured: 'Sin API Key',
      errorStatus: 'Error de Key / Cuota',
      untested: 'Sin Verificar',
      activeForLlm: 'LLM Principal',
      activeForTts: 'TTS Principal',
      activeForVisuals: 'Imágenes Principal',
      testConnection: 'Probar Conexión',
      testing: 'Verificando...',
      configure: 'Configurar',
    },
    gumroad: {
      title: 'Licencia Comercial & Activación',
      subtitle: 'Estado de licencia de Short-IA Studio',
      activated: 'Licencia Activada',
      keyLabel: 'Clave de Licencia Gumroad',
      verifyBtn: 'Verificar & Activar',
    },
  },
  common: {
    save: 'Guardar Cambios',
    saving: 'Guardando...',
    cancel: 'Cancelar',
    close: 'Cerrar',
    success: 'Éxito',
    error: 'Error',
  },
  onboarding: {
    wizardTitle: 'Asistente de Configuración Inicial',
    stepCount: 'Paso {current} de {total}',
    skipForNow: 'Omitir por ahora',
    appLanguageLabel: 'Idioma de la App',
    visualThemeLabel: 'Tema Visual',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    welcomeTitle: '¡Bienvenido a Short-IA Studio!',
    welcomeSubtitle:
      'Configura tus servicios esenciales de IA en pocos pasos para comenzar a generar videos virales.',
    stepWelcome: 'Bienvenida',
    stepLlm: 'Guión (LLM)',
    stepTts: 'Voz (TTS)',
    stepVisuals: 'Visuales (B-Roll)',
    stepLicense: 'Licencia',
    stepFinish: '¡Listo!',
    nextBtn: 'Siguiente',
    prevBtn: 'Anterior',
    finishBtn: 'Completar Configuración',
    startCreating: '¡Comenzar a Crear Videos!',
    llmTitle: 'Selecciona tu Proveedor de Guiones (LLM)',
    llmDesc: 'Necesario para redactar la narrativa y estructurar las escenas del video.',
    ttsTitle: 'Selecciona tu Síntesis de Voz (TTS)',
    ttsDesc: 'Elige el generador de voz que narrará tus guiones.',
    visualsTitle: 'Selecciona tu Fuente de Imágenes y Video (B-Roll)',
    visualsDesc: 'Selecciona el proveedor para generar clips o fotografías de fondo.',
    licenseTitle: 'Licencia Comercial Gumroad (Opcional)',
    licenseDesc: 'Si tienes una clave de licencia Gumroad, puedes activarla ahora.',
    testBtn: 'Probar Conexión',
    testing: 'Probando...',
    howToGetKey: '¿Cómo obtener mi API Key?',
    obtainingGuide: 'Guía de obtención',
    apiKeyFor: 'Clave API Key para {provider}',
    apiKeyPlaceholder: 'Pega aquí tu API Key...',
    recommended: 'Recomendado',
    naturalVoice: 'Voz Natural',
    hdCloning: 'Clonación HD',
    ttsStandard: 'TTS Estándar',
    hybridOption: 'Híbrido IA/Stock',
    stockHd: 'Stock HD',
    chromeExtension: 'Extensión Chrome',

    ttsGeminiDesc: 'Síntesis de voz natural multitono sin costo de cuota.',
    ttsElevenlabsDesc: 'Voces híper realistas, clonación de voz y calidad de estudio.',
    ttsOpenaiDesc: 'Voces claras y expresivas (Alloy, Echo, Onyx).',
    visualsHybridDesc: 'Combina imágenes generadas por IA con clips HD reales.',
    visualsPexelsDesc: 'Videoteca de clips stock verticales reales en HD/4K.',
    visualsFlowDesc: 'Captura dinámica de clips desde el navegador con extensión.',

    pexelsKeyPlaceholder: 'Pega tu API Key de Pexels...',
    commercialLicenseLabel: 'Clave de Licencia Comercial (Gumroad)',
    activateBtn: 'Activar',
    verifying: 'Verificando...',
    setupCompletedTitle: '¡Configuración Completada!',
    setupCompletedDesc:
      'Tus servicios han quedado guardados. Ya tienes todo listo para generar tus primeros Shorts virales.',
    summaryScript: 'Guión (LLM)',
    summaryVoice: 'Voz (TTS)',
    summaryBroll: 'Material B-Roll',
    saving: 'Guardando...',
    licenseInputError: 'Por favor ingresa tu clave de licencia Gumroad',
    licenseActivatedSuccess: '¡Licencia activada con éxito!',
    licenseActivationError: 'Error al activar la licencia',
    onboardingCompletedSuccess: '¡Onboarding completado con éxito!',
    onboardingSaveError: 'Error al guardar la configuración',
    testConnectionError: 'Error al probar conexión',
  },
};

const EN_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'AI Short Video Generator',
    initialGuide: 'Initial Guide',
    tabs: {
      create: 'Create',
      gallery: 'Gallery',
      jobs: 'Jobs',
      settings: 'Settings',
    },
  },
  jobs: {
    title: 'My Jobs',
    confirmDelete: 'Are you sure you want to delete this job?',
    deleteSuccess: 'Job deleted successfully',
    deleteError: 'Error deleting job',
    refreshSuccess: 'Job history updated',
    refreshError: 'Error updating history',
  },
  settings: {
    title: 'System Settings',
    subtitle: 'Manage your AI credentials, active models, and system preferences',
    saveSuccess: 'Settings saved successfully',
    saveError: 'Error saving settings',
    preferences: {
      title: 'General Preferences',
      desc: 'UI language, visual theme, and storage location',
      languageLabel: 'Application Language',
      languageDesc: 'Select language for menus and panels',
      themeLabel: 'Visual Theme',
      themeDesc: 'Customize graphic appearance',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      outputDirLabel: 'Storage Directory (Output Dir)',
      outputDirDesc: 'Path where generated videos, audio, and images are saved',
      browseBtn: 'Browse Folder',
    },
    marketplace: {
      title: 'AI Providers',
      subtitle: 'Connect and manage your AI services for Scripts, Voices, and Video',
      filterAll: 'All Providers',
      filterLlm: 'Script & LLM',
      filterTts: 'Voices & TTS',
      filterVisuals: 'Video & Photos',
      filterAudio: 'Audio BGM',
      connected: 'Connected',
      notConfigured: 'No API Key',
      errorStatus: 'Key / Quota Error',
      untested: 'Untested',
      activeForLlm: 'Main LLM',
      activeForTts: 'Main TTS',
      activeForVisuals: 'Main Visuals',
      testConnection: 'Test Connection',
      testing: 'Verifying...',
      configure: 'Configure',
    },
    gumroad: {
      title: 'Commercial License & Activation',
      subtitle: 'Short-IA Studio license status',
      activated: 'License Activated',
      keyLabel: 'Gumroad License Key',
      verifyBtn: 'Verify & Activate',
    },
  },
  common: {
    save: 'Save Changes',
    saving: 'Saving...',
    cancel: 'Cancel',
    close: 'Close',
    success: 'Success',
    error: 'Error',
  },
  onboarding: {
    wizardTitle: 'Initial Setup Wizard',
    stepCount: 'Step {current} of {total}',
    skipForNow: 'Skip for now',
    appLanguageLabel: 'App Language',
    visualThemeLabel: 'Visual Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    welcomeTitle: 'Welcome to Short-IA Studio!',
    welcomeSubtitle:
      'Set up your essential AI services in a few steps to start generating viral videos.',
    stepWelcome: 'Welcome',
    stepLlm: 'Script (LLM)',
    stepTts: 'Voice (TTS)',
    stepVisuals: 'Visuals (B-Roll)',
    stepLicense: 'License',
    stepFinish: 'All Set!',
    nextBtn: 'Next',
    prevBtn: 'Back',
    finishBtn: 'Complete Setup',
    startCreating: 'Start Creating Videos!',
    llmTitle: 'Select your Script Provider (LLM)',
    llmDesc: 'Required to draft narrative scripts and structure video scenes.',
    ttsTitle: 'Select your Voice Synthesis (TTS)',
    ttsDesc: 'Choose the voice generator that will narrate your scripts.',
    visualsTitle: 'Select your Image & Video Source (B-Roll)',
    visualsDesc: 'Select provider for generating background clips or photos.',
    licenseTitle: 'Gumroad Commercial License (Optional)',
    licenseDesc: 'If you have a Gumroad license key, you can activate it now.',
    testBtn: 'Test Connection',
    testing: 'Testing...',
    howToGetKey: 'How to get my API Key?',
    obtainingGuide: 'Obtaining guide',
    apiKeyFor: 'API Key for {provider}',
    apiKeyPlaceholder: 'Paste your API Key here...',
    recommended: 'Recommended',
    naturalVoice: 'Natural Voice',
    hdCloning: 'HD Cloning',
    ttsStandard: 'TTS Standard',
    hybridOption: 'Hybrid AI/Stock',
    stockHd: 'Stock HD',
    chromeExtension: 'Chrome Extension',

    ttsGeminiDesc: 'Natural multi-tone voice synthesis with free tier quota.',
    ttsElevenlabsDesc: 'Hyper-realistic voices, voice cloning & studio quality.',
    ttsOpenaiDesc: 'Clear and expressive voices (Alloy, Echo, Onyx).',
    visualsHybridDesc: 'Combines AI-generated images with real HD stock clips.',
    visualsPexelsDesc: 'Real vertical HD/4K stock video footage library.',
    visualsFlowDesc: 'Dynamic clip browser capture via Chrome extension.',

    pexelsKeyPlaceholder: 'Paste your Pexels API Key...',
    commercialLicenseLabel: 'Commercial License Key (Gumroad)',
    activateBtn: 'Activate',
    verifying: 'Verifying...',
    setupCompletedTitle: 'Setup Completed!',
    setupCompletedDesc:
      'Your services have been saved. You are all set to start generating your first viral Shorts.',
    summaryScript: 'Script (LLM)',
    summaryVoice: 'Voice (TTS)',
    summaryBroll: 'B-Roll Material',
    saving: 'Saving...',
    licenseInputError: 'Please enter your Gumroad license key',
    licenseActivatedSuccess: 'License activated successfully!',
    licenseActivationError: 'Error activating license',
    onboardingCompletedSuccess: 'Onboarding completed successfully!',
    onboardingSaveError: 'Error saving settings',
    testConnectionError: 'Error testing connection',
  },
};

const PT_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'Gerador de Vídeos Curtos com IA',
    initialGuide: 'Guia Inicial',
    tabs: {
      create: 'Criar Short',
      gallery: 'Galeria',
      jobs: 'Tarefas Ativas',
      settings: 'Configurações',
    },
  },
  jobs: {
    title: 'Minhas Tarefas',
    confirmDelete: 'Tem certeza de que deseja excluir esta tarefa?',
    deleteSuccess: 'Tarefa excluída com sucesso',
    deleteError: 'Erro ao excluir a tarefa',
    refreshSuccess: 'Histórico de tarefas atualizado',
    refreshError: 'Erro ao atualizar o histórico',
  },
  settings: {
    title: 'Configurações do Sistema',
    subtitle: 'Gerencie suas credenciais de IA, modelos ativos e preferências do sistema',
    saveSuccess: 'Configurações salvas com sucesso',
    saveError: 'Erro ao salvar configurações',
    preferences: {
      title: 'Preferências Gerais',
      desc: 'Idioma da interface, tema visual e local de armazenamento',
      languageLabel: 'Idioma do Aplicativo',
      languageDesc: 'Selecione o idioma dos menus e painéis de controle',
      themeLabel: 'Tema Visual',
      themeDesc: 'Personalize a aparência gráfica',
      themeDark: 'Escuro',
      themeLight: 'Claro',
      themeSystem: 'Sistema',
      outputDirLabel: 'Pasta de Armazenamento (Output Dir)',
      outputDirDesc: 'Caminho onde os vídeos, áudios e imagens gerados são salvos',
      browseBtn: 'Procurar Pasta',
    },
    marketplace: {
      title: 'Provedores de IA',
      subtitle:
        'Conecte e gerencie seus serviços de Inteligência Artificial para Roteiros, Vozes e Vídeo',
      filterAll: 'Todos os Provedores',
      filterLlm: 'Roteiro & LLM',
      filterTts: 'Vozes & TTS',
      filterVisuals: 'Vídeo & Fotos',
      filterAudio: 'Áudio BGM',
      connected: 'Conectado',
      notConfigured: 'Sem Chave API',
      errorStatus: 'Erro de Chave / Cota',
      untested: 'Não Verificado',
      activeForLlm: 'LLM Principal',
      activeForTts: 'TTS Principal',
      activeForVisuals: 'Visual Principal',
      testConnection: 'Testar Conexão',
      testing: 'Verificando...',
      configure: 'Configurar',
    },
    gumroad: {
      title: 'Licença Comercial e Ativação',
      subtitle: 'Status da licença do Short-IA Studio',
      activated: 'Licença Ativada',
      keyLabel: 'Chave de Licença Gumroad',
      verifyBtn: 'Verificar & Ativar',
    },
  },
  common: {
    save: 'Salvar Alterações',
    saving: 'Salvando...',
    cancel: 'Cancelar',
    close: 'Fechar',
    success: 'Sucesso',
    error: 'Erro',
  },
  onboarding: {
    wizardTitle: 'Assistente de Configuração Inicial',
    stepCount: 'Passo {current} de {total}',
    skipForNow: 'Omitir por enquanto',
    appLanguageLabel: 'Idioma do Aplicativo',
    visualThemeLabel: 'Tema Visual',
    themeLight: 'Claro',
    themeDark: 'Escuro',
    welcomeTitle: 'Bem-vindo ao Short-IA Studio!',
    welcomeSubtitle:
      'Configure seus serviços essenciais de IA em poucos passos para começar a gerar vídeos virais.',
    stepWelcome: 'Boas-vindas',
    stepLlm: 'Roteiro (LLM)',
    stepTts: 'Voz (TTS)',
    stepVisuals: 'Visuais (B-Roll)',
    stepLicense: 'Licença',
    stepFinish: 'Tudo Pronto!',
    nextBtn: 'Próximo',
    prevBtn: 'Anterior',
    finishBtn: 'Concluir Configuração',
    startCreating: 'Começar a Criar Vídeos!',
    llmTitle: 'Selecione seu Provedor de Roteiros (LLM)',
    llmDesc: 'Necessário para redigir a narrativa e estruturar as cenas do vídeo.',
    ttsTitle: 'Selecione sua Síntese de Voz (TTS)',
    ttsDesc: 'Escolha o gerador de voz que narrará seus roteiros.',
    visualsTitle: 'Selecione sua Fonte de Imagens e Vídeo (B-Roll)',
    visualsDesc: 'Selecione o provedor para gerar clipes ou fotos de fundo.',
    licenseTitle: 'Licença Comercial Gumroad (Opcional)',
    licenseDesc: 'Se você possui uma chave de licença Gumroad, pode ativá-la agora.',
    testBtn: 'Testar Conexão',
    testing: 'Testando...',
    howToGetKey: 'Como obter minha Chave API?',
    obtainingGuide: 'Guia de obtenção',
    apiKeyFor: 'Chave API para {provider}',
    apiKeyPlaceholder: 'Cole sua Chave API aqui...',
    recommended: 'Recomendado',
    naturalVoice: 'Voz Natural',
    hdCloning: 'Clonagem HD',
    ttsStandard: 'TTS Padrão',
    hybridOption: 'Híbrido IA/Stock',
    stockHd: 'Stock HD',
    chromeExtension: 'Extensão Chrome',

    ttsGeminiDesc: 'Síntese de voz natural tom múltiplo sem custo de cota.',
    ttsElevenlabsDesc: 'Vozes hiper-realistas, clonagem de voz e qualidade estúdio.',
    ttsOpenaiDesc: 'Vozes claras e expressivas (Alloy, Echo, Onyx).',
    visualsHybridDesc: 'Combina imagens geradas por IA com clipes HD de stock.',
    visualsPexelsDesc: 'Biblioteca de clipes de vídeo stock verticais HD/4K.',
    visualsFlowDesc: 'Captura dinâmica de clipes do navegador via extensão.',

    pexelsKeyPlaceholder: 'Cole sua Chave API do Pexels...',
    commercialLicenseLabel: 'Chave de Licença Comercial (Gumroad)',
    activateBtn: 'Ativar',
    verifying: 'Verificando...',
    setupCompletedTitle: 'Configuração Concluída!',
    setupCompletedDesc:
      'Seus serviços foram salvos. Você está pronto para gerar seus primeiros Shorts virais.',
    summaryScript: 'Roteiro (LLM)',
    summaryVoice: 'Voz (TTS)',
    summaryBroll: 'Material B-Roll',
    saving: 'Salvando...',
    licenseInputError: 'Por favor insira sua chave de licença Gumroad',
    licenseActivatedSuccess: 'Licença ativada com sucesso!',
    licenseActivationError: 'Erro ao ativar a licença',
    onboardingCompletedSuccess: 'Onboarding concluído com sucesso!',
    onboardingSaveError: 'Erro ao salvar configurações',
    testConnectionError: 'Erro ao testar conexão',
  },
};

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  currentLanguage = signal<AppLanguage>(AppLanguage.ENGLISH);

  setLanguage(lang: AppLanguage) {
    this.currentLanguage.set(lang);
  }

  t(path: string, params?: Record<string, any>): string {
    const lang = this.currentLanguage();
    let translations = ES_TRANSLATIONS;

    if (lang === AppLanguage.ENGLISH) {
      translations = EN_TRANSLATIONS;
    } else if (lang === AppLanguage.PORTUGUESE) {
      translations = PT_TRANSLATIONS;
    }

    const keys = path.split('.');
    let current: any = translations;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return path;
      }
    }

    if (typeof current === 'string') {
      let result = current;
      if (params) {
        Object.keys(params).forEach((paramKey) => {
          result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), params[paramKey]);
        });
      }
      return result;
    }

    return path;
  }
}
