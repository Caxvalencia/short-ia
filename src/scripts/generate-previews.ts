import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";
import { GeminiTTSService } from "../services/gemini-tts.service";

dotenv.config();

const voices = [
  "Zephyr",
  "Kore",
  "Aoede",
  "Leda",
  "Pulcherrima",
  "Puck",
  "Charon",
  "Fenrir",
  "Orus",
  "Schedar",
  "Gacrux",
  "Sadaltager"
];

async function main() {
  const tts = new GeminiTTSService();
  const outputDir = path.resolve(__dirname, "../../public/audio/voices");

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  for (const voice of voices) {
    const text = `Hola, este es un preview de la voz ${voice} en Short I A.`;
    const dest = path.join(outputDir, `${voice.toLowerCase()}.mp3`);
    
    if (fs.existsSync(dest)) {
      console.log(`Voz ${voice} ya existe en ${dest}, omitiendo.`);
      continue;
    }
    
    console.log(`Generando preview para la voz ${voice}...`);
    const jobId = `preview-gen-${voice.toLowerCase()}`;
    try {
      const result = await tts.generateAudio(text, 1, jobId, voice);
      await fs.promises.copyFile(result.file_path, dest);
      console.log(`Guardado preview de ${voice} exitosamente.`);
    } catch (err) {
      console.error(`Error generando preview para ${voice}:`, err);
    } finally {
      // Limpiar carpeta temporal del job
      const tempDir = process.env["TEMP_DIR"] ?? "./temp";
      await fs.promises
        .rm(path.resolve(tempDir, jobId), { recursive: true, force: true })
        .catch(() => {});
    }
  }
  console.log("Proceso de generación de voces finalizado.");
}

main().catch(console.error);
