const { spawn } = require('node:child_process');
const electron = require('electron');
const path = require('node:path');

const env = {
  ...process.env,
  NODE_ENV: 'development',
  NODE_OPTIONS: '-r ts-node/register',
  TS_NODE_COMPILER_OPTIONS: JSON.stringify({ module: 'commonjs' }),
};

delete env.ELECTRON_RUN_AS_NODE;
delete env.ELECTRON_NO_ATTACH_CONSOLE;

const mainPath = path.resolve(__dirname, 'main.ts');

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
