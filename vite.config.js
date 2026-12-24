import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'
import { visualizer } from 'rollup-plugin-visualizer'

const apiTarget = process.env.API_TARGET || 'http://localhost:5000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    visualizer({ open: false, filename: 'stats.html' })
  ],
  server: {
    proxy: {
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/assets/photos': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
})
