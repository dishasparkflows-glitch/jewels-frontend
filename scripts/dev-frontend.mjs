import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const viteBin = resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');

function launch(frontendKey, port) {
  const child = spawn(
    process.execPath,
    [viteBin, '--port', String(port), '--strictPort'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        ...(frontendKey ? { VITE_FORCE_FRONTEND: frontendKey } : {}),
      },
    }
  );
  child.on('exit', (code) => {
    if (code && code !== 0) process.exitCode = code;
  });
  return child;
}

if (args.includes('--all')) {
  console.log(
    'Starting frontend-a (5173), frontend-b (5174), and frontend-c (5176) ...'
  );
  const children = [
    launch('frontend-a', 5173),
    launch('frontend-b', 5174),
    launch('frontend-c', 5176),
  ];
  const shutdown = () => {
    children.forEach((child) => child.kill());
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} else {
  const defaultPorts = {
    'frontend-a': '5173',
    'frontend-b': '5174',
    'frontend-c': '5176',
  };
  const frontendKey = args[0] || 'frontend-b';
  const port = args[1] || defaultPorts[frontendKey] || '5174';
  launch(frontendKey, port);
}
