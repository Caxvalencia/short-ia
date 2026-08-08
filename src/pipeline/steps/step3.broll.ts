import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { libraryRepository } from '../../db/library.repository';
import { jobRepository } from '../../db/repository';
import { createImageService } from '../../services/image.factory';
import { Guion, ImageProvider } from '../../types/script.types';
import { createJobLogger } from '../../utils/logger';
import { getTempDir } from '../../utils/paths';

export interface Step3Result {
  guion: Guion;
}

export interface Step3Options {
  image_provider?: ImageProvider;
}

/**
 * PASO 3: Adquisición de B-Roll (Video/Imágenes)
 *
 * - Carga el guión y actualiza el estado del job a 'step3_broll'.
 * - Descarga un recurso visual (video vertical de Pexels o fallback a foto/Picsum) para cada escena.
 * - Registra la ruta local en la propiedad 'broll_path' de la escena.
 * - Guarda el guión actualizado y marca el estado del job como 'step3_done'.
 *
 * Si falla, marca el job como 'failed', limpia los temporales y lanza el error.
 */
export async function runStep3Broll(
  jobId: string,
  guion: Guion,
  options?: Step3Options,
): Promise<Step3Result> {
  const log = createJobLogger(jobId, 'PASO-3');
  log.info(i18nBackend.t('pipeline.step4Start'));

  // Actualizar estado del Job
  jobRepository.updateStatus(jobId, 'step3_broll');

  try {
    const escenasActualizadas = [...guion.escenas];

    // Procesamos secuencialmente para evitar saturar las APIs de stock/red
    for (let i = 0; i < escenasActualizadas.length; i++) {
      const escena = escenasActualizadas[i];
      const sceneProvider =
        escena.broll_provider ?? options?.image_provider ?? guion.options?.image_provider;
      const imageService = createImageService(sceneProvider);
      let result;

      if (
        escena.broll_path &&
        fs.existsSync(escena.broll_path) &&
        fs.statSync(escena.broll_path).size > 0
      ) {
        log.info(
          `[Escena ${escena.id}] B-Roll ya existe en ${escena.broll_path}. Saltando adquisición.`,
        );
        result = {
          scene_id: escena.id,
          file_path: escena.broll_path,
          type:
            escena.broll_type ||
            ((filePath) => {
              const ext = fs.existsSync(filePath) ? path.extname(filePath).toLowerCase() : '';
              return ext === '.jpg' || ext === '.jpeg' || ext === '.png' ? 'image' : 'video';
            })(escena.broll_path),
        };
      } else {
        // 1. Buscar en la biblioteca de B-Roll reutilizable
        const cachedItem = libraryRepository.findBroll(escena.descripcion_visual_broll);
        if (
          cachedItem &&
          fs.existsSync(cachedItem.file_path) &&
          fs.statSync(cachedItem.file_path).size > 0
        ) {
          log.info(
            `[Escena ${escena.id}] [Librería] Encontrado recurso B-Roll coincidente en librería: ${cachedItem.file_path}.`,
          );

          const baseTemp = getTempDir();
          const jobBrollDir = path.resolve(baseTemp, jobId, 'broll');
          if (!fs.existsSync(jobBrollDir)) {
            fs.mkdirSync(jobBrollDir, { recursive: true });
          }

          const fileExt = path.extname(cachedItem.file_path);
          const localBrollPath = path.join(jobBrollDir, `escena_${escena.id}${fileExt}`);

          fs.copyFileSync(cachedItem.file_path, localBrollPath);
          log.info(
            `[Escena ${escena.id}] [Librería] Copiado clip de librería a: ${localBrollPath}`,
          );

          result = {
            scene_id: escena.id,
            file_path: localBrollPath,
            type: cachedItem.type,
            source: cachedItem.provider as any,
          };
        } else {
          log.info(
            `[Escena ${escena.id}] Buscando B-Roll para: "${escena.descripcion_visual_broll.substring(0, 50)}..."`,
          );
          result = await imageService.getBroll(
            escena.descripcion_visual_broll,
            escena.id,
            jobId,
            escena.duracion_escena_segundos,
            guion.options?.video?.aspect_ratio,
            escena.broll_keywords,
          );

          // 2. Guardar el nuevo recurso visual en la biblioteca para uso futuro
          try {
            const libraryDir = path.resolve('./resources/library');
            if (!fs.existsSync(libraryDir)) {
              fs.mkdirSync(libraryDir, { recursive: true });
            }

            const fileExt = path.extname(result.file_path);
            const { v4: uuidv4 } = require('uuid');
            const cachedFilename = `broll_${uuidv4()}${fileExt}`;
            const cachedFilePath = path.join(libraryDir, cachedFilename);

            fs.copyFileSync(result.file_path, cachedFilePath);
            libraryRepository.save({
              type: result.type,
              text_key: escena.descripcion_visual_broll,
              provider: (result as any).source ?? sceneProvider,
              file_path: cachedFilePath,
            });
            log.info(`[Escena ${escena.id}] [Librería] Registrado nuevo B-Roll en la biblioteca.`);
          } catch (libErr) {
            log.warn(
              `[Escena ${escena.id}] [Librería] No se pudo guardar el B-Roll en la biblioteca: ${libErr}`,
            );
          }
        }
      }

      log.info(
        `[Escena ${escena.id}] Recurso visual adquirido: (${result.type}) en ${result.file_path}`,
      );

      escenasActualizadas[i] = {
        ...escena,
        broll_keywords: escena.broll_keywords || result.keywords,
        broll_path: result.file_path,
        broll_type: result.type,
        broll_source: (result as any).source ?? escena.broll_source,
      };
    }

    const guionActualizado: Guion = {
      ...guion,
      escenas: escenasActualizadas,
    };

    // Guardar el guión actualizado en base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step3_done');

    log.info('Paso 3 completado exitosamente ✓');

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(`Paso 3 FALLIDO: ${errMsg}`);

    jobRepository.markFailed(jobId, `[Paso 3] ${errMsg}`);
    // await cleanupJobTemp(jobId);

    throw new Error(`[Paso 3 - Adquisición de B-Roll] ${errMsg}`);
  }
}
