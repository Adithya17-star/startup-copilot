import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sections, modes } from '../src/lib/local.ts'
import { businessContext } from '../src/lib/context.ts'
import { allocation, ollama } from '../server/ollama.ts'
import { run } from '../server/sections.ts'

const c = businessContext('Local delivery')
const settings = { model: 'mock', mode: 'Quick', timeout: 120 }
const invoke = (provider, mode, keys, repair = true) =>
  run(provider, { ...settings, mode }, c, keys, new AbortController().signal, () => {}, repair)

for (const [mode, expected] of Object.entries({
  Quick: [220,300,400,350,300,400,300,350],
  Balanced: [400,450,600,500,450,600,450,500],
  Deep: [640,700,900,800,700,900,700,800],
})) {
  test(mode + ' allocates all section budgets and preserves suggestion limits', async () => {
    const caps = []
    const provider = { async generate(options) {
      caps.push(options.tokens)
      const rows = options.schema.properties.suggestions
      assert.equal(rows.maxItems, modes[mode].items)
      const row = Object.fromEntries(rows.items.required.map(k => [k,'Draft ' + k]))
      return { text: JSON.stringify({ suggestions: [row] }), usage: { inputTokens: 100, outputTokens: 70 } }
    } }
    const data = await invoke(provider,mode,sections)
    assert.deepEqual(caps, expected)
    assert.deepEqual(Object.keys(data.results), [...sections])
    assert.deepEqual(sections.map(k => data.diagnostics[k].tokenBudget), expected)
  })
}

test('context reserves UTF-8 input and framing, caps the window and rejects overflow', () => {
  assert.deepEqual(allocation('₹',400,256), { num_predict: 125, num_ctx: 256 })
  assert.deepEqual(allocation('short',900,262144), { num_predict: 900, num_ctx: 4096 })
  assert.throws(() => allocation('x'.repeat(3968),400), { code:'context_limit' })
})

test('small model window clamps request and truncated complete-looking JSON never replaces a section', async () => {
  let chat
  const provider = ollama(undefined, async (url,init) => {
    if (url.endsWith('show')) return Response.json({ capabilities:['completion','thinking'],
      model_info:{ 'general.architecture':'mock', 'mock.context_length':2048 } })
    chat = JSON.parse(init.body)
    return Response.json({ response: JSON.stringify({ suggestions:[{
      costDriver:'Packaging', fundingConsideration:'Get quotes', investorQuestion:'What costs recur?',
    }] }), done:true, done_reason:'length', prompt_eval_count:180, eval_count:chat.options.num_predict })
  })
  const result = await invoke(provider,'Deep',['finance'])
  const d = result.diagnostics.finance
  assert.equal(chat.think,false)
  assert.equal(chat.options.num_ctx,2048)
  assert.ok(chat.options.num_predict < 900)
  assert.equal(d.tokenBudget,900)
  assert.equal(d.outputTokens,chat.options.num_predict)
  assert.equal(d.attempts[0].limit,chat.options.num_predict)
  assert.equal(d.attempts[0].thinkingObserved,false)
  assert.equal(d.truncated,true)
  assert.equal(d.repairs,0)
  assert.deepEqual(result.results,{})
})

test('one-shot validation skips semantic retries and keeps the failed attempt counts', async () => {
  let calls = 0
  const result = await invoke({ async generate() {
    calls++
    return { text:JSON.stringify({ suggestions:[{ costDriver:'₹500', fundingConsideration:'Check quotes',
      investorQuestion:'Cost?' }] }),usage:{ inputTokens:120,outputTokens:52 } }
  } },'Quick',['finance'],false)
  assert.equal(calls,1)
  assert.equal(result.errors.finance,'invalid_output')
  assert.equal(result.diagnostics.finance.attempts[0].outputTokens,52)
  assert.equal(result.diagnostics.finance.repairs,0)
})
