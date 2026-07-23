import { Guion, Job, JobCreateInput, JobRuntimeOptions, JobStatus } from '../types/script.types';
import { normalizeRuntimeOptions } from '../utils/render-options';
import { getDb } from './schema';

// DTO interno (tal como se almacena en SQLite)
interface JobRow {
  id: string;
  topic: string;
  status: string;
  script_json: string | null;
  llm_provider: string | null;
  tts_provider: string | null;
  image_provider: string | null;
  options_json: string | null;
  output_path: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

function rowToJob(row: JobRow): Job {
  return {
    id: row.id,
    topic: row.topic,
    status: row.status as JobStatus,
    script_json: row.script_json ? (JSON.parse(row.script_json) as Guion) : null,
    llm_provider: row.llm_provider,
    tts_provider: row.tts_provider,
    image_provider: row.image_provider,
    options_json: row.options_json ? (JSON.parse(row.options_json) as JobRuntimeOptions) : null,
    output_path: row.output_path,
    error: row.error,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export const jobRepository = {
  create(id: string, input: JobCreateInput): Job {
    const db = getDb();
    const options = normalizeRuntimeOptions(input);
    const stmt = db.prepare(`
      INSERT INTO jobs (id, topic, status, llm_provider, tts_provider, image_provider, options_json)
      VALUES (?, ?, 'pending', ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      input.topic,
      input.llm_provider ?? null,
      input.tts_provider ?? null,
      input.image_provider ?? null,
      JSON.stringify(options),
    );
    return this.findById(id)!;
  },

  findById(id: string): Job | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as unknown as
      | JobRow
      | undefined;
    return row ? rowToJob(row) : null;
  },

  findAll(): Job[] {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM jobs ORDER BY created_at DESC LIMIT 100')
      .all() as unknown as JobRow[];

    return rows.map(rowToJob);
  },

  updateStatus(id: string, status: JobStatus, error?: string): void {
    const db = getDb();

    db.prepare(
      `
      UPDATE jobs
      SET status = ?, error = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(status, error ?? null, id);
  },

  updateScript(id: string, script: Guion): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET script_json = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(JSON.stringify(script), id);
  },

  updateOptions(id: string, options: JobRuntimeOptions): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET options_json = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(JSON.stringify(options), id);
  },

  updateOutputPath(id: string, outputPath: string): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET output_path = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(outputPath, id);
  },

  markDone(id: string, outputPath: string): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET status = 'done', output_path = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(outputPath, id);
  },

  markFailed(id: string, error: string): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET status = 'failed', error = ?, updated_at = datetime('now')
      WHERE id = ?
    `,
    ).run(error, id);
  },

  deleteById(id: string): void {
    const db = getDb();
    db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  },

  resetRunningJobsOnStartup(): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE jobs
      SET status = 'failed', 
          error = '[Sistema] Proceso de generación interrumpido inesperadamente (ej. reinicio de servidor)', 
          updated_at = datetime('now')
      WHERE status NOT IN ('done', 'failed', 'step1_done', 'pending')
    `,
    ).run();
  },
};

export const settingsRepository = {
  getSetting(key: string): { value: string; is_secret: boolean } | null {
    const db = getDb();
    const row = db
      .prepare('SELECT value, is_secret FROM system_settings WHERE key = ?')
      .get(key) as { value: string; is_secret: number } | undefined;

    if (!row) return null;

    return {
      value: row.value,
      is_secret: Boolean(row.is_secret),
    };
  },

  getAllSettings(): Record<string, { value: string; is_secret: boolean }> {
    const db = getDb();
    const rows = db.prepare('SELECT key, value, is_secret FROM system_settings').all() as Array<{
      key: string;
      value: string;
      is_secret: number;
    }>;
    const result: Record<string, { value: string; is_secret: boolean }> = {};

    for (const row of rows) {
      result[row.key] = {
        value: row.value,
        is_secret: Boolean(row.is_secret),
      };
    }

    return result;
  },

  setSetting(key: string, value: string, isSecret: boolean = false): void {
    const db = getDb();
    db.prepare(
      `
      INSERT INTO system_settings (key, value, is_secret, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        is_secret = excluded.is_secret,
        updated_at = datetime('now')
    `,
    ).run(key, value, isSecret ? 1 : 0);
  },
};
