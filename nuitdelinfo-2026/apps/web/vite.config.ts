import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// In dev, Vite serves the UI and proxies /api and /health to the Express server.
// In production the API serves the built files itself (single service).
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      manifest: {
        name: 'Le Musée des Mémoires du Futur',
        short_name: 'Mémoires du Futur',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#10100f',
        theme_color: '#10100f',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,ico,png,jpg,jpeg,webp,webmanifest}'],
      },
    }),
  ],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
});
