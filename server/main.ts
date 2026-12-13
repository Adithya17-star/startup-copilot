import { createApp } from './app.ts'

try {
  const app = await createApp(undefined, process.argv.includes('--production'))
  await app.listen({ host: '127.0.0.1', port: 8787 })
  console.log('Startup Copilot listening at http://127.0.0.1:8787')
  const shutdown = () => { void app.close().catch(() => { process.exitCode = 1 }) }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch {
  console.error('Local startup failed. Check port 8787 and run npm run build before production startup.')
  process.exitCode = 1
}
