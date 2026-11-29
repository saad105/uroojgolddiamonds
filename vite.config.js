import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import malabarRateHandler from './api/malabar-rate.js';

// Serves the Vercel function /api/malabar-rate during `npm run dev` / `npm run preview`
const localApi = () => {
  const mount = (server) => {
    server.middlewares.use('/api/malabar-rate', (req, res) => malabarRateHandler(req, res));
  };
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount };
};

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
});
