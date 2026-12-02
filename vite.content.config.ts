import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    target: 'chrome110',
    lib: {
      entry: resolve(import.meta.dirname, 'src/content/index.ts'),
      name: 'PixelMagicContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
