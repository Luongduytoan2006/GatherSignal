import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const server = { host: '127.0.0.1', port: 4300, strictPort: true, proxy: { '/api': { target: process.env.GATHER_API_TARGET || 'http://127.0.0.1:4301', changeOrigin: false } } }
export default defineConfig({ plugins: [react()], server, preview: server })
