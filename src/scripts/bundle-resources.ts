import AdmZip from 'adm-zip';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Cross-platform script to bundle ALL external application resources
 * (audio .mp3 samples, JSON data catalogs, i18n translations, and the Chrome extension)
 * into a single unified archive `dist/resources-pack.zip` for distribution and CDN.
 */
function main() {
  const rootDir = path.resolve(__dirname, '../..');
  const publicVoicesDir = path.join(rootDir, 'public', 'audio', 'voices');
  const sharedDataDir = path.join(rootDir, 'src', 'shared', 'data');
  const distExtDir = path.join(rootDir, 'dist', 'extension');
  const distExtZip = path.join(rootDir, 'dist', 'short-ia-extension.zip');
  const outputDir = path.join(rootDir, 'dist');
  const outputZipPath = path.join(outputDir, 'resources-pack.zip');

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const zip = new AdmZip();

  // 1. Add voice audio previews
  if (fs.existsSync(publicVoicesDir)) {
    console.log(`[BundleResources] Adding voice previews directory from: ${publicVoicesDir}`);
    zip.addLocalFolder(publicVoicesDir, 'audio/voices');
  } else {
    console.warn(`[BundleResources] Voice previews directory not found at ${publicVoicesDir}`);
  }

  // 2. Add JSON data catalogs and i18n
  if (fs.existsSync(sharedDataDir)) {
    console.log(
      `[BundleResources] Adding data catalogs and i18n translations from: ${sharedDataDir}`,
    );
    zip.addLocalFolder(sharedDataDir, 'data');
  }

  // 3. Add compiled Chrome extension directory
  if (fs.existsSync(distExtDir)) {
    console.log(`[BundleResources] Adding Chrome extension from: ${distExtDir}`);
    zip.addLocalFolder(distExtDir, 'extension');
  }

  // 4. Add Chrome extension zip archive for direct downloads
  if (fs.existsSync(distExtZip)) {
    zip.addLocalFile(distExtZip, '', 'short-ia-extension.zip');
  }

  // 5. Add version metadata
  const packageJsonPath = path.join(rootDir, 'package.json');
  let appVersion = '1.0.0';
  if (fs.existsSync(packageJsonPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      appVersion = pkg.version || appVersion;
    } catch {}
  }

  const manifest = {
    version: appVersion,
    generatedAt: new Date().toISOString(),
    contents: ['audio/voices', 'data', 'extension', 'short-ia-extension.zip'],
  };
  zip.addFile('version.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf-8'));

  // 6. Write final ZIP archive
  zip.writeZip(outputZipPath);

  // Write legacy voices-pack.zip for backwards compatibility
  const legacyVoicesZip = path.join(outputDir, 'voices-pack.zip');
  zip.writeZip(legacyVoicesZip);

  const stats = fs.statSync(outputZipPath);
  const sizeKb = (stats.size / 1024).toFixed(1);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

  console.log(`\n✅ Unified resources pack successfully generated:`);
  console.log(`📍 Path: ${outputZipPath}`);
  console.log(`📦 Size: ${sizeKb} KB (${sizeMb} MB)`);
}

main();
