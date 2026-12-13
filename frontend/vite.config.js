import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Geliştirmede /api ve /uploads istekleri .NET API'ye yönlendirilir.
const API = process.env.VITE_PROXY_TARGET || 'http://localhost:5080'

export default defineConfig({
  // VITE_DEMO=1 ile backend'siz, tek HTML dosyalık önizleme derlenir (npm run build:demo).
  plugins: [react(), tailwindcss(), ...(process.env.VITE_DEMO === '1' ? [viteSingleFile()] : [])],
  build: process.env.VITE_DEMO === '1' ? { outDir: 'dist-demo' } : undefined,
  server: {
    host: true,
    proxy: { '/api': API, '/uploads': API, '/hubs': { target: API, ws: true } },
  },
})
