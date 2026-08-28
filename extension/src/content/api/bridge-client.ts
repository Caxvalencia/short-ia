/**
 * Cliente de comunicación con el backend de Short-IA
 */

import { PortDiscovery } from '../../shared/port-discovery';
import {
  BridgeCompletePayload,
  BridgeErrorPayload,
  BridgePendingResponse,
} from '../../types/bridge.types';

export class BridgeClient {
  public static async getPendingTask(): Promise<BridgePendingResponse | null> {
    const port = await PortDiscovery.discoverActivePort();
    const resp = await fetch(`http://localhost:${port}/api/flow-bridge/pending`);

    if (!resp.ok) {
      return null;
    }

    return (await resp.json()) as BridgePendingResponse;
  }

  public static async completeTask(payload: BridgeCompletePayload): Promise<boolean> {
    const port = await PortDiscovery.discoverActivePort();

    const resp = await fetch(`http://localhost:${port}/api/flow-bridge/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return resp.ok;
  }

  public static async reportError(payload: BridgeErrorPayload): Promise<boolean> {
    const port = await PortDiscovery.discoverActivePort();

    const resp = await fetch(`http://localhost:${port}/api/flow-bridge/error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return resp.ok;
  }
}
