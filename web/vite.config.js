import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: true,
    proxy: {
      '/api/': {
        target: 'http://127.0.0.1:8080',
        rewrite: path => path.slice(4)
      },
      '/ws': { target: 'ws://127.0.0.1:8080', ws: true }
    }
  }
})
