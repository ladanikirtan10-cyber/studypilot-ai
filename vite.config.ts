import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Three.js is one 1 MB lazy chunk (270 KB gzipped).
  build: { target: 'es2022', chunkSizeWarningLimit: 1050 },
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'] },
})
