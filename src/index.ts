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
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Directorios necesarios ───────────────────────────────────
const requiredDirs = [
  process.env['OUTPUT_DIR'] ?? './output',
  process.env['TEMP_DIR'] ?? './temp',
  './data',
  './logs',
];

for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    logger.debug(`Directorio creado: ${dir}`);
  }
}

// Resetear jobs huérfanos que hayan quedado en ejecución
jobRepository.resetRunningJobsOnStartup();

// ── Frontend estático (Angular ó Vanilla fallback) ────────────
const angularDistDir = path.join(__dirname, '..', 'frontend', 'dist', 'frontend', 'browser');
const publicDir = path.join(__dirname, '..', 'public');

// Servir siempre la carpeta de audios públicos (previews de voces, etc.)
app.use('/audio', express.static(path.join(publicDir, 'audio')));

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
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '0.1.0',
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

// ── Iniciar servidor ─────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🚀 Short-IA corriendo en http://localhost:${PORT}`);
  logger.info(`   LLM Provider: ${process.env['LLM_PROVIDER'] ?? 'gemini'}`);
  logger.info(`   TTS Provider: ${process.env['TTS_PROVIDER'] ?? 'gemini'}`);
  logger.info(`   Image Provider: ${process.env['IMAGE_PROVIDER'] ?? 'pexels'}`);
  logger.info(`   DB: ${process.env['DB_PATH'] ?? './data/short-ia.db'}`);
});

export default app;
