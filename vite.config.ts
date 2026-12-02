import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      events: path.resolve(__dirname, 'src/lib/eventsShim.ts'),
      'ketcher-macromolecules': path.resolve(__dirname, 'src/lib/macromoleculesStub.ts'),
    },
  },
  define: {
    'process.env': {},
    global: 'globalThis',
  },
  optimizeDeps: {
    include: [
      'ketcher-react',
      'ketcher-standalone',
      'ketcher-core',
      'lodash',
      'raphael',
    ],
  },
  build: {
    target: 'es2020',
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      output: {
        manualChunks: {
          openchemlib: ['openchemlib'],
          docx: ['docx', 'file-saver'],
        },
      },
    },
  },
});
