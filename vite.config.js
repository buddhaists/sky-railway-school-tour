import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' 讓打包後的網站可以放在任何子資料夾（例如 GitHub Pages）
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
