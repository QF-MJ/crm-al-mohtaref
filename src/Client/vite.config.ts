import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: {
    proxy: {
      '/api': {
        // Must match the https URL in the API's launchSettings.json
        target: process.env.VITE_API_PROXY_TARGET ?? 'https://localhost:7271',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
