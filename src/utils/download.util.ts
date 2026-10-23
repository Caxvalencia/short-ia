import axios, { AxiosRequestConfig } from 'axios';
import * as fs from 'fs';
import { logger } from './logger';

export interface DownloadOptions {
  maxSizeBytes?: number;
  timeoutMs?: number;
  jobId?: string;
  headers?: Record<string, string>;
}

/**
 * Límite por defecto para descargas de recursos multimedia de B-Roll / audio en Shorts:
 * 100 MB es más que suficiente para clips cortos de 1080p (típicamente 5-25 MB).
 * Se puede sobreescribir vía variable de entorno MAX_MEDIA_DOWNLOAD_SIZE_MB.
 */
export const DEFAULT_MAX_DOWNLOAD_SIZE_BYTES =
  (Number(process.env['MAX_MEDIA_DOWNLOAD_SIZE_MB']) || 100) * 1024 * 1024;

/**
 * Descarga un archivo multimedia por streaming aplicando límites estrictos de tamaño.
 * Si el servidor reporta un Content-Length mayor al permitido, o si el flujo de datos
 * acumulado supera el límite, la descarga se aborta inmediatamente y el archivo parcial se elimina.
 */
export async function downloadFileWithLimit(
  url: string,
  outputPath: string,
  options: DownloadOptions = {},
): Promise<void> {
  const maxSizeBytes = options.maxSizeBytes ?? DEFAULT_MAX_DOWNLOAD_SIZE_BYTES;
  const timeoutMs = options.timeoutMs ?? 60000;
  const jobId = options.jobId ?? 'global';
  const jobTag = jobId ? `[Job:${jobId.substring(0, 8)}] ` : '';

  const cleanupPartialFile = () => {
    try {
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
    } catch {
      // Ignorar error al limpiar archivo parcial
    }
  };

  const axiosConfig: AxiosRequestConfig = {
    method: 'GET',
    url,
    responseType: 'stream',
    timeout: timeoutMs,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ...(options.headers || {}),
    },
  };

  let writer: fs.WriteStream | null = null;

  try {
    const response = await axios(axiosConfig);

    // 1. Validar Content-Length si el servidor lo proporciona
    const contentLengthHeader = response.headers['content-length'];
    if (contentLengthHeader) {
      const contentLength = parseInt(String(contentLengthHeader), 10);

      if (!isNaN(contentLength) && contentLength > maxSizeBytes) {
        const sizeMb = (contentLength / (1024 * 1024)).toFixed(1);
        const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);

        throw new Error(
          `El archivo remoto es demasiado grande para un video short (${sizeMb} MB). El límite máximo es ${maxMb} MB.`,
        );
      }
    }

    // 2. Transmitir monitoreando el tamaño acumulado
    writer = fs.createWriteStream(outputPath);
    let downloadedBytes = 0;
    let sizeExceeded = false;

    await new Promise<void>((resolve, reject) => {
      const stream = response.data;

      stream.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;

        if (downloadedBytes > maxSizeBytes && !sizeExceeded) {
          sizeExceeded = true;
          const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);

          logger.warn(
            `[DownloadUtil] ${jobTag}Descarga cancelada: se superó el límite de ${maxMb} MB desde ${url}`,
          );

          // Destruir el stream para cortar la conexión HTTP
          stream.destroy(
            new Error(
              `Descarga interrumpida: el archivo superó el límite máximo de ${maxMb} MB para videos cortos.`,
            ),
          );
        }
      });

      stream.pipe(writer!);

      stream.on('error', (err: any) => {
        writer?.close();
        cleanupPartialFile();
        reject(err);
      });

      writer!.on('finish', () => {
        if (sizeExceeded) {
          cleanupPartialFile();
          const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);

          reject(
            new Error(
              `Descarga interrumpida: el archivo superó el límite máximo de ${maxMb} MB para videos cortos.`,
            ),
          );
        } else {
          resolve();
        }
      });

      writer!.on('error', (err) => {
        writer?.close();
        cleanupPartialFile();
        reject(err);
      });
    });
  } catch (err: any) {
    if (writer) {
      try {
        writer.close();
      } catch {
        // Ignorar
      }
    }
    cleanupPartialFile();

    const msg = err?.message ?? String(err);
    logger.warn(`[DownloadUtil] ${jobTag}Error al descargar desde ${url}: ${msg}`);
    throw new Error(`Error descargando recurso multimedia: ${msg}`);
  }
}
