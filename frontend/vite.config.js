import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser talks to /api/v1 on the Vite origin; Vite forwards it to the NestJS backend.
// (Change the target if your backend runs on a different port.)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
});
