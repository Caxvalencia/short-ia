import AdmZip from 'adm-zip';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Script para empaquetar los assets de la app (audios .mp3, modelos y traducciones .json)
 * en un archivo comprimido voices-pack.zip para distribución y CDN.
 */
function main() {
  const rootDir = path.resolve(__dirname, '../..');
  const publicVoicesDir = path.join(rootDir, 'public', 'audio', 'voices');
  const sharedDataDir = path.join(rootDir, 'src', 'shared', 'data');
  const outputDir = path.join(rootDir, 'dist');
  const outputZipPath = path.join(outputDir, 'voices-pack.zip');

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const zip = new AdmZip();

  // 1. Agregar audios de voces
  if (fs.existsSync(publicVoicesDir)) {
    console.log(`[BundleAssets] Agregando directorio de voces desde: ${publicVoicesDir}`);
    zip.addLocalFolder(publicVoicesDir, 'audio/voices');
  } else {
    console.warn(`[BundleAssets] Directorio de voces no encontrado en ${publicVoicesDir}`);
  }

  // 2. Agregar catálogos JSON (modelos, voces e i18n)
  if (fs.existsSync(sharedDataDir)) {
    console.log(`[BundleAssets] Agregando catálogos y traducciones i18n desde: ${sharedDataDir}`);
    zip.addLocalFolder(sharedDataDir, 'data');
  }

  // 3. Escribir archivo ZIP final
  zip.writeZip(outputZipPath);

  const stats = fs.statSync(outputZipPath);
  const sizeKb = (stats.size / 1024).toFixed(1);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

  console.log(`\n✅ Paquete de assets generado exitosamente:`);
  console.log(`📍 Ruta: ${outputZipPath}`);
  console.log(`📦 Tamaño: ${sizeKb} KB (${sizeMb} MB)`);
}

main();
