import { ITTSService, AudioResult } from '../types/script.types';

export class OpenAITTSService implements ITTSService {
  async generateAudio(
    text: string,
    sceneId: number,
    jobId: string
  ): Promise<AudioResult> {
    throw new Error('OpenAITTSService no está implementado en este entorno. Por favor usa "gemini" como TTS_PROVIDER.');
  }
}
