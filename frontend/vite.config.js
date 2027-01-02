import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { fileURLToPath } from 'node:url'

// Geliştirmede /api ve /uploads istekleri .NET API'ye yönlendirilir.
const API = process.env.VITE_PROXY_TARGET || 'http://localhost:5080'

// @vitejs/plugin-react, JSX çalışma zamanını ön-derlemeye (node_modules/.vite) ekler; bu, i18n/core.js'in bir kopyasını
// oraya gömer ve sözlük/kod değişiklikleri geliştirme sunucusunda görünmez. Kendi kaynağımız olduğu için listeden çıkarıyoruz.
const noPrebundleI18n = {
  name: 'sonai-i18n-no-prebundle',
  enforce: 'post',
  configResolved(c) {
    const inc = c.optimizeDeps.include
    if (inc) for (let i = inc.length - 1; i >= 0; i--) if (inc[i].startsWith('@sonai/i18n')) inc.splice(i, 1)
  },
}

export default defineConfig({
  // VITE_DEMO=1 ile backend'siz, tek HTML dosyalık önizleme derlenir (npm run build:demo).
  // Çok dil: JSX çalışma zamanı src/i18n üzerinden geçer (metinler seçili dile çevrilir).
  plugins: [react({ jsxImportSource: '@sonai/i18n' }), noPrebundleI18n, tailwindcss(), ...(process.env.VITE_DEMO === '1' ? [viteSingleFile()] : [])],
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
