import AdmZip from 'adm-zip';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Script multiplataforma para empaquetar la extensión oficial de Chrome
 * en dist/short-ia-extension.zip y public/extension/short-ia-extension.zip.
 */
function main() {
  const rootDir = path.resolve(__dirname, '../..');
  const extensionSrcDir = path.join(rootDir, 'tools', 'chrome-extension');
  const distDir = path.join(rootDir, 'dist');
  const publicExtDir = path.join(rootDir, 'public', 'extension');

  if (!fs.existsSync(extensionSrcDir)) {
    console.error(
      `❌ [BundleExtension] No se encontró el directorio de la extensión en ${extensionSrcDir}`,
    );
    process.exit(1);
  }

  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  if (!fs.existsSync(publicExtDir)) {
    fs.mkdirSync(publicExtDir, { recursive: true });
  }

  const zip = new AdmZip();
  zip.addLocalFolder(extensionSrcDir);

  const distZipPath = path.join(distDir, 'short-ia-extension.zip');
  const publicZipPath = path.join(publicExtDir, 'short-ia-extension.zip');

  zip.writeZip(distZipPath);
  zip.writeZip(publicZipPath);

  const stats = fs.statSync(distZipPath);
  const sizeKb = (stats.size / 1024).toFixed(1);

  console.log(`✅ [BundleExtension] Extensión empaquetada exitosamente (${sizeKb} KB):`);
  console.log(` -> ${distZipPath}`);
  console.log(` -> ${publicZipPath}`);
}

main();
