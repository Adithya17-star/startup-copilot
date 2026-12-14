import { createApp } from './app.ts'
import { localDatabase } from './database.ts'

try {
  const app = await createApp(undefined, process.argv.includes('--production'), localDatabase())
  await app.listen({ host: '127.0.0.1', port: 8787 })
  console.log('Startup Copilot listening at http://127.0.0.1:8787')
  const shutdown = () => { void app.close().catch(() => { process.exitCode = 1 }) }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch {
  console.error('Startup failed. Check port 8787, the production build and ~/.startup-copilot/ventures.sqlite for access, locks or incompatible versions. Preserve the database before recovery.')
  process.exitCode = 1
}
