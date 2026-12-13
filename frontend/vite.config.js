import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { fileURLToPath } from 'node:url'

// Geliştirmede /api ve /uploads istekleri .NET API'ye yönlendirilir.
const API = process.env.VITE_PROXY_TARGET || 'http://localhost:5080'

export default defineConfig({
  // VITE_DEMO=1 ile backend'siz, tek HTML dosyalık önizleme derlenir (npm run build:demo).
  // Çok dil: JSX çalışma zamanı src/i18n üzerinden geçer (metinler seçili dile çevrilir).
  plugins: [react({ jsxImportSource: '@sonai/i18n' }), tailwindcss(), ...(process.env.VITE_DEMO === '1' ? [viteSingleFile()] : [])],
  // JSX çalışma zamanı ön-derlenmesin: yoksa Vite içine core.js'in bir kopyasını gömer ve sözlük/kod değişiklikleri görünmez.
  optimizeDeps: { exclude: ['@sonai/i18n/jsx-runtime', '@sonai/i18n/jsx-dev-runtime'] },
  resolve: {
    alias: {
      '@sonai/i18n/jsx-runtime': fileURLToPath(new URL('./src/i18n/jsx-runtime.js', import.meta.url)),
      '@sonai/i18n/jsx-dev-runtime': fileURLToPath(new URL('./src/i18n/jsx-dev-runtime.js', import.meta.url)),
    },
  },
  build: process.env.VITE_DEMO === '1' ? { outDir: 'dist-demo' } : undefined,
  server: {
    host: true,
    proxy: { '/api': API, '/uploads': API, '/hubs': { target: API, ws: true } },
  },
})
