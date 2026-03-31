import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/create-checkout-session': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/routes': {

        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/transfer': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/transactions': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/analytics': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/decision-flow': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/payment': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/countries': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/transaction': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/chatbot': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/train-chatbot': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    }

  }
})
