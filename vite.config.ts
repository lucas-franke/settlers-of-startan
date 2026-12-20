import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative, so the build works from any folder, such as a GitHub Pages project site.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // The new worker takes over quietly; with only this script, the open page is not reloaded.
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        name: 'Settlers of Startan',
        short_name: 'Startan',
        description: 'Faire Zufallskarten mit Aufbauanleitung',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#1f6f8b',
        background_color: '#1f6f8b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
