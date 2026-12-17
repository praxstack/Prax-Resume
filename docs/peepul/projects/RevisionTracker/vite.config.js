import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Use relative paths for portability
  build: {
    outDir: 'dist'
  }
});
