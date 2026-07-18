import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Asegura que el directorio de logs exista
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Búfer en memoria para los logs en tiempo real por jobId
export interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
  step?: string;
}
export const jobLogsMemory = new Map<string, LogEntry[]>();

// Formato personalizado para interceptar y guardar logs de jobs en memoria
const memoryFormat = winston.format((info: any) => {
  const jobId = info.jobId;
  const timestamp = info.timestamp;
  const level = info.level;
  const message = info.message;
  const step = info.step;

  if (jobId && typeof jobId === 'string') {
    if (!jobLogsMemory.has(jobId)) {
      jobLogsMemory.set(jobId, []);
    }

    const logs = jobLogsMemory.get(jobId)!;

    logs.push({
      timestamp: typeof timestamp === 'string' ? timestamp : new Date().toISOString(),
      level: typeof level === 'string' ? level : 'info',
      message: typeof message === 'string' ? message : String(message ?? ''),
      step: typeof step === 'string' ? step : undefined,
    });

    // Limitar a los últimos 500 logs para evitar fugas de memoria
    if (logs.length > 500) {
      logs.shift();
    }
  }

  return info;
});

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Formato para la consola (con colores)
const consoleFormat = printf(({ level, message, timestamp: ts, jobId, step, ...meta }) => {
  const jobTag = jobId ? ` [Job:${String(jobId).slice(0, 8)}]` : '';
  const stepTag = step ? ` [${step}]` : '';
  const metaStr = Object.keys(meta).length ? `\n  ${JSON.stringify(meta, null, 2)}` : '';

  return `${ts as string} ${level}${jobTag}${stepTag}: ${message as string}${metaStr}`;
});

// Formato para archivos (JSON estructurado)
const fileFormat = combine(timestamp(), errors({ stack: true }), winston.format.json());

export const logger = winston.createLogger({
  level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
  format: combine(
    memoryFormat(), // Interceptar logs primero para guardarlos en memoria
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
  ),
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
