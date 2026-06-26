import fs from 'fs';
import path from 'path';
import { logger } from './logger';

/**
 * Elimina todos los archivos temporales de un job.
 * Se llama cuando un paso falla para dejar el sistema limpio.
 */
export async function cleanupJobTemp(jobId: string): Promise<void> {
  const tempDir = path.join(
    process.env['TEMP_DIR'] ?? './temp',
    jobId
  );

  try {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      logger.info(`Carpeta temporal eliminada: ${tempDir}`, { jobId });
    }
  } catch (err) {
    logger.error(`Error al limpiar carpeta temporal: ${tempDir}`, {
      jobId,
      error: err,
    });
  }
}

/**
 * Asegura que los directorios necesarios para un job existan.
 */
export function ensureJobDirs(jobId: string): {
  tempDir: string;
  audioDir: string;
  brollDir: string;
  processedDir: string;
  outputDir: string;
} {
  const baseTemp = process.env['TEMP_DIR'] ?? './temp';
  const baseOutput = process.env['OUTPUT_DIR'] ?? './output';

  const dirs = {
    tempDir: path.join(baseTemp, jobId),
    audioDir: path.join(baseTemp, jobId, 'audio'),
    brollDir: path.join(baseTemp, jobId, 'broll'),
    processedDir: path.join(baseTemp, jobId, 'processed'),
    outputDir: path.join(baseOutput),
  };

  for (const dir of Object.values(dirs)) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  return dirs;
}

/**
 * Verifica que un archivo existe y tiene tamaño mayor a 0.
 */
export function assertFileExists(filePath: string, label?: string): void {
  const name = label ?? filePath;
  if (!fs.existsSync(filePath)) {
    throw new Error(`Archivo no encontrado: ${name} (${filePath})`);
  }
  const stats = fs.statSync(filePath);
  if (stats.size === 0) {
    throw new Error(`Archivo vacío: ${name} (${filePath})`);
  }
}
