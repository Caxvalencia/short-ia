import { Injectable, signal } from '@angular/core';
import { KeyConnectionStatus, KeyStatus, Provider } from '@short-ia/shared';

const STORAGE_KEY = 'shortia_provider_statuses';

@Injectable({ providedIn: 'root' })
export class ProviderStatusService {
  statusMap = signal<Record<string, KeyConnectionStatus>>({});

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);
        this.statusMap.set(parsed);
      }
    } catch {
      // Ignorar error de parsing
    }
  }

  private saveToStorage(map: Record<string, KeyConnectionStatus>) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignorar error de escritura
    }
  }

  setStatus(providerId: string, status: KeyConnectionStatus) {
    this.statusMap.update((current) => {
      const updated = { ...current, [providerId]: status };
      this.saveToStorage(updated);

      return updated;
    });
  }

  loadStatuses(incomingMap: Record<string, KeyConnectionStatus>) {
    if (!incomingMap || typeof incomingMap !== 'object') {
      return;
    }

    this.statusMap.update((current) => {
      const merged = { ...incomingMap, ...current };
      this.saveToStorage(merged);

      return merged;
    });
  }

  getStatus(providerId: string, config?: any): KeyConnectionStatus {
    const currentMap = this.statusMap();

    if (currentMap[providerId]) {
      return currentMap[providerId];
    }

    // Proveedores que no requieren API Key obligatoria o son locales/gratuitos
    if (
      [Provider.HYBRID, Provider.NASA, Provider.COVERR, Provider.LOCAL].includes(
        providerId as Provider,
      )
    ) {
      return KeyStatus.CONNECTED;
    }

    if (!config) return KeyStatus.NONE;

    const fieldMap: Record<string, string> = {
      [Provider.GEMINI]: 'GEMINI_API_KEY',
      [Provider.OPENAI]: 'OPENAI_API_KEY',
      [Provider.OPENROUTER]: 'OPEN_ROUTER_API_KEY',
      [Provider.ELEVENLABS]: 'ELEVENLABS_API_KEY',
      [Provider.PEXELS]: 'PEXELS_API_KEY',
      [Provider.PIXABAY]: 'PIXABAY_API_KEY',
    };

    const fieldName = fieldMap[providerId];
    if (fieldName) {
      const val = config[fieldName];

      if (val && typeof val === 'string' && val.trim() !== '') {
        return KeyStatus.UNTESTED;
      }
    }

    return KeyStatus.NONE;
  }

  getOptionBadge(providerId: string, config?: any): string {
    const status = this.getStatus(providerId, config);

    switch (status) {
      case KeyStatus.CONNECTED:
        return '🟢 (Listo)';
      case KeyStatus.UNTESTED:
        return '🟡 (Sin probar)';
      case KeyStatus.ERROR:
        return '🔴 (Error de Key)';
      default:
        return '⚪ (Sin configurar)';
    }
  }

  formatOptionLabel(name: string, providerId: string, config?: any): string {
    const badge = this.getOptionBadge(providerId, config);

    return `${name} ${badge}`;
  }
}
