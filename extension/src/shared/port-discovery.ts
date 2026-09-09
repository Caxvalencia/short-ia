import { bridgeFetch } from './bridge-fetch';

export class PortDiscovery {
  private static activePort = 3030;
  private static candidatePorts = [
    3030, 3031, 3032, 3033, 3034, 3035, 3036, 3037, 3038, 3039, 3040,
  ];

  private static lastDiscoveredTime = 0;

  public static get currentPort(): number {
    return this.activePort;
  }

  public static get apiBaseUrl(): string {
    return `http://localhost:${this.activePort}`;
  }

  public static invalidate(): void {
    this.lastDiscoveredTime = 0;
  }

  public static async discoverActivePort(force = false): Promise<number> {
    const now = Date.now();

    if (!force && now - this.lastDiscoveredTime < 10000) {
      return this.activePort;
    }

    // Primero probar el puerto activo actual para respuesta instantánea
    try {
      const currentResp = await bridgeFetch(
        `http://localhost:${this.activePort}/health`,
        undefined,
        1000,
      );

      if (currentResp.ok) {
        const data = await currentResp.json();

        if (data && data.status === 'ok') {
          this.lastDiscoveredTime = Date.now();

          return this.activePort;
        }
      }
    } catch {
      // Intentar otros candidatos
    }

    for (const port of this.candidatePorts) {
      if (port === this.activePort) continue;

      try {
        const resp = await bridgeFetch(`http://localhost:${port}/health`, undefined, 800);

        if (resp.ok) {
          const data = await resp.json();

          if (data && data.status === 'ok') {
            this.activePort = port;
            this.lastDiscoveredTime = Date.now();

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
