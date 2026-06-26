import { ITTSService, AudioResult } from '../types/script.types';

export class ElevenLabsService implements ITTSService {
  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string
  ): Promise<AudioResult> {
    throw new Error('ElevenLabsService no está implementado en este entorno. Por favor usa "gemini" como TTS_PROVIDER.');
  }
}
