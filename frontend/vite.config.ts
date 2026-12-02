import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The website talks to MV-Website/backend (port 5000) through this proxy.
const API = process.env.VITE_API_TARGET ?? 'http://127.0.0.1:5000'

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': API,
      '/uploads': API,
    },
  },
})
