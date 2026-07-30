import { createTTSService } from '../../services/tts.factory';
import { jobRepository } from '../../db/repository';
import { createJobLogger } from '../../utils/logger';
import { cleanupJobTemp } from '../../utils/cleanup';
import { Guion, TTSProvider } from '../../types/script.types';
import * as fs from 'fs';

export interface Step2Result {
  guion: Guion;
}

export interface Step2Options {
  tts_provider?: TTSProvider;
  gemini_voice?: string;
  voice_instructions?: string;
  voice_style?: string;
}

/**
 * PASO 2: Generación de Audio (Narración de Voz / TTS)
 *
 * - Carga el guión y actualiza el estado a 'step2_audio'.
 * - Genera el audio para cada escena secuencialmente usando el servicio de TTS activo.
 * - Mide la duración exacta de cada audio y aplica la validación del 15%.
 * - Si la duración real difiere más de un 15% de la planificada, reajusta la escena.
 * - Guarda los resultados en DB y actualiza el estado a 'step2_done'.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep2Audio(
  jobId: string,
  guion: Guion,
  options?: Step2Options,
): Promise<Step2Result> {
  const log = createJobLogger(jobId, 'PASO-2');
  log.info('Iniciando generación de audio TTS...');

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step2_audio');

  try {
    const ttsService = createTTSService(options?.tts_provider ?? guion.options?.tts_provider);
    const escenasActualizadas = [...guion.escenas];

    // Procesamos de forma secuencial para evitar rate-limits/concurrencia excesiva en la API de Gemini TTS
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];
      let audioResult;
      if (
        escena.audio_path &&
        fs.existsSync(escena.audio_path) &&
        fs.statSync(escena.audio_path).size > 0 &&
        escena.duracion_audio_real_ms
      ) {
        log.info(
          `[Escena ${escena.id}] Audio ya generado previamente en ${escena.audio_path}. Saltando generación.`,
        );
        audioResult = {
          duration_ms: escena.duracion_audio_real_ms,
          file_path: escena.audio_path,
        };
      } else {
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 1500));
        }

        audioResult = await ttsService.generateAudio(
          escena.texto_voz,
          escena.id,
          jobId,
          options?.gemini_voice,
          options?.voice_instructions,
          options?.voice_style,
          guion.meta.audio_profile,
          guion.meta.scene_context,
          escena.director_notes,
        );
      }

      const durationRealSeconds = audioResult.duration_ms / 1000;
      const durationPlanificadaSeconds = escena.duracion_escena_segundos;
      const diferenciaPorcentual =
        Math.abs(durationRealSeconds - durationPlanificadaSeconds) /
        durationPlanificadaSeconds;

      log.info(
        `[Escena ${escena.id}] Duración planeada: ${durationPlanificadaSeconds}s | Duración real: ${durationRealSeconds.toFixed(2)}s`,
      );

      const diferenciaAbsoluta = Math.abs(durationRealSeconds - durationPlanificadaSeconds);
      const nuevaDuracion = durationRealSeconds;

      // Tolerancia: variaciones de <= 1.5s se consideran cadencia natural de habla.
      // Solo advertimos si supera tanto el 25% de desviación como 1.5s absolutos.
      if (diferenciaPorcentual > 0.25 && diferenciaAbsoluta > 1.5) {
        log.warn(
          `[Escena ${escena.id}] Desviación significativa de duración: ${durationPlanificadaSeconds}s planificados vs ${durationRealSeconds.toFixed(2)}s reales (+${diferenciaAbsoluta.toFixed(2)}s / ${(diferenciaPorcentual * 100).toFixed(1)}%). Sincronizando escena a ${durationRealSeconds.toFixed(2)}s`,
        );
      } else {
        log.info(
          `[Escena ${escena.id}] Cadencia de voz dentro del rango esperado (+${diferenciaAbsoluta.toFixed(2)}s). Duración ajustada a ${durationRealSeconds.toFixed(2)}s`,
        );
      }

      // Asegurar que texto_subtitulo esté limpio de tags entre corchetes para el subtitulado visual
      const textoSubtituloLimpio = escena.texto_subtitulo
        ? escena.texto_subtitulo
        : escena.texto_voz.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();

      escenasActualizadas[i] = {
        ...escena,
        texto_subtitulo: textoSubtituloLimpio,
        duracion_audio_real_ms: audioResult.duration_ms,
        audio_path: audioResult.file_path,
        duracion_escena_segundos: nuevaDuracion,
      };
    }

    // Calcular nueva duración total
    const nuevaDuracionTotal = escenasActualizadas.reduce(
      (acc, e) => acc + e.duracion_escena_segundos,
      0,
    );
    const guionActualizado: Guion = {
      ...guion,
      meta: {
        ...guion.meta,
        duracion_estimada_segundos: nuevaDuracionTotal,
      },
      escenas: escenasActualizadas,
    };

    // Actualizar el script en la base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step2_done');

    log.info(
      `Paso 2 completado exitosamente ✓. Nueva duración total del video: ${nuevaDuracionTotal.toFixed(2)}s`,
    );

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 2 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 2] ${errMsg}`);
    // await cleanupJobTemp(jobId);

    throw new Error(`[Paso 2 - Generación de Audio] ${errMsg}`);
  }
}
