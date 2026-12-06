import { defineConfig } from 'vite'

const proxy = { '/api': 'http://127.0.0.1:5200' }
export default defineConfig({
  server: { host: '0.0.0.0', port: 5100, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 5101, strictPort: true, proxy },
})
