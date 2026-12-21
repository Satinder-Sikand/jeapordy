import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base works for local dev, preview, and GitHub Pages regardless of repo name.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
});
