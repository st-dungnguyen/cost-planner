import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the static build works from any sub-path (GitHub Pages, Netlify, a USB stick…)
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173 },
});
