import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// Own ports, away from the usual 5173/3000/3001 that other dev servers and
// Docker containers grab. Override with CLIENT_PORT / API_PORT if needed.
const clientPort = Number(process.env.CLIENT_PORT) || 5280
const apiPort = Number(process.env.API_PORT) || 3280

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    tailwindcss()
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: clientPort,
    // Fail loudly if the port is taken instead of quietly moving to another one.
    strictPort: true,
    proxy: {
      '/api': {
        // 127.0.0.1, not localhost: avoids landing on a different process
        // that holds the same port on IPv6 (or vice versa).
        target: `http://127.0.0.1:${apiPort}`,
        changeOrigin: true
      }
    }
  }
})
