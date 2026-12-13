import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { validateIdea, generateBlueprint } from '../src/lib/api.ts'
import { downloadPage } from '../src/lib/download.ts'
import { parseResponse } from '../src/lib/response.ts'

const idea = 'A workshop booking calendar'
const worksheet = await generateBlueprint(idea)
const mock = {
  ...worksheet,
  pitch: { ...worksheet.pitch, viabilityScore: 0, scoreBreakdown: [{ label: 'Example', value: 50 }] },
  finance: { ...worksheet.finance, projections: [{ year: 'Y1', revenue: 'Example', pct: 25 }] },
  website: 'Untrusted model output',
}

test('trims the idea and allows the exact length limit', () => {
  assert.equal(validateIdea('  ' + idea + '  '), idea)
  assert.equal(validateIdea('x'.repeat(2000)).length, 2000)
})

test('rejects missing, whitespace and oversized ideas before rendering', async () => {
  for (const input of [null, '', ' \t ', 12]) {
    await assert.rejects(generateBlueprint(input), /Enter a startup idea/)
  }
  await assert.rejects(generateBlueprint('x'.repeat(2001)), /2,000/)
})

test('parses mock JSON, preserves zero and drops provider HTML', () => {
  const result = parseResponse(JSON.stringify(mock))
  assert.equal(result.pitch.viabilityScore, 0)
  assert.deepEqual(result.finance, mock.finance)
  assert.equal('website' in result, false)
  assert.equal(Object.keys(result).length, 7)
})

test('incomplete JSON returns a controlled error without echoing input', () => {
  for (const raw of ['', '{"private":', 'plain text']) {
    assert.throws(() => parseResponse(raw), { message: 'Expected a complete JSON blueprint.' })
  }
})

for (const key of ['pitch', 'market', 'product', 'roadmap', 'tech', 'finance', 'gtm']) {
  test('rejects missing ' + key, () => {
    assert.throws(() => parseResponse(JSON.stringify({ ...mock, [key]: undefined })), {
      message: 'Missing or invalid field at blueprint.' + key,
    })
  })
}

test('rejects nested type, range, priority and missing text errors', () => {
  for (const [change, path] of [
    [v => { v.finance.projections[0].pct = 101 }, 'finance.projections[0].pct'],
    [v => { v.product.features[0].priority = 'unknown' }, 'product.features[0].priority'],
    [v => { v.market.segments[0].name = ' ' }, 'market.segments[0].name'],
    [v => { v.roadmap.phases[0].milestones = [null] }, 'roadmap.phases[0].milestones[0]'],
    [v => { v.pitch.viabilityScore = '75' }, 'pitch.viabilityScore'],
    [v => { v.tech.stack = {} }, 'tech.stack'],
    [v => { v.gtm.channels[0] = null }, 'gtm.channels[0]'],
  ]) {
    const data = structuredClone(mock)
    change(data)
    assert.throws(() => parseResponse(JSON.stringify(data)), {
      message: 'Missing or invalid field at blueprint.' + path,
    })
  }
})

test('local flow makes no fetch calls and invents no scores or social proof', async t => {
  const request = t.mock.method(globalThis, 'fetch', () => { throw Error('Unexpected request') })
  const result = await generateBlueprint(idea)
  assert.equal(request.mock.callCount(), 0)
  assert.equal(result.pitch.viabilityScore, null)
  assert.deepEqual(result.finance.projections, [])
  assert.doesNotMatch(JSON.stringify(result), /testimonial|endorsement|rating|satisfaction|10k\+|thousands|★|Sarah K\.|Marcus T\.|Priya M\./i)
})

test('export is a complete static page with escaped founder text', async () => {
  const { website } = await generateBlueprint('Tools <one> & "two"')
  assert.match(website, /^<!DOCTYPE html>/)
  assert.match(website, /Tools &lt;one&gt; &amp; &quot;two&quot;/)
  assert.match(website, /default-src 'none'/)
  assert.match(website, /<\/html>$/)
  assert.doesNotMatch(website, /<script|https?:/i)
})

test('renders retained input, an error, eight panels and isolated download preview', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const load = async name => (await server.ssrLoadModule('/src/components/' + name + '.tsx')).default
    const render = (component, props) => renderToStaticMarkup(createElement(component, props))
    const hero = render(await load('Hero'), { initialIdea: idea, error: 'Try again' })
    assert.match(hero, /role="alert"/)
    assert.match(hero, /A workshop booking calendar<\/textarea>/)
    const output = render(await load('Output'), { blueprint: worksheet, idea })
    assert.match(output, /8 sections/)
    for (const [key, name] of Object.entries({
      pitch: 'Pitch', market: 'Market', product: 'Product', roadmap: 'Roadmap',
      tech: 'Tech', finance: 'Finance', gtm: 'GTM', website: 'Website',
    })) {
      const panel = await load('panels/' + name + 'Panel')
      const markup = render(panel, { data: worksheet[key], html: worksheet.website })
      assert.ok(markup.length > 0)
      if (key === 'website') {
        assert.match(markup, /sandbox=""/)
        assert.match(markup, /Download HTML/)
      }
    }
  } finally {
    await server.close()
  }
})

test('download uses the preview bytes and releases the object URL', async t => {
  const link = { click: t.mock.fn() }
  const create = t.mock.method(URL, 'createObjectURL', () => 'blob:local-draft')
  const revoke = t.mock.method(URL, 'revokeObjectURL', () => {})
  t.mock.method(globalThis, 'setTimeout', callback => callback())
  downloadPage(worksheet.website, link)
  assert.equal(link.download, 'landing-page.html')
  assert.equal(link.href, 'blob:local-draft')
  assert.equal(link.click.mock.callCount(), 1)
  const blob = create.mock.calls[0].arguments[0]
  assert.match(blob.type, /^text\/html/)
  assert.equal(await blob.text(), worksheet.website)
  assert.deepEqual(revoke.mock.calls[0].arguments, [link.href])
})
