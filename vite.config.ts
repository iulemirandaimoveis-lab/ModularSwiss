import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js/R3F ficam em chunks carregados sob demanda (SceneSlot)
    chunkSizeWarningLimit: 1000,
  },
})
