import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    assetsDir: 'app',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@xyflow/react') || id.includes('@xyflow/system')) return 'xyflow';
          if (id.includes('motion') || id.includes('framer-motion')) return 'motion';
          if (id.includes('node_modules')) return 'vendor';
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
