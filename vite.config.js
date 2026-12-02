import process from 'node:process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const forcedFrontend = process.env.VITE_FORCE_FRONTEND || '';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  cacheDir: forcedFrontend ? `node_modules/.vite-${forcedFrontend}` : 'node_modules/.vite',
  server: {
    host: true,
    port: 5173,
    watch: {
      ignored: [
        '**/.git/**',
        '**/node_modules/**',
        '**/dist/**',
        '**/.vite-check/**',
        '**/.vite*/**',
      ],
    },
    headers: {
      'Permissions-Policy': 'unload=(*)',
    },
  },
});
