import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { GeminiTTSService } from '../services/gemini-tts.service';

import { AppLanguage } from '../shared/app-constants';

dotenv.config();

const voices = [
  'Zephyr',
  'Kore',
  'Aoede',
  'Leda',
  'Pulcherrima',
  'Puck',
  'Charon',
  'Fenrir',
  'Orus',
  'Schedar',
  'Gacrux',
  'Sadaltager',
];

const languages: { code: AppLanguage; template: string }[] = [
  {
    code: AppLanguage.SPANISH,
    template: 'Hola, este es un preview de la voz {voice} en Short-IA.',
  },
  {
    code: AppLanguage.ENGLISH,
    template: 'Hello, this is a voice preview for {voice} in Short-IA.',
  },
  { code: AppLanguage.PORTUGUESE, template: 'Olá, esta é uma prévia da voz {voice} no Short-IA.' },
];

async function main() {
  const tts = new GeminiTTSService();
  const baseDir = path.resolve(__dirname, '../../public/audio/voices');

  for (const lang of languages) {
    const outputDir = path.join(baseDir, lang.code);

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    for (const voice of voices) {
      const text = lang.template.replace('{voice}', voice);
      const dest = path.join(outputDir, `${voice.toLowerCase()}.mp3`);

      if (fs.existsSync(dest)) {
        console.log(`[${lang.code}] Voz ${voice} ya existe en ${dest}, omitiendo.`);

        continue;
      }

      console.log(`[${lang.code}] Generando preview para la voz ${voice}...`);
      const jobId = `preview-gen-${lang.code}-${voice.toLowerCase()}`;

      try {
        const result = await tts.generateAudio(text, 1, jobId, voice);

        await fs.promises.copyFile(result.file_path, dest);

        console.log(`[${lang.code}] Guardado preview de ${voice} exitosamente.`);
      } catch (err) {
        console.error(`[${lang.code}] Error generando preview para ${voice}:`, err);
      } finally {
        const tempDir = process.env['TEMP_DIR'] ?? './temp';

        await fs.promises
          .rm(path.resolve(tempDir, jobId), { recursive: true, force: true })
          .catch(() => {});
      }
    }
  }

  console.log('Proceso de generación multilingüe de voces finalizado.');
}

main().catch(console.error);
