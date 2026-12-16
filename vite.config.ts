import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js/R3F ficam em chunks carregados sob demanda (SceneSlot)
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // multipágina: site institucional + portal de gestão (/portal/), bundles independentes
      input: {
        site: resolve(import.meta.dirname, 'index.html'),
        portal: resolve(import.meta.dirname, 'portal/index.html'),
      },
    },
  },
})
