import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative Pfade: die App läuft unter jeder Adresse und jedem Unterordner.
  base: './',
  plugins: [react(), tailwindcss()],
  worker: { format: 'es' },
  // SQLite lädt seine WASM-Datei über import.meta.url; das Vorbündeln würde diesen Pfad zerstören.
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
