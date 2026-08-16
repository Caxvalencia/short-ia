import dotenv from 'dotenv';
dotenv.config({ override: true });

import fs from 'fs';
import path from 'path';
import { pipelineOrchestrator } from './pipeline/pipeline.orchestrator';
import { jobRepository } from './db/repository';
import { Escena, Guion, JobCreateInput } from './types/script.types';

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const topic = args['topic'];
  if (!topic) {
    throw new Error(
      'Uso: pnpm cli --topic "Tema" [--auto] [--variations 3] [--local-materials ./clips]',
    );
  }

  const variations = clamp(parseInt(args['variations'] ?? '1', 10), 1, 5);
  const topics = Array.from({ length: variations }, (_, index) =>
    variations === 1 ? topic : `${topic} (variación ${index + 1})`,
  );

  for (const currentTopic of topics) {
    const input: JobCreateInput = {
      topic: currentTopic,
      auto_mode: args['auto'] === 'true' || args['auto'] === '1',
      language: args['language'],
      tone: args['tone'],
      llm_provider: args['llm'] as any,
      tts_provider: args['tts'] as any,
      image_provider: args['image'] as any,
      aspect_ratio: args['aspect-ratio'] as any,
      target_duration_seconds: optionalNumber(args['duration']),
      num_scenes: optionalNumber(args['scenes']),
      clip_duration_seconds: optionalNumber(args['clip-duration']),
    };

    const job = pipelineOrchestrator.createJob(input);
    const localMaterials = args['local-materials'];

    if (localMaterials) {
      await pipelineOrchestrator.run(job.id, currentTopic, { ...input, auto_mode: false });
      const refreshed = jobRepository.findById(job.id);
      if (!refreshed?.script_json) throw new Error(`No se pudo generar guion para job ${job.id}`);
      const script = attachLocalMaterials(refreshed.script_json, localMaterials, job.id);
      jobRepository.updateScript(job.id, script);
      await pipelineOrchestrator.resume(job.id, script, { ...input, auto_mode: true });
    } else {
      await pipelineOrchestrator.run(job.id, currentTopic, input);
    }

    const done = jobRepository.findById(job.id);
    console.log(`${job.id} ${done?.status} ${done?.output_path ?? ''}`);
  }
}

function attachLocalMaterials(script: Guion, dir: string, jobId: string): Guion {
  if (!script) throw new Error('Script vacío');
  const resolvedDir = path.resolve(dir);
  const files = fs
    .readdirSync(resolvedDir)
    .filter((file) => /\.(mp4|mov|m4v|jpg|jpeg|png|webp)$/i.test(file))
    .map((file) => path.join(resolvedDir, file));
  if (files.length === 0) throw new Error(`No hay materiales válidos en ${resolvedDir}`);

  return {
    ...script,
    escenas: script.escenas.map((escena, index): Escena => {
      const file = files[index % files.length]!;
      const ext = path.extname(file).toLowerCase();
      const brollType: Escena['broll_type'] = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext)
        ? 'image'
        : 'video';
      return {
        ...escena,
        broll_path: file,
        broll_type: brollType,
        broll_source: 'local',
        broll_preprocessed_path: undefined,
      };
    }),
  };
}

function parseArgs(argv: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      result[key] = 'true';
    } else {
      result[key] = next;
      i++;
    }
  }
  return result;
}

function optionalNumber(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
