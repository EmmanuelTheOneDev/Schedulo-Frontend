import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Spring Boot API runs on :8080. Proxying /api in dev keeps the browser
// same-origin, so no CORS configuration is needed on the backend.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  // Vitest runs component tests in jsdom with DOM assertions available globally.
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/main.jsx', 'src/test/**'],
    },
  },
})
