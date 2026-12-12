import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Geliştirmede /api ve /uploads istekleri .NET API'ye yönlendirilir.
const API = process.env.VITE_PROXY_TARGET || 'http://localhost:5080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    proxy: { '/api': API, '/uploads': API },
  },
})
