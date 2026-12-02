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

if (args.includes('--both')) {
  console.log('Starting frontend-a on http://localhost:5173 and frontend-b on http://localhost:5174 ...');
  const a = launch('frontend-a', 5173);
  const b = launch('frontend-b', 5174);
  const shutdown = () => {
    a.kill();
    b.kill();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} else {
  const frontendKey = args[0] || 'frontend-b';
  const port = args[1] || (frontendKey === 'frontend-a' ? '5173' : '5174');
  launch(frontendKey, port);
}
