/**
 * Descubrimiento dinámico de puertos locales para el backend de Short-IA
 */

export class PortDiscovery {
  private static activePort = 3030;
  private static candidatePorts = [
    3030, 3031, 3032, 3033, 3034, 3035, 3036, 3037, 3038, 3039, 3040,
  ];

  public static get currentPort(): number {
    return this.activePort;
  }

  public static get apiBaseUrl(): string {
    return `http://localhost:${this.activePort}`;
  }

  public static async discoverActivePort(): Promise<number> {
    for (const port of this.candidatePorts) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 800);
        const resp = await fetch(`http://localhost:${port}/health`, { signal: controller.signal });

        clearTimeout(timeoutId);

        if (resp.ok) {
          const data = await resp.json();

          if (data && data.status === 'ok') {
            this.activePort = port;

            return port;
          }
        }
      } catch {
        // Continuar escaneando puertos
      }
    }

    return this.activePort;
  }
}
