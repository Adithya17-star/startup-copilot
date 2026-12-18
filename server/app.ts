import { businessContext } from '../src/lib/context.ts'
import Fastify from 'fastify'
import { readFile, readdir } from 'node:fs/promises'
import { validateIdea } from '../src/lib/api.ts'
import { defaults, modes, sections, validSettings } from '../src/lib/local.ts'
import type { Section } from '../src/lib/local.ts'
import { ollama } from './ollama.ts'
import { DesignError } from './design.ts'
import { failure } from './provider.ts'
import type { Provider } from './provider.ts'
import { run } from './sections.ts'
import { repository, VentureError } from './ventures.ts'
import type { Management } from '../src/lib/ventures.ts'
import { keys } from '../src/lib/knowledge.ts'
import type { Decision, Knowledge } from '../src/lib/knowledge.ts'
import { designLimit, aiKinds, kinds, forms } from '../src/lib/work.ts'
import type { Entry, Kind, Tool, Values } from '../src/lib/work.ts'
import { assist } from './assistant.ts'

const validId = (id: unknown): id is string => typeof id === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
const revision = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0

export async function createApp(provider: Provider = ollama(), production = false, path = ':memory:') {
  const app = Fastify({ bodyLimit: 16384, requestTimeout: 15000, forceCloseConnections: true })
  const store = repository(path)
  app.addHook('onClose', async () => store.close())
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
    if (err instanceof DesignError) return reply.code(422).send({error:err.code,detail:err.detail})
    if (err instanceof VentureError)
      return reply.code(err.message.startsWith('invalid_') ? 400 : err.message.startsWith('missing_') ? 404 : 409).send({ error:err.message })
    if (String((err as Error & {code?:string}).code).startsWith('ERR_SQLITE'))
      return reply.code(503).send({error:'storage_error'})
    const code = (err as { statusCode?: number }).statusCode
    if (code === 413) return reply.code(413).send({ error: 'too_large' })
    if (code === 400) return reply.code(400).send({ error: 'invalid_request' })
    return reply.code(503).send({ error: failure(err) })
  })
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'not_found' }))
  app.get('/api/health', async () => ({ ok: true }))
  app.get('/api/ventures', async () => store.list())
  app.get<{Params:{id:string,record:string}}>('/api/ventures/:id/work/:record', async ({params},reply) => {
    if (!validId(params.id) || !validId(params.record)) return reply.code(400).send({error:'invalid_request'})
    return store.history(params.id,params.record)
  })
  type Update = {revision:number,version:number,record?:string}
  app.post<{Params:{id:string},Body:Update & {kind:Kind,data:Values}}>('/api/ventures/:id/work', async ({params,body},reply) => {
    if (!validId(params.id) || !body || !revision(body.revision) || !Number.isSafeInteger(body.version) ||
        !kinds.includes(body.kind) || !body.data || (body.record!==undefined && !validId(body.record)) ||
        Object.keys(body).some(k=>!['revision','version','kind','data','record'].includes(k)))
      return reply.code(400).send({error:'invalid_request'})
    return store.save({id:params.id,revision:body.revision},body.version,body.kind,body.data,body.record)
  })
  // Allow JSON escaping of every design character on this route only.
  app.post<{Params:{id:string},Body:Update & {id:string,tool:Tool,question:string,settings:unknown,layout?:string}}>(
    '/api/ventures/:id/assist',{bodyLimit:28000},async ({params,body},reply) => {
      if (!validId(params.id) || !body || !validId(body.id) || !revision(body.revision) ||
          !Number.isSafeInteger(body.version) || !aiKinds.includes(body.tool) || !validSettings(body.settings) ||
          typeof body.question!=='string' || !body.question.trim() || body.question.length>(body.tool==='creation'?designLimit:500) ||
          (body.tool==='creation' && !forms.creation.layout.choices?.includes(body.layout ?? '')) ||
          (body.record!==undefined && (body.tool!=='creation' || !validId(body.record))) ||
          Object.keys(body).some(k=>!['id','tool','revision','version','question','settings','record','layout'].includes(k)))
        return reply.code(400).send({error:'invalid_request'})
      if (active) return reply.code(409).send({error:'busy'})
      const v = store.get(params.id)
      if (v.archivedAt || v.revision!==body.revision || body.version!==v.workspace.version)
        return reply.code(409).send({error:'stale_workspace'})
      if (body.record && !v.workspace.entries.some(e=>e.id===body.record && e.kind==='creation'))
        return reply.code(404).send({error:'missing_record'})
      const controller = new AbortController()
      active = {id:body.id,controller}
      const stop = () => controller.abort()
      reply.raw.once('close',stop)
      const settings = body.settings
      try {
        if (!(await provider.models(controller.signal)).some(m=>m.name===settings.model))
          return reply.code(404).send({error:'missing_model'})
        const data = await assist(provider,v,body.tool,body.question.trim(),settings,controller.signal,body.layout)
        if (controller.signal.aborted) return reply.code(409).send({error:'cancelled'})
        return store.save(v,body.version,body.tool,data,body.record,settings.model)
      } finally { reply.raw.off('close',stop); active=undefined }
    })
  app.get<{Params:{id:string,version?:string}}>('/api/ventures/:id/knowledge/:version?', async ({params},reply) => {
    const {id,version} = params
    if (!validId(id)) return reply.code(400).send({error:'invalid_id'})
    if (version !== undefined) {
      if (!/^[1-9]\d*$/.test(version) || !revision(Number(version))) return reply.code(400).send({error:'invalid_revision'})
      return {revision:Number(version),knowledge:store.snapshot(id,Number(version))}
    }
    const {revision:current,knowledge,proposals} = store.get(id)
    return {revision:current,knowledge,proposals}
  })
  app.post<{Params:{id:string},Body:Decision & {revision:number}}>('/api/ventures/:id/knowledge', async ({params,body},reply) => {
    const invalid = () => reply.code(400).send({error:'invalid_knowledge'})
    if (!validId(params.id) || !body || !revision(body.revision)) return invalid()
    const count = Object.keys(body).length
    if (body.action === 'set' || body.action === 'confirm') {
      const linked = body.sourceId !== undefined
      if ((linked && (!validId(body.sourceId) || !revision(body.sourceVersion) || body.action!=='confirm')) ||
          count !== (linked ? 6 : 4) || !keys.includes(body.key) || typeof body.value !== 'string' ||
          body.value.length > 160 || /\p{Cc}/u.test(body.value) || (body.action === 'confirm' && !body.value.trim())) return invalid()
      body.value = body.value.trim()
    } else if ((body.action !== 'accept' && body.action !== 'reject') || count !== 3 || !validId(body.proposalId)) return invalid()
    return store.decide({id:params.id,revision:body.revision},body)
  })
  app.post<{Params:{id:string},Body:Management & {updatedAt:string}}>('/api/ventures/:id/manage', async ({params,body},reply) => {
    const invalid = () => reply.code(400).send({error:'invalid_request'})
    if (!validId(params.id) || !body || typeof body.updatedAt !== 'string') return invalid()
    const count = Object.keys(body).length
    if (body.action === 'rename') {
      if (count !== 3 || typeof body.name !== 'string' || !body.name.trim() || body.name.length > 100 ||
          /\p{Cc}/u.test(body.name)) return invalid()
      body.name = body.name.trim()
    } else if (body.action === 'delete') {
      if (count !== 3 || body.confirmId !== params.id) return invalid()
    } else if (count !== 2 || !['archive','restore'].includes(body.action)) return invalid()
    return { venture: store.manage(params.id,body.updatedAt,body) }
  })
  app.post<{Body:{idea:string}}>('/api/ventures', async ({body},reply) => {
    if (!body || Object.keys(body).length !== 1 || typeof body.idea !== 'string' || body.idea.includes('\0'))
      return reply.code(400).send({error:'invalid_idea'})
    let context
    try { context = businessContext(validateIdea(body.idea)) }
    catch { return reply.code(400).send({error:'invalid_idea'}) }
    return reply.code(201).send(store.create(context))
  })
  app.get<{Params:{id:string}}>('/api/ventures/:id', async ({params},reply) =>
    validId(params.id) ? store.get(params.id) : reply.code(400).send({error:'invalid_id'}))
  app.post<{Params:{id:string}, Body:{revision:number,fields:unknown}}>('/api/ventures/:id/brief', async ({params,body},reply) => {
    if (!validId(params.id) || !body || !revision(body.revision) || !body.fields || Object.keys(body).length !== 2)
      return reply.code(400).send({error:'invalid_request'})
    const saved = store.get(params.id)
    let context
    try { context = businessContext(saved.context.original,body.fields) }
    catch { return reply.code(400).send({error:'invalid_context'}) }
    return store.update({id:params.id,revision:body.revision},context)
  })
  app.get<{Params:{id:string,section:Section}}>('/api/ventures/:id/results/:section', async ({params},reply) => {
    const {id,section} = params
    if (!validId(id) || !sections.includes(section)) return reply.code(400).send({error:'invalid_request'})
    const venture = store.get(id)
    return { result:venture.results[section] ?? null, source:venture.sources[section], activity:venture.activity[section] }
  })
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
  app.post<{ Params: { section?: Section }, Body: { idea: string, settings: unknown, id: string, context?: unknown,
    ventureId?: string, revision?: number } }>(
    '/api/generate/:section?', async (req, reply) => {
      const body = req.body
      const section = req.params.section
      const saved = body && Object.hasOwn(body,'ventureId')
      const allowed = saved ? ['ventureId','revision','settings','id'] : ['idea','settings','id','context']
      if (!body || Object.keys(body).some(k => !allowed.includes(k)) || !validSettings(body.settings) ||
          typeof body.id !== 'string' || !/^[a-zA-Z0-9-]{8,64}$/.test(body.id) ||
          (section !== undefined && !sections.includes(section)))
        return reply.code(400).send({ error: 'invalid_request' })
      let context
      let knowledge:Knowledge | undefined
      let entries:Entry[] = []
      let ref
      if (saved) {
        if (!section || !validId(body.ventureId) || !revision(body.revision))
          return reply.code(400).send({error:'invalid_request'})
        ref = {id:body.ventureId, revision:body.revision}
        const venture = store.get(ref.id)
        context = venture.context
        knowledge = venture.knowledge
        entries = venture.workspace.entries
      } else {
        let idea: string
        try { idea = validateIdea(body.idea) } catch { return reply.code(400).send({ error: 'invalid_idea' }) }
        try { context = businessContext(idea, body.context) } catch { return reply.code(400).send({ error: 'invalid_context' }) }
      }
      if (active) return reply.code(409).send({ error: 'busy' })
      const seq = ref && section ? store.start(ref,section,body.settings.model) : undefined
      const controller = new AbortController()
      const job = { id: body.id, controller, section }
      active = job
      const stop = () => controller.abort()
      reply.raw.once('close', stop)
      let finalized = false
      try {
        const settings = body.settings
        if (!(await provider.models(controller.signal)).some(m => m.name === settings.model)) {
          if (seq) store.finish(seq,undefined,'missing_model')
          return reply.code(404).send({ error: 'missing_model' })
        }
        const data = await run(provider, settings, context, section ? [section] : [...sections], controller.signal,
          current => { job.section = current },true,knowledge,entries)
        if (seq && ref) {
          const status = store.finish(seq,data)
          finalized = true
          if (status === 'stale') return reply.code(409).send({error:'stale_context'})
          return { ...data, venture:store.get(ref.id) }
        }
        return data
      } catch (error) {
        if (seq && !finalized) {
          const reason = controller.signal.aborted ? 'cancelled' :
            String((error as {code?:string})?.code).startsWith('ERR_SQLITE') ? 'storage_error' : failure(error)
          // If the disk is still unavailable, startup recovery handles the pending row.
          store.finish(seq,undefined,reason)
        }
        throw error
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
