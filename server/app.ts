import { businessContext } from '../src/lib/context.ts'
import Fastify from 'fastify'
import { readFile, readdir } from 'node:fs/promises'
import { validateIdea } from '../src/lib/api.ts'
import { defaults, modes, sections, validSettings } from '../src/lib/local.ts'
import type { Section } from '../src/lib/local.ts'
import { ollama } from './ollama.ts'
import { failure } from './provider.ts'
import type { Provider } from './provider.ts'
import { run } from './sections.ts'

export async function createApp(provider: Provider = ollama(), production = false) {
  const app = Fastify({ bodyLimit: 16384, requestTimeout: 15000, forceCloseConnections: true })
  const hosts = ['127.0.0.1:8787']
  if (!production) hosts.push('127.0.0.1:5173', 'localhost:5173')
  let active: { id: string, controller: AbortController, section?: Section } | undefined
  app.addHook('preClose', async () => { active?.controller.abort() })
  app.addHook('onRequest', async (req, reply) => {
    const { host, origin } = req.headers
    reply.header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff')
    if (!host || !hosts.includes(host) || (origin !== undefined && origin !== 'http://' + host) ||
        req.headers['sec-fetch-site'] === 'cross-site') return reply.code(403).send({ error: 'forbidden' })
    if (req.method === 'POST' && !/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? ''))
      return reply.code(415).send({ error: 'json_required' })
  })
  app.setErrorHandler((err, _req, reply) => {
    const code = (err as { statusCode?: number }).statusCode
    if (code === 413) return reply.code(413).send({ error: 'too_large' })
    if (code === 400) return reply.code(400).send({ error: 'invalid_request' })
    return reply.code(503).send({ error: failure(err) })
  })
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'not_found' }))
  app.get('/api/health', async () => ({ ok: true }))
  app.get('/api/ai/health', async () => ({ online: await provider.health() }))
  app.get('/api/models', async () => ({ models: await provider.models() }))
  app.get('/api/settings', async () => ({ defaults, modes, minTimeout: 10, maxTimeout: 600 }))
  app.post('/api/settings', async (req, reply) => {
    const settings = req.body
    if (!validSettings(settings)) return reply.code(400).send({ error: 'invalid_settings' })
    if (!(await provider.models()).some(m => m.name === settings.model))
      return reply.code(404).send({ error: 'missing_model' })
    return { settings, capabilities: await provider.capabilities(settings.model) }
  })
  app.get<{ Params: { id: string } }>('/api/status/:id', async req =>
    active && active.id === req.params.id ? { running: true, section: active.section } : { running: false })
  app.delete<{ Params: { id: string } }>('/api/generate/:id', async (req, reply) => {
    if (!active || active.id !== req.params.id) return reply.code(404).send({ error: 'not_running' })
    active.controller.abort()
    return { cancelling: true }
  })
  app.post<{ Params: { section?: Section }, Body: { idea: string, settings: unknown, id: string, context?: unknown } }>(
    '/api/generate/:section?', async (req, reply) => {
      const body = req.body
      const section = req.params.section
      if (!body || Object.keys(body).some(k => !['idea','settings','id','context'].includes(k)) || !validSettings(body.settings) ||
          typeof body.id !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(body.id) ||
          (section !== undefined && !sections.includes(section)))
        return reply.code(400).send({ error: 'invalid_request' })
      let idea: string
      try { idea = validateIdea(body.idea) } catch { return reply.code(400).send({ error: 'invalid_idea' }) }
      let context
      try { context = businessContext(idea, body.context) } catch { return reply.code(400).send({ error: 'invalid_context' }) }
      if (active) return reply.code(409).send({ error: 'busy' })
      const controller = new AbortController()
      const job = { id: body.id, controller, section }
      active = job
      const stop = () => controller.abort()
      reply.raw.once('close', stop)
      try {
        const settings = body.settings
        if (!(await provider.models(controller.signal)).some(m => m.name === settings.model))
          return reply.code(404).send({ error: 'missing_model' })
        return await run(provider, settings, context, section ? [section] : [...sections], controller.signal,
          current => { job.section = current })
      } finally {
        reply.raw.off('close', stop)
        active = undefined
      }
    })
  if (production) {
    const root = new URL('../build-local/', import.meta.url)
    const html = await readFile(new URL('index.html', root))
    app.get('/', async (_, reply) => reply.redirect('/startup-copilot/'))
    app.get('/startup-copilot/', async (_, reply) => reply.type('text/html').send(html))
    for (const file of await readdir(new URL('assets/', root))) {
      if (!/^index-[\w-]+\.(js|css)$/.test(file) || !html.includes('/assets/' + file)) continue
      const bytes = await readFile(new URL('assets/' + file, root))
      app.get('/startup-copilot/assets/' + file, async (_, reply) =>
        reply.type(file.endsWith('.css') ? 'text/css' : 'text/javascript').send(bytes))
    }
  }
  return app
}
