import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.VITE_REPLICATE_API_KEY': JSON.stringify(process.env.VITE_REPLICATE_API_KEY)
  },
  optimizeDeps: {
    include: ['tesseract.js']
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/]
    }
  },
  resolve: {
    alias: {
      'tesseract.js': 'tesseract.js/dist/tesseract.min.js'
    }
  }
});