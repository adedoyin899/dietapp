import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    // Offline shell: precaches the built app (JS/CSS/HTML/fonts/icons) so the
    // whole UI loads with no network after the first visit. User data already
    // lives in IndexedDB. Recipe photos are remote placeholders — RecipeImage
    // falls back gracefully when they can't load offline.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Foodizo — Meal & Recipe Planner',
        short_name: 'Foodizo',
        description: 'Personalized weekly meal plans, recipes and cook-from-fridge — all on your device.',
        theme_color: '#2F7D4A',
        background_color: '#FAF7F0',
        display: 'standalone',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff,woff2,svg}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Vendor split keeps the app chunk small and cache-friendly.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
})
