import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

/* Phones only give a web page the camera on https, so the dev server runs on
   https. `host: true` lets a phone on the same Wi-Fi open https://<this-PC's-IP>:5200 */
export default defineConfig({
  base: './',
  plugins: [basicSsl()],
  server: { port: 5200, strictPort: true, host: true },
  preview: { port: 5201, host: true },
  build: {
    rollupOptions: { input: { main: 'index.html', card: 'card/index.html' } },
    chunkSizeWarningLimit: 4000, /* MindAR brings TensorFlow.js: big but needed */
  },
});
