import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(__dirname, 'client'),
  publicDir: resolve(__dirname, 'client/public'),
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'client/index.html'),
        about: resolve(__dirname, 'client/about.html'),
        treatments: resolve(__dirname, 'client/treatments.html'),
        technology: resolve(__dirname, 'client/technology.html'),
        heartHealth: resolve(__dirname, 'client/heart-health.html'),
        podcast: resolve(__dirname, 'client/podcast.html'),
        bookAppointment: resolve(__dirname, 'client/book-appointment.html'),
        home_v2: resolve(__dirname, 'client/home_v2.html'),
        admin: resolve(__dirname, 'client/admin.html')
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
