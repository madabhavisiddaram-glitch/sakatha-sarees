import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // While developing, requests to /api go to the Express server.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
