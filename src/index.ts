import dotenv from 'dotenv';
dotenv.config({ override: true });

import { configService } from './services/config.service';
// Inicializar config desde data/app-config.json
configService.getConfig();

import cors from 'cors';
import express, { Application } from 'express';
import fs from 'fs';
import path from 'path';
import apiRouter from './api/routes';
import { logger } from './utils/logger';

import { jobRepository } from './db/repository';

const app: Application = express();
const PORT = parseInt(process.env['PORT'] ?? '3030', 10);

// ── Middlewares ──────────────────────────────────────────────
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.headers['access-control-request-private-network']) {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);

    return;
  }

  next();
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

import {
  getDataDir,
  getLogsDir,
  getOutputDir,
  getTempDir,
  getUserAudioDir,
  getUserCatalogsDir,
} from './utils/paths';

// ── Directorios necesarios ───────────────────────────────────
const requiredDirs = [
  getOutputDir(),
  getTempDir(),
  getDataDir(),
  getLogsDir(),
  getUserAudioDir(),
  getUserCatalogsDir(),
];

for (const dir of requiredDirs) {
  if (dir && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    logger.debug(`Directorio creado: ${dir}`);
  }
}

// Resetear jobs huérfanos que hayan quedado en ejecución
jobRepository.resetRunningJobsOnStartup();

// ── Frontend estático (Angular ó Vanilla fallback) ────────────
const angularDistDir = path.join(__dirname, '..', 'frontend', 'dist', 'frontend', 'browser');
const publicDir = path.join(__dirname, '..', 'public');
const userAudioDir = getUserAudioDir();
const userCatalogsDir = getUserCatalogsDir();
const sharedDataDir = path.join(__dirname, 'shared', 'data');
const fallbackSharedDataDir = path.join(__dirname, '..', 'src', 'shared', 'data');

// Servir la carpeta de audios (primero desde datos del usuario, luego fallback público)
app.get('/audio/voices/:lang/:voice', (req, res, next) => {
  const { lang, voice } = req.params;
  const safeVoice = path.basename(voice);
  const candidates = [
    path.join(userAudioDir, 'voices', lang, safeVoice),
    path.join(publicDir, 'audio', 'voices', lang, safeVoice),
    path.join(userAudioDir, 'voices', 'es', safeVoice),
    path.join(publicDir, 'audio', 'voices', 'es', safeVoice),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.sendFile(filePath);

      return;
    }
  }

  next();
});

if (fs.existsSync(userAudioDir)) {
  app.use('/audio', express.static(userAudioDir));
}
app.use('/audio', express.static(path.join(publicDir, 'audio')));

// Servir la carpeta de datos, catálogos e i18n
if (fs.existsSync(userCatalogsDir)) {
  app.use('/data', express.static(userCatalogsDir));
}
if (fs.existsSync(sharedDataDir)) {
  app.use('/data', express.static(sharedDataDir));
} else if (fs.existsSync(fallbackSharedDataDir)) {
  app.use('/data', express.static(fallbackSharedDataDir));
}

if (fs.existsSync(angularDistDir)) {
  app.use(express.static(angularDistDir));
  logger.info(`Servidor Express listo: sirviendo aplicación Angular 22 desde ${angularDistDir}`);
} else {
  app.use(express.static(publicDir));
  logger.info(`Servidor Express listo: sirviendo frontend estático fallback desde ${publicDir}`);
}

// ── API Routes ───────────────────────────────────────────────
app.use('/api', apiRouter);

// ── Health check ─────────────────────────────────────────────
let appVersion = '0.0.0';

try {
  const pkgPath = path.resolve(__dirname, '../package.json');

  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    if (pkg.version) {
      appVersion = pkg.version;
    }
  }
} catch {
  // fallback a versión por defecto
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: appVersion,
    timestamp: new Date().toISOString(),
    providers: {
      llm: process.env['LLM_PROVIDER'] ?? 'gemini',
      tts: process.env['TTS_PROVIDER'] ?? 'gemini',
      image: process.env['IMAGE_PROVIDER'] ?? 'pexels',
    },
  });
});

// ── SPA fallback ─────────────────────────────────────────────
app.get('*', (_req, res) => {
  const indexFile = fs.existsSync(path.join(angularDistDir, 'index.html'))
    ? path.join(angularDistDir, 'index.html')
    : path.join(publicDir, 'index.html');
  res.sendFile(indexFile);
});

// ── Iniciar servidor con puerto dinámico en caso de EADDRINUSE ─────
function startServer(startPort: number, maxAttempts = 15): Promise<number> {
  return new Promise((resolve, reject) => {
    let currentPort = startPort;

    const tryListen = () => {
      const server = app.listen(currentPort, () => {
        process.env['PORT'] = String(currentPort);
        logger.info(`🚀 Short-IA corriendo en http://localhost:${currentPort}`);
        logger.info(`   LLM Provider: ${process.env['LLM_PROVIDER'] ?? 'gemini'}`);
        logger.info(`   TTS Provider: ${process.env['TTS_PROVIDER'] ?? 'gemini'}`);
        logger.info(`   Image Provider: ${process.env['IMAGE_PROVIDER'] ?? 'pexels'}`);
        logger.info(`   DB: ${process.env['DB_PATH'] ?? './data/short-ia.db'}`);

        resolve(currentPort);
      });

      server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE' && currentPort < startPort + maxAttempts) {
          logger.warn(
            `⚠️ El puerto ${currentPort} está ocupado. Probando en puerto ${currentPort + 1}...`,
          );

          currentPort++;

          tryListen();
        } else {
          logger.error(`❌ Error fatal al iniciar servidor en puerto ${currentPort}:`, err);
          reject(err);
        }
      });
    };

    tryListen();
  });
}

startServer(PORT);

export default app;
