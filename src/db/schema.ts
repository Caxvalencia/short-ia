import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { logger } from '../utils/logger';
import { getDataDir } from '../utils/paths';

function resolveDbPath(): string {
  const envPath = process.env['DB_PATH'];

  if (envPath && path.isAbsolute(envPath)) {
    return envPath;
  }

  return path.join(getDataDir(), 'short-ia.db');
}

const DB_PATH = resolveDbPath();

// Asegura que el directorio de la base de datos exista
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let _db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!_db) {
    _db = new DatabaseSync(DB_PATH);

    logger.debug(`Base de datos SQLite abierta en: ${DB_PATH}`);

    try {
      _db.exec('PRAGMA journal_mode = WAL;');
      _db.exec('PRAGMA synchronous = NORMAL;');
    } catch {}

    initSchema(_db);
  }
  return _db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id             TEXT PRIMARY KEY,
      topic          TEXT NOT NULL,
      status         TEXT NOT NULL DEFAULT 'pending',
      script_json    TEXT,
      llm_provider   TEXT,
      tts_provider   TEXT,
      image_provider TEXT,
      options_json    TEXT,
      output_path    TEXT,
      error          TEXT,
      created_at     TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_library (
      id          TEXT PRIMARY KEY,
      type        TEXT NOT NULL,
      text_key    TEXT NOT NULL,
      provider    TEXT NOT NULL,
      file_path   TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key         TEXT PRIMARY KEY,
      value       TEXT NOT NULL,
      is_secret   INTEGER NOT NULL DEFAULT 0,
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_status  ON jobs(status);
    CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at);
    CREATE INDEX IF NOT EXISTS idx_media_library_broll ON media_library(text_key);
  `);

  const columns = db.prepare('PRAGMA table_info(jobs)').all() as unknown as Array<{ name: string }>;
  const columnNames = new Set(columns.map((column) => column.name));

  if (!columnNames.has('llm_provider')) {
    db.exec('ALTER TABLE jobs ADD COLUMN llm_provider TEXT;');
  }
  if (!columnNames.has('tts_provider')) {
    db.exec('ALTER TABLE jobs ADD COLUMN tts_provider TEXT;');
  }
  if (!columnNames.has('image_provider')) {
    db.exec('ALTER TABLE jobs ADD COLUMN image_provider TEXT;');
  }
  if (!columnNames.has('options_json')) {
    db.exec('ALTER TABLE jobs ADD COLUMN options_json TEXT;');
  }

  logger.debug('Schema de SQLite inicializado');
}
