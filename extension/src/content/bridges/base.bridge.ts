/**
 * Clase base para puentes de plataformas web de IA
 */

import { BridgeTask } from '../../types/bridge.types';

export abstract class BaseBridge {
  abstract name: string;

  abstract matches(url: string): boolean;

  abstract init(): Promise<void>;

  abstract processTask(task: BridgeTask): Promise<void>;
}
