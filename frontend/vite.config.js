import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Production assets are shipped with the PHP app so clones can run without Node.
  // Keep Vite's root base during development.
  base: command === 'build' ? '/app/' : '/',
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../backend/public/app',
    emptyOutDir: true,
  },
}))
