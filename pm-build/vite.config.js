import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // base: '/' ensures assets load correctly when served from the Express server
  base: '/',
  server: {
    // Allow connections from other machines on the same network during dev
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      // During dev, forward /api calls to the backend
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  },
  build: {
    outDir: 'dist',
    // Ensure no hardcoded URLs leak into the build
    emptyOutDir: true,
  }
})
