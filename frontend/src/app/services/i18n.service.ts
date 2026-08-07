import { Injectable, signal } from '@angular/core';
import { AppLanguage } from '@short-ia/shared';

export interface Translations {
  [key: string]: string | Translations;
}

const ES_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'Generador de Videos Cortos con IA',
    tabs: {
      create: 'Crear Short',
      gallery: 'Galería',
      jobs: 'Tareas',
      settings: 'Configuración',
    },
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
};

const EN_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'AI Short Video Generator',
    tabs: {
      create: 'Create',
      gallery: 'Gallery',
      jobs: 'Jobs',
      settings: 'Settings',
    },
  },
  settings: {
    title: 'System Settings',
    subtitle: 'Manage your AI credentials, active models, and system preferences',
    saveSuccess: 'Settings saved successfully',
    saveError: 'Error saving settings',
    preferences: {
      title: 'General Preferences',
      desc: 'Interface language, visual theme, and storage location',
      languageLabel: 'Application Language',
      languageDesc: 'Select the language for menus and control panels',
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
      filterTts: 'Voice & TTS',
      filterVisuals: 'Video & Photo',
      filterAudio: 'BGM Audio',
      connected: 'Connected',
      notConfigured: 'No API Key',
      errorStatus: 'Quota / Key Error',
      untested: 'Unverified',
      activeForLlm: 'Primary LLM',
      activeForTts: 'Primary TTS',
      activeForVisuals: 'Primary Visuals',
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
};

const PT_TRANSLATIONS: Translations = {
  header: {
    title: 'Short-IA Studio',
    subtitle: 'Gerador de Vídeos Curtos com IA',
    tabs: {
      create: 'Criar Short',
      gallery: 'Galeria',
      jobs: 'Tarefas Ativas',
      settings: 'Configurações',
    },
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
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  currentLanguage = signal<AppLanguage>(AppLanguage.SPANISH);

  private dictionaries: Record<AppLanguage, Translations> = {
    [AppLanguage.SPANISH]: ES_TRANSLATIONS,
    [AppLanguage.ENGLISH]: EN_TRANSLATIONS,
    [AppLanguage.PORTUGUESE]: PT_TRANSLATIONS,
  };

  constructor() {
    const saved = localStorage.getItem('shortia_lang') as AppLanguage;
    if (
      saved &&
      (saved === AppLanguage.SPANISH ||
        saved === AppLanguage.ENGLISH ||
        saved === AppLanguage.PORTUGUESE)
    ) {
      this.currentLanguage.set(saved);
    }
  }

  setLanguage(lang: AppLanguage) {
    this.currentLanguage.set(lang);
    localStorage.setItem('shortia_lang', lang);
  }

  /**
   * Obtiene la traducción dada una clave jerárquica (ej. 'settings.title')
   */
  t(path: string, params?: Record<string, string>): string {
    const lang = this.currentLanguage();
    const dictionary = this.dictionaries[lang] || this.dictionaries[AppLanguage.SPANISH];
    const keys = path.split('.');

    let current: any = dictionary;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        // Fallback a español si no existe la clave en la traducción
        current = this.getFallback(path);

        break;
      }
    }

    if (typeof current !== 'string') {
      return path;
    }

    if (params) {
      return Object.entries(params).reduce(
        (acc, [k, v]) => acc.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), v),
        current,
      );
    }

    return current;
  }

  private getFallback(path: string): string {
    const keys = path.split('.');
    let current: any = ES_TRANSLATIONS;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return path;
      }
    }

    return typeof current === 'string' ? current : path;
  }
}
