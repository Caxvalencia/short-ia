import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Asegura que el directorio de logs exista
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Formato para la consola (con colores)
const consoleFormat = printf(({ level, message, timestamp: ts, jobId, step, ...meta }) => {
  const jobTag = jobId ? ` [Job:${String(jobId).slice(0, 8)}]` : '';
  const stepTag = step ? ` [${step}]` : '';
  const metaStr = Object.keys(meta).length ? `\n  ${JSON.stringify(meta, null, 2)}` : '';
  return `${ts as string} ${level}${jobTag}${stepTag}: ${message as string}${metaStr}`;
});

// Formato para archivos (JSON estructurado)
const fileFormat = combine(
  timestamp(),
  errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), errors({ stack: true })),
  transports: [
    // Consola con colores
    new winston.transports.Console({
      format: combine(colorize(), consoleFormat),
    }),
    // Archivo de logs general
    new winston.transports.File({
      filename: path.join(logsDir, 'app.log'),
      format: fileFormat,
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
    }),
    // Archivo solo de errores
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
  ],
});

/**
 * Crea un logger contextual para un job específico.
 * Añade automáticamente jobId y step a todos los logs.
 */
export function createJobLogger(jobId: string, step?: string) {
  return logger.child({ jobId, step });
}

export default logger;
