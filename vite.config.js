import { defineConfig } from 'vite';
export default defineConfig({ base: './', publicDir: process.env.OETEL_LOS ? false : 'public', worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
