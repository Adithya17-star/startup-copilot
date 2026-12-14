import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { createApp } from '../server/app.ts'
import { ollama } from '../server/ollama.ts'
import { generateBlueprint } from '../src/lib/api.ts'
import { sections } from '../src/lib/local.ts'

const settings = { model: 'first:local', mode: 'Balanced', timeout: 90 }
const input = { id: 'example-id', idea: 'Shared workshops', settings }
const headers = { host: '127.0.0.1:8787', origin: 'http://127.0.0.1:8787' }
const names = ['first:local', 'other:small']
const options = {
  model: names[0], signal: new AbortController().signal, timeoutMs: 500, tokens: 200,
  prompt: 'sample', schema: {},
}
function reply(content) {
  return { done: true, response: content, eval_count: 12, prompt_eval_count: 40, total_duration: 1500000 }
}
function sample(body) {
  const keys = body.format.properties.suggestions.items.required
  return JSON.stringify({ suggestions: [Object.fromEntries(keys.map(k => [k, 'Draft ' + k]))] })
}
function mock(chat = body => Response.json(reply(sample(body))), available = names) {
  return ollama(undefined, async (url, init) => {
    const body = init.body && JSON.parse(init.body)
    switch (url.split('/').pop()) {
      case 'tags': return Response.json({ models: available.map(name => ({ name, size: 10 })) })
      case 'version': return Response.json({ version: 'mock' })
      case 'show': return Response.json({ capabilities: body.model === names[0] ? ['completion', 'thinking'] : ['completion'] })
      case 'generate': return chat(body, init.signal)
      default: throw Error('Unrecognized request')
    }
  })
}
async function client(t, provider = mock()) {
  const app = await createApp(provider)
  t.after(() => app.close())
  return async (url, payload, override = {}) => app.inject({
    url: '/api/' + url, method: payload ? 'POST' : 'GET', headers, payload, ...override,
  })
}

test('local health, installed model discovery and settings', async t => {
  const api = await client(t, mock(undefined, [...names, 'hosted:cloud']))
  assert.deepEqual((await api('health')).json(), { ok: true })
  assert.equal((await api('ai/health')).json().online, true)
  assert.deepEqual((await api('models')).json().models.map(m => m.name), names)
  assert.equal((await api('settings')).json().modes.Quick.tokens.pitch, 220)
  assert.equal((await api('settings', settings)).json().capabilities.thinking, true)
})

test('switching models changes the request, mode budget and supported reasoning control', async t => {
  const calls = []
  const api = await client(t, mock(body => {
    calls.push(body)
    return Response.json(reply(sample(body)))
  }))
  for (const [model, mode] of [[names[0], 'Quick'], [names[1], 'Deep']]) {
    const response = await api('generate/product', { ...input, settings: { ...settings, model, mode } })
    assert.equal(response.json().results.product.features[0].name, 'Draft feature')
    assert.equal(response.json().usage.product.durationMs, 1.5)
  }
  assert.deepEqual(calls.map(c => c.model), names)
  assert.deepEqual(calls.map(c => c.options.num_predict), [400, 900])
  assert.equal(calls[0].think, false)
  assert.equal('think' in calls[1], false)
})

test('all eight sections run sequentially with a distinct compact schema', async t => {
  let running = 0
  let peak = 0
  const api = await client(t, mock(async body => {
    peak = Math.max(peak, ++running)
    await delay(1)
    running--
    return Response.json(reply(sample(body)))
  }))
  const data = (await api('generate', input)).json()
  assert.deepEqual(Object.keys(data.results), [...sections])
  assert.equal(peak, 1)
  assert.deepEqual(data.results.finance.projections, [])
  assert.equal(data.results.market.metrics[0].value, 'Unknown')
  assert.equal(data.results.pitch.viabilityScore, null)
  assert.match(data.results.website, /Concept in development · not yet available/)
})

test('invalid and incomplete output preserves the worksheet and other valid results', async t => {
  let calls = 0
  const api = await client(t, mock(body => {
    const invalid = ['{', '{"suggestions":[{}]}', '{"suggestions":[]}']
    return Response.json(reply(invalid[calls++] ?? sample(body)))
  }))
  const data = (await api('generate', input)).json()
  assert.deepEqual(Object.keys(data.errors), ['pitch','market','product'])
  assert.equal(Object.keys(data.results).length, 5)
  const merged = { ...await generateBlueprint(input.idea), ...data.results }
  assert.equal(merged.pitch.oneLiner, input.idea)
  assert.match(merged.website, /Concept in development · not yet available/)
})

