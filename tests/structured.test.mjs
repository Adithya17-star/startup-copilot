import test from 'node:test'
import assert from 'node:assert/strict'
import { ollama } from '../server/ollama.ts'
import { run } from '../server/sections.ts'
import { businessContext } from '../src/lib/context.ts'
import { generateBlueprint } from '../src/lib/api.ts'

const brief = businessContext('Workshop booking service')
const settings = { model: 'mock-local', mode: 'Quick', timeout: 120 }
const rows = {
  product: { feature:'Calendar', benefit:'Avoid double bookings', revenueStream:'Booking fee',
    pricingExperiment:'Test a fixed fee', kpi:'Confirmed bookings' },
  finance: { costDriver:'Venue rental', fundingConsideration:'Compare venue quotes',
    investorQuestion:'What is the cost per booking?' },
}
const json = row => JSON.stringify({ suggestions:[row] })
const answer = (response, reason='stop') => Response.json({
  response, done:true, done_reason:reason, prompt_eval_count:150, eval_count:62,
})
function fixture(respond, metadata = { capabilities:['completion','thinking'] }) {
  const calls = []
  const provider = ollama(undefined, async (url, options) => {
    if (url.endsWith('/show')) return Response.json(metadata)
    const body = JSON.parse(options.body)
    calls.push({url,body})
    return respond(body)
  })
  const generate = (keys = ['product']) =>
    run(provider,settings,brief,keys,new AbortController().signal,()=>{})
  return { calls, generate }
}

test('native generate receives the correct closed schema per section with thinking off', async () => {
  const keys = ['product','finance']
  let index = 0
  const {calls,generate} = fixture(() => answer(json(rows[keys[index++]])))
  const data = await generate(keys)
  assert.deepEqual(data.errors,{})
  assert.equal(data.results.product.features[0].name,rows.product.feature)
  assert.ok(data.results.finance.costs.includes(rows.finance.costDriver))
  assert.equal(calls.length,2)
  for (const [i,{url,body}] of calls.entries()) {
    assert.equal(url,'http://127.0.0.1:11434/api/generate')
    assert.equal(body.think,false)
    assert.equal(body.options.num_predict,400)
    assert.equal(body.options.temperature,0)
    assert.equal(body.stream,false)
    assert.equal('messages' in body,false)
    assert.match(body.prompt,/only one JSON object/)
    assert.deepEqual(body.format.required,['suggestions'])
    assert.equal(body.format.additionalProperties,false)
    const list = body.format.properties.suggestions
    assert.equal(list.minItems,1)
    assert.equal(list.maxItems,1)
    assert.equal(list.items.additionalProperties,false)
    assert.deepEqual(list.items.required,Object.keys(rows[keys[i]]))
    assert.deepEqual(Object.keys(list.items.properties),list.items.required)
  }
})

test('section string grammars cannot swallow JSON boundaries or trailing commentary', async () => {
  for (const key of ['pitch','market','product','roadmap','tech','finance','gtm','website']) {
    const {calls,generate} = fixture(() => answer('{}'))
    await generate([key])
    const fields = calls[0].body.format.properties.suggestions.items.properties
    for (const field of Object.values(fields)) {
      const pattern = new RegExp(field.pattern)
      assert.ok(pattern.test("Test a restaurant's pickup window"))
      for (const value of ['a"}]} DONE', 'a\\b', 'a\nb', 'a\tb', 'a\u0000b'])
        assert.equal(pattern.test(value),false,key)
    }
  }
})

test('unsupported model or forced thinking stops before inference', async () => {
  for (const meta of [{ capabilities:['embedding'] },
    { capabilities:['completion','thinking'], thinking:{ values:[true] } }]) {
    const {calls,generate} = fixture(() => answer('{}'),meta)
    const data = await generate()
    assert.equal(calls.length,0)
    assert.equal(data.errors.product,'unsupported')
    assert.match(data.diagnostics.product.failures[0],/schema/)
    assert.deepEqual(data.results,{})
  }
})

test('format rejection never retries with plain text or exposes server details', async () => {
  for (const status of [400,500,200]) {
    const {calls,generate} = fixture(() => Response.json({error:'unsupported format: private detail'},{status}))
    const data = await generate()
    assert.equal(data.errors.product,'unsupported')
    assert.doesNotMatch(JSON.stringify(data),/private detail/)
    assert.equal(calls.length,1)
    assert.deepEqual(data.results,{})
  }
})

test('rejects trailing commentary, a second object, missing or extra fields and malformed JSON', async () => {
  const valid = json(rows.product)
  for (const raw of [valid+'\nCommentary', valid+valid, valid.slice(0,-1),
    JSON.stringify({suggestions:[rows.product],extra:true}),
    json({...rows.product,kpi:undefined}),json({...rows.product,extra:'extra'})]) {
    const {calls,generate} = fixture(() => answer(raw))
    const data = await generate()
    assert.equal(data.errors.product,'invalid_output')
    assert.equal(calls.length,1)
    assert.deepEqual(data.results,{})
  }
})

test('length termination rejects even closed JSON and leaves prior results and worksheet intact', async () => {
  let first = true
  const {generate} = fixture(() => {
    if (first) { first=false; return answer(json(rows.product)) }
    return answer(json(rows.product),'length')
  })
  const prior = { ...await generateBlueprint(brief.original), ...(await generate()).results }
  const failed = await generate(['product','finance'])
  assert.deepEqual(failed.results,{})
  assert.equal(failed.errors.product,'truncated')
  assert.equal(failed.errors.finance,'truncated')
  assert.equal(failed.diagnostics.product.outputTokens,62)
  const merged = { ...prior, ...failed.results }
  assert.equal(merged.product.features[0].name,rows.product.feature)
  assert.equal(merged.finance,prior.finance)
})
