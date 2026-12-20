import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({mode})=>({
  envDir: false,
  envPrefix: 'PUBLIC_UI_',
  optimizeDeps: { entries: ['index.html'] },
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true, cors: false,
    proxy: { '/api/': { target: 'http://127.0.0.1:8787', timeout: 0 } },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/dist/assets/**', '**/dist/index.html'] } },
  // The loopback server serves only the hashed JS and CSS referenced by the page.
  build: { manifest:true, outDir: mode==='pages'?'build-pages':'build-local', assetsInlineLimit: file =>
    /atelier\.webp$|latin-(?:wght|standard)-normal\.woff2$/.test(file) ? true : undefined },
  plugins: [react()],
  base: '/startup-copilot/',
}))