test('offline provider yields safe errors and deterministic fallback remains available', async t => {
  const api = await client(t, ollama(undefined, async () => { throw Error('private detail') }))
  assert.deepEqual((await api('ai/health')).json(), { online: false })
  assert.deepEqual((await api('generate', input)).json(), { error: 'offline' })
  assert.equal((await generateBlueprint(input.idea)).pitch.oneLiner, input.idea)
})

test('absent model rejected before generation', async t => {
  const api = await client(t, mock(undefined, []))
  assert.equal((await api('generate', input)).statusCode, 404)
  assert.equal((await api('settings', settings)).json().error, 'missing_model')
})

test('generation timeout aborts provider transport', async () => {
  const provider = mock(async (_, signal) => {
    await delay(500, null, { signal })
    return Response.json(reply('late'))
  })
  await assert.rejects(provider.generate({ ...options, timeoutMs: 10 }), { code: 'timeout' })
})

test('status, busy rejection and cancellation stop subsequent sections', async t => {
  let calls = 0
  const api = await client(t, mock(async (body, signal) => {
    if (++calls === 2) await delay(3000, null, { signal })
    return Response.json(reply(sample(body)))
  }))
  const result = api('generate', input)
  for (let i=0; i<100 && calls < 2; i++) await delay(5)
  assert.equal((await api('status/example-id')).json().section, 'market')
  assert.equal((await api('generate', input)).statusCode, 409)
  assert.equal((await api('generate/example-id', undefined, { method: 'DELETE' })).statusCode, 200)
  const data = (await result).json()
  assert.equal(data.cancelled, true)
  assert.ok(data.results.pitch)
  assert.equal(calls, 2)
  assert.equal((await api('status/example-id')).json().running, false)
})

test('streaming joins split NDJSON and records usage', async () => {
  const chunks = []
  const provider = mock(() => new Response(JSON.stringify({ done: false, response: '{' }) +
    '\n' + JSON.stringify(reply('}')) + '\n'))
  const result = await provider.generate({ ...options, onChunk: text => chunks.push(text) })
  assert.deepEqual(chunks, ['{','}'])
  assert.equal(result.text, '{}')
  assert.equal(result.usage.outputTokens, 12)
})

test('validates idea, JSON, size, settings and section before provider calls', async t => {
  const api = await client(t)
  for (const payload of [{}, { ...input, idea: ' ' }, { ...input, idea: 'a'.repeat(2001) },
    { ...input, settings: { ...settings, timeout: 0 } }, { ...input, settings: { ...settings, mode: 'Other' } },
    { ...input, extra: true }]) {
    assert.equal((await api('generate', payload)).statusCode, 400)
  }
  assert.equal((await api('generate/unknown', input)).statusCode, 400)
  assert.equal((await api('generate', 'text', { headers: { ...headers, 'content-type': 'text/plain' } })).statusCode, 415)
  assert.equal((await api('generate', { ...input, idea: 'x'.repeat(17000) })).statusCode, 413)
})

test('provider destination and host/origin restrictions', async t => {
  assert.throws(() => ollama('https://example.org'), /Unsupported/)
  const api = await client(t)
  for (const override of [{ host: 'example.org' }, { origin: 'https://example.org' }]) {
    assert.equal((await api('health', undefined, { headers: { ...headers, ...override } })).statusCode, 403)
  }
})

test('landing page rejects markup and social proof and escapes founder content', async t => {
  for (const content of ['<strong>markup</strong>', 'Trusted by thousands', 'Five star rating']) {
    const api = await client(t, mock(body => Response.json(reply(sample(body).replace('Draft audience', content)))))
    assert.equal((await api('generate/website', input)).json().errors.website, 'invalid_output')
  }
  const api = await client(t)
  const page = (await api('generate/website', { ...input, idea: 'A & B' })).json().results.website
  assert.match(page, /A &amp; B/)
  assert.doesNotMatch(page, /<script/i)
})

test('market statistics and financial forecasts are rejected instead of filling unknowns', async t => {
  const api = await client(t, mock(body => Response.json(reply(sample(body).replace('Draft', '40%')))))
  for (const section of ['market', 'finance']) {
    const data = (await api('generate/' + section, input)).json()
    assert.equal(data.errors[section], 'invalid_output')
    assert.deepEqual(data.results, {})
  }
})
