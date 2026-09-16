import AdmZip from 'adm-zip';
import * as esbuild from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Cross-platform script to build the Chrome extension in TypeScript
 * and package it into dist/extension/ and dist/short-ia-extension.zip.
 */
async function main() {
  const rootDir = path.resolve(__dirname, '../..');
  const extensionDir = path.join(rootDir, 'extension');
  const distExtDir = path.join(rootDir, 'dist', 'extension');
  const distDir = path.join(rootDir, 'dist');

  if (!fs.existsSync(extensionDir)) {
    console.error(`❌ [BundleExtension] Source extension directory not found at ${extensionDir}`);
    process.exit(1);
  }

  // Ensure output directories exist
  for (const dir of [distExtDir, distDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const isDev = process.argv.includes('--dev') || process.argv.includes('--no-minify');
  const shouldMinify = !isDev;

  console.log(
    `📦 [BundleExtension] Compiling extension TypeScript (${shouldMinify ? 'Production - Minified & Obfuscated' : 'Development - Readable'})...`,
  );

  // 1. Compile with esbuild to dist/extension/
  await esbuild.build({
    entryPoints: {
      background: path.join(extensionDir, 'src', 'background', 'index.ts'),
      isolated: path.join(extensionDir, 'src', 'isolated', 'index.ts'),
      content: path.join(extensionDir, 'src', 'content', 'index.ts'),
      popup: path.join(extensionDir, 'src', 'popup', 'popup.ts'),
    },
    outdir: distExtDir,
    bundle: true,
    target: 'es2022',
    format: 'iife',
    sourcemap: isDev,
    minify: shouldMinify,
    minifyWhitespace: shouldMinify,
    minifyIdentifiers: shouldMinify,
    minifySyntax: shouldMinify,
    legalComments: shouldMinify ? 'none' : 'inline',
    treeShaking: true,
    drop: shouldMinify ? ['debugger'] : [],
  });

  // 2. Copy manifest.json, popup.html and icons to dist/extension/
  fs.copyFileSync(path.join(extensionDir, 'manifest.json'), path.join(distExtDir, 'manifest.json'));
  if (fs.existsSync(path.join(extensionDir, 'src', 'popup', 'popup.html'))) {
    fs.copyFileSync(
      path.join(extensionDir, 'src', 'popup', 'popup.html'),
      path.join(distExtDir, 'popup.html'),
    );
  }

  if (fs.existsSync(path.join(extensionDir, 'assets', 'icon48.png'))) {
    fs.copyFileSync(
      path.join(extensionDir, 'assets', 'icon48.png'),
      path.join(distExtDir, 'icon48.png'),
    );
  }

  if (fs.existsSync(path.join(extensionDir, 'assets', 'icon128.png'))) {
    fs.copyFileSync(
      path.join(extensionDir, 'assets', 'icon128.png'),
      path.join(distExtDir, 'icon128.png'),
    );
  }

  // 3. Package dist/extension/ into a single ZIP
  const zip = new AdmZip();
  zip.addLocalFolder(distExtDir);

  const distZipPath = path.join(distDir, 'short-ia-extension.zip');
  zip.writeZip(distZipPath);

  const stats = fs.statSync(distZipPath);
  const sizeKb = (stats.size / 1024).toFixed(1);

  console.log(`✅ [BundleExtension] Extension compiled and packaged successfully (${sizeKb} KB):`);
  console.log(` -> Unpacked folder for Chrome: ${distExtDir}`);
  console.log(` -> ZIP archive: ${distZipPath}`);
}

main().catch((err) => {
  console.error('❌ [BundleExtension] Error during build/packaging:', err);
  process.exit(1);
});
