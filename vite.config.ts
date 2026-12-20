import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The site lives at https://natanelaz.github.io/baktana/
export default defineConfig({
  base: '/baktana/',
  define: { __APP_VERSION__: JSON.stringify(new Date().toISOString().slice(0, 16)) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,json}'], maximumFileSizeToCacheInBytes: 4_000_000 },
      manifest: {
        name: 'בקטנה',
        short_name: 'בקטנה',
        description: 'תזונה ואימונים, בקטנה. דיאטנית ומאמן בכיס.',
        lang: 'he',
        dir: 'rtl',
        start_url: '/baktana/',
        scope: '/baktana/',
        display: 'standalone',
        background_color: '#FBF8F4',
        theme_color: '#FBF8F4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
