import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  envDir: false,
  envPrefix: 'PUBLIC_UI_',
  optimizeDeps: { entries: ['index.html'] },
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true, cors: false,
    proxy: { '/api/': { target: 'http://127.0.0.1:8787', timeout: 0 } },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/dist/assets/**', '**/dist/index.html'] } },
  build: { outDir: 'build-local' },
  plugins: [react()],
  base: '/startup-copilot/',
})