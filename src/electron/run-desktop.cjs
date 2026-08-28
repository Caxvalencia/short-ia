const { spawn, execSync } = require('node:child_process');
const electron = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const projectRoot = path.resolve(__dirname, '../..');
try {
  require('dotenv').config({ path: path.join(projectRoot, '.env'), override: true });
} catch {}

// 1. Asegurar compilación de backend, electron main, preload y splash.html
try {
  execSync('npx tsc && npx tsc -p tsconfig.preload.json && npx tsc-alias', {
    cwd: projectRoot,
    stdio: 'inherit',
  });

  const distSplash = path.join(projectRoot, 'dist/electron/splash.html');
  const srcSplash = path.join(projectRoot, 'src/electron/splash.html');
  fs.mkdirSync(path.dirname(distSplash), { recursive: true });
  fs.copyFileSync(srcSplash, distSplash);
} catch (err) {
  console.error('[Electron Dev] Error al compilar TypeScript de Electron:', err);
}

const env = {
  ...process.env,
  NODE_ENV: 'development',
};

delete env.ELECTRON_RUN_AS_NODE;
delete env.ELECTRON_NO_ATTACH_CONSOLE;

const mainPath = path.resolve(projectRoot, 'dist/electron/main.js');

const child = spawn(electron, [mainPath], {
  env,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
