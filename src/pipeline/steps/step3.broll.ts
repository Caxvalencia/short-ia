import { i18nBackend } from '@i18n';
import * as fs from 'fs';
import * as path from 'path';
import { libraryRepository } from '../../db/library.repository';
import { jobRepository } from '../../db/repository';
import { createImageService } from '../../services/image.factory';
import { Guion, ImageProvider } from '../../types/script.types';
import { createJobLogger } from '../../utils/logger';
import { getTempDir, getUserLibraryDir } from '../../utils/paths';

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

      const acquireResource = async (
        desc: string,
        keywords: string | undefined,
        duration: number,
        indexSuffix: string,
        existingPath?: string,
        existingType?: 'video' | 'image',
      ) => {
        if (existingPath && fs.existsSync(existingPath) && fs.statSync(existingPath).size > 0) {
          log.info(
            i18nBackend.t('pipeline.step3BrollExists', {
              sceneId: escena.id,
              indexSuffix,
              path: existingPath,
            }),
          );

          return {
            file_path: existingPath,
            type:
              existingType ||
              ((filePath) => {
                const ext = fs.existsSync(filePath) ? path.extname(filePath).toLowerCase() : '';

                return ext === '.jpg' || ext === '.jpeg' || ext === '.png' ? 'image' : 'video';
              })(existingPath),
            source: escena.broll_source,
            keywords: keywords,
          };
        }

        // 1. Buscar en la biblioteca de B-Roll reutilizable
        const cachedItem = libraryRepository.findBroll(desc);
        if (
          cachedItem &&
          fs.existsSync(cachedItem.file_path) &&
          fs.statSync(cachedItem.file_path).size > 0
        ) {
          log.info(
            i18nBackend.t('pipeline.step3LibraryFound', {
              sceneId: escena.id,
              indexSuffix,
              path: cachedItem.file_path,
            }),
          );

          const baseTemp = getTempDir();
          const jobBrollDir = path.resolve(baseTemp, jobId, 'broll');

          if (!fs.existsSync(jobBrollDir)) {
            fs.mkdirSync(jobBrollDir, { recursive: true });
          }

          const fileExt = path.extname(cachedItem.file_path);
          const localBrollPath = path.join(
            jobBrollDir,
            `scene_${escena.id}${indexSuffix.replace(/[^a-zA-Z0-9_]/g, '_')}${fileExt}`,
          );

          fs.copyFileSync(cachedItem.file_path, localBrollPath);
          log.info(
            i18nBackend.t('pipeline.step3LibraryCopied', {
              sceneId: escena.id,
              indexSuffix,
              path: localBrollPath,
            }),
          );

          return {
            file_path: localBrollPath,
            type: cachedItem.type as 'video' | 'image',
            source: cachedItem.provider as any,
            keywords: keywords,
          };
        }

        log.info(
          i18nBackend.t('pipeline.step3SearchingBroll', {
            sceneId: escena.id,
            indexSuffix,
            desc: desc.substring(0, 50),
          }),
        );

        const acquired = await imageService.getBroll(
          desc,
          escena.id,
          jobId,
          duration,
          guion.options?.video?.aspect_ratio,
          keywords,
        );

        // 2. Guardar el nuevo recurso visual en la biblioteca para uso futuro (solo si no es excesivamente grande)
        try {
          const libraryDir = getUserLibraryDir();

          if (fs.existsSync(acquired.file_path)) {
            const stats = fs.statSync(acquired.file_path);
            const maxLibrarySizeBytes = 100 * 1024 * 1024; // 100 MB máx para shorts

            if (stats.size > maxLibrarySizeBytes) {
              log.warn(
                `[Step3] Archivo de escena ${escena.id} (${(stats.size / (1024 * 1024)).toFixed(1)} MB) supera el límite permitido para almacenamiento en biblioteca. No se duplicará.`,
              );
            } else {
              const fileExt = path.extname(acquired.file_path);
              const { v4: uuidv4 } = require('uuid');
              const cachedFilename = `broll_${uuidv4()}${fileExt}`;
              const cachedFilePath = path.join(libraryDir, cachedFilename);

              fs.copyFileSync(acquired.file_path, cachedFilePath);

              libraryRepository.save({
                type: acquired.type,
                text_key: desc,
                provider: (acquired as any).source ?? sceneProvider,
                file_path: cachedFilePath,
              });

              log.info(
                i18nBackend.t('pipeline.step3LibrarySaved', {
                  sceneId: escena.id,
                  indexSuffix,
                }),
              );
            }
          }
        } catch (libErr) {
          log.warn(
            i18nBackend.t('pipeline.step3LibrarySaveError', {
              sceneId: escena.id,
              indexSuffix,
              error: String(libErr),
            }),
          );
        }

        return acquired;
      };

      // Si la escena tiene múltiples brolls definidos
      if (escena.brolls && escena.brolls.length > 0) {
        const updatedBrolls = [...escena.brolls];
        const defaultDuration = escena.duracion_escena_segundos / Math.max(1, updatedBrolls.length);

        for (let bIdx = 0; bIdx < updatedBrolls.length; bIdx++) {
          const brollItem = updatedBrolls[bIdx];
          const bDuration = brollItem.duracion_segundos || defaultDuration;
          const bDesc = brollItem.descripcion_visual_broll || escena.descripcion_visual_broll;
          const bKeywords = brollItem.broll_keywords || escena.broll_keywords;

          const res = await acquireResource(
            bDesc,
            bKeywords,
            bDuration,
            `_take_${bIdx + 1}`,
            brollItem.broll_path,
            brollItem.broll_type,
          );

          updatedBrolls[bIdx] = {
            ...brollItem,
            id: brollItem.id || `broll_${bIdx}`,
            descripcion_visual_broll: bDesc,
            broll_keywords: bKeywords,
            duracion_segundos: bDuration,
            broll_path: res.file_path,
            broll_type: res.type,
            broll_source: (res as any).source ?? brollItem.broll_source ?? escena.broll_source,
            broll_provider: brollItem.broll_provider ?? sceneProvider,
          };
        }

        const primary = updatedBrolls[0];
        escenasActualizadas[i] = {
          ...escena,
          brolls: updatedBrolls,
          broll_keywords: primary.broll_keywords || escena.broll_keywords,
          broll_path: primary.broll_path,
          broll_type: primary.broll_type,
          broll_source: primary.broll_source,
          broll_provider: primary.broll_provider,
        };
      } else {
        // Escena estándar con un solo recurso visual
        const res = await acquireResource(
          escena.descripcion_visual_broll,
          escena.broll_keywords,
          escena.duracion_escena_segundos,
          '',
          escena.broll_path,
          escena.broll_type,
        );

        log.info(
          i18nBackend.t('pipeline.step3ResourceAcquired', {
            sceneId: escena.id,
            type: res.type,
            path: res.file_path,
          }),
        );

        const singleBrollItem = {
          id: 'broll_0',
          descripcion_visual_broll: escena.descripcion_visual_broll,
          broll_keywords: escena.broll_keywords || res.keywords,
          duracion_segundos: escena.duracion_escena_segundos,
          broll_path: res.file_path,
          broll_type: res.type,
          broll_source: (res as any).source ?? escena.broll_source,
          broll_provider: sceneProvider,
        };

        escenasActualizadas[i] = {
          ...escena,
          brolls: [singleBrollItem],
          broll_keywords: escena.broll_keywords || res.keywords,
          broll_path: res.file_path,
          broll_type: res.type,
          broll_source: (res as any).source ?? escena.broll_source,
        };
      }
    }

    const guionActualizado: Guion = {
      ...guion,
      escenas: escenasActualizadas,
    };

    // Guardar el guión actualizado en base de datos
    jobRepository.updateScript(jobId, guionActualizado);
    jobRepository.updateStatus(jobId, 'step3_done');

    log.info(i18nBackend.t('pipeline.stepSuccess', { step: 3 }));

    return { guion: guionActualizado };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    log.error(i18nBackend.t('pipeline.stepFailed', { step: 3, error: errMsg }));

    jobRepository.markFailed(jobId, `[Paso 3] ${errMsg}`);
    // await cleanupJobTemp(jobId);

    throw new Error(i18nBackend.t('pipeline.step3FailedTitle', { error: errMsg }));
  }
}
