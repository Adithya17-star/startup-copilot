import { test } from 'node:test'
import assert from 'node:assert/strict'
import { businessContext, extract, money, horizon, schedule } from '../src/lib/context.ts'
import { domainFor } from '../src/lib/domains.ts'
import { conflicts } from '../src/lib/consistency.ts'
import { route } from '../src/lib/policy.ts'
import { generateBlueprint } from '../src/lib/api.ts'
import { sections } from '../src/lib/local.ts'
import { check, promptFor } from '../server/quality.ts'
import { run } from '../server/sections.ts'
import { createApp } from '../server/app.ts'
import { ProviderError } from '../server/provider.ts'
import { ollama } from '../server/ollama.ts'

const idea = 'I want to start a food delivery business in Vijayawada with ₹2 lakh, but I have no business experience. I want to partner with local restaurants and launch a profitable business within six months.'
const c = businessContext(idea)
const models = ['qwen2.5:3b', 'qwen3:4b']
const settings = { model: models[0], mode: 'Quick', timeout: 30 }
const controller = () => new AbortController()
const execute = (generate, keys = sections, signal = controller().signal) =>
  run({ generate }, settings, c, keys, signal, () => {})
const response = row => ({ text: JSON.stringify({ suggestions: [row] }), usage: { inputTokens: 30, outputTokens: 18 } })
const drafts = {
  pitch: { oneLiner: 'Local meal ordering', problem: 'Limited lunch breaks', solution: 'Timed pickup', uvp: 'Local menus', differentiator: 'Narrow delivery zone', risk: 'Handoff delays' },
  market: { audience: 'Office lunch buyers', need: 'Predictable handoffs', alternativeToInvestigate: 'Canteens', trendToResearch: 'Interview diners about ordering frequency' },
  product: { feature: 'Preorder form', benefit: 'Plan delivery time', revenueStream: 'Delivery fee', pricingExperiment: 'Test willingness to pay', kpi: 'Reorders' },
  roadmap: { phase: 'Pilot', goal: 'Test demand', milestone: 'Record accepted orders', role: 'Coordinator', fundingQuestion: 'What is the handoff cost?' },
  tech: { technology: 'Spreadsheet', reason: 'Manual tracking', architecture: 'Shared order log', challenge: 'Privacy', service: 'Form' },
  finance: { costDriver: 'Courier costs', fundingConsideration: 'Compare supplier quotes', investorQuestion: 'Can each order cover delivery?' },
  gtm: { launchStrategy: 'Test office preorders', channel: 'Office group', experiment: 'Measure reorders', partnerType: 'Local restaurants', action: 'Offer lunch pilot' },
  website: { audience: 'Local diners', problem: 'Short lunch break?', solution: 'Choose a local lunch', nextStep: 'Explore the menu' },
}

test('benchmark separates founder, partners, unknown buyers and launch goal', () => {
  assert.equal(c.original, idea)
  assert.equal(c.fields.location, 'Vijayawada')
  assert.equal(c.fields.partners, 'local restaurants')
  assert.equal(c.fields.experience, 'no business experience')
  assert.equal(c.fields.customers, '')
  assert.equal(c.fields.offering, 'food delivery')
  assert.ok(c.unknowns.includes('Potential customers'))
  assert.match(c.fields.objective, /profitable/)
  assert.deepEqual(c.capital, { currency: 'INR', amount: 200000 })
  assert.equal(c.time.count, 6)
})

test('INR amounts, lakh, crore and grouped digits normalize without treating targets as capital', () => {
  for (const [input, amount] of [['₹2 lakh',200000],['Rs. 1.25 crore',12500000],['INR 12,34,567',1234567],['two lacs',200000],['₹25k',25000]]) {
    assert.equal(money(input)?.amount, amount)
  }
  assert.equal(money('six months'), null)
  assert.equal(extract('Revenue goal ₹5 lakh').capital, '')
  assert.equal(horizon('within three weeks').days, 21)
  assert.equal(schedule(c,1,2), 'Proposed months 4–6')
})

test('unknowns stay unknown, invalid corrections are rejected', () => {
  const x = businessContext('A workshop')
  assert.equal(x.capital, null)
  assert.equal(x.time, null)
  assert.deepEqual(x.assumptions, [])
  for (const edit of [{ deadline: 'eventually' }, { domain: 'constructor' }, { capital: '-100' }, { partners: 4 }]) {
    assert.throws(() => businessContext(idea, { ...c.fields, ...edit }))
  }
})

test('planning domains remain separate and software for restaurants is software', () => {
  for (const [offer, domain] of [['food delivery','food'], ['online store','retail'], ['SaaS for restaurants','software'],
    ['accounting agency','services'], ['community gathering','general']]) assert.equal(domainFor(offer), domain)
})

test('routing respects manual selection, uses one model per batch and avoids deterministic calls', () => {
  assert.equal(route(['finance'],models,models[0]),models[0])
  assert.equal(route(['finance'],models,models[0],true),models[1])
  assert.equal(route(sections,models,models[0],true),models[1])
  assert.equal(route(['summarize'],models,models[1],true),models[0])
  assert.equal(route(['calculate','extract','template'],[],''),null)
  assert.equal(route(['tech'],['local'],'local',true),'local')
  assert.throws(() => route(['pitch'],models,'missing'))
})

test('section prompts include applied constraints and exclude private details from website', () => {
  const finance = promptFor('finance',c,['costDriver'],1)
  for (const term of ['200000','six months','no business experience','Packaging','local restaurants']) assert.ok(finance.includes(term))
  const site = promptFor('website',c,['solution'],1)
  assert.doesNotMatch(site, /200000|no business experience|six months/)
  assert.match(site,/Vijayawada/)
})

test('semantic errors, uncertain warnings and cross-section mismatches are distinct', () => {
  for (const row of [{ audience:'Inexperienced founders' }, { goal:'Spend ₹3 lakh' }, { goal:'Launch in nine months' }, { need:'40% conversion' }])
    assert.ok(check('market',[row],c).errors.length)
  const soft = check('gtm',[{ action:'Awareness', channel:'Awareness' }],c)
  assert.equal(soft.errors.length,0)
  assert.ok(soft.warnings.length >= 2)
  assert.equal(conflicts({ product: { pricing:'free forever' }, finance: { fundingStrategy:'monthly subscription' } }).length,1)
})

test('Vijayawada mock generates eight sections without presenting unverified numbers', async () => {
  let n = 0
  const data = await execute(async () => response(drafts[sections[n++]]))
  assert.deepEqual(Object.keys(data.results), [...sections])
  assert.deepEqual(data.errors,{})
  assert.equal(data.results.finance.metrics[0].value,'₹2,00,000')
  assert.equal(data.results.finance.metrics[1].value,'Unknown')
  assert.deepEqual(data.results.finance.projections,[])
  assert.equal(data.results.market.metrics[0].value,'Unknown')
  assert.match(data.results.roadmap.phases[0].timeline,/1–6/)
  assert.match(data.results.gtm.actionPlan.at(-1),/repeat orders/)
  assert.match(data.results.website, /Choose a local lunch/)
  for (const html of [data.results.website,(await generateBlueprint(idea)).website]) {
    assert.match(html,/Get local meals delivered in Vijayawada/)
    assert.doesNotMatch(html,/₹|food delivery business|experience|restaurants|six months|I want/)
  }
  assert.doesNotMatch(JSON.stringify(data.diagnostics),/Vijayawada|Courier costs|lunch|₹/)
  assert.equal(data.diagnostics.finance.outputTokens,18)
  assert.ok(data.diagnostics.website.durationMs >= 0)
})

test('one focused repair only, otherwise keep valid siblings', async () => {
  let calls = 0
  const generate = async o => {
    calls++
    if (calls === 2) assert.match(o.prompt,/Correct these issues/)
    return response(calls <= 2 ? { ...drafts.market, audience:'First-time entrepreneurs' } : drafts.finance)
  }
  const data = await execute(generate,['market','finance'])
  assert.equal(calls,3)
  assert.equal(data.diagnostics.market.repairs,1)
  assert.equal(data.diagnostics.market.inputTokens,60)
  assert.equal(data.errors.market,'invalid_output')
  assert.equal(data.results.market,undefined)
  assert.ok(data.results.finance)
})

test('successful repair preserves validation history and returns corrected result', async () => {
  let n=0
  const data=await execute(async () => response(n++ ? drafts.market : { ...drafts.market, audience:'Inexperienced founders' }),['market'])
  assert.equal(data.results.market.segments[0].name,'Office lunch buyers')
  assert.equal(data.diagnostics.market.repairs,1)
  assert.equal(data.diagnostics.market.failures.length,1)
})

test('timeouts and cancellation have private diagnostic codes', async () => {
  const timed = await execute(async () => { throw new ProviderError('timeout') },['tech'])
  assert.equal(timed.diagnostics.tech.timedOut,true)
  const cancel = controller()
  const data = await execute(async () => { cancel.abort(); throw Error(idea) },['tech'],cancel.signal)
  assert.equal(data.diagnostics.tech.cancelled,true)
  assert.doesNotMatch(JSON.stringify(data),/Vijayawada/)
})

test('truncated provider output keeps token counts without storing model text', async () => {
  const p = ollama(undefined, async url => Response.json(url.endsWith('show') ? { capabilities:['completion'] } :
    { done:true, done_reason:'length', response:idea, eval_count:220 }))
  const data = await execute(p.generate,['pitch'])
  assert.equal(data.diagnostics.pitch.truncated,true)
  assert.equal(data.diagnostics.pitch.outputTokens,220)
  assert.doesNotMatch(JSON.stringify(data),/Vijayawada/)
})

test('API validates corrections and applies them to prompts without stale raw values', async t => {
  let prompt
  const app = await createApp({ models:async () => [{ name:models[0] }], generate:async o => { prompt=o.prompt; return response(drafts.finance) } })
  t.after(() => app.close())
  const post = changes => app.inject({ method:'POST', url:'/api/generate/finance', headers:{ host:'127.0.0.1:8787' },
    payload:{ id:'brief-job', settings, idea, context:{ ...c.fields,...changes } } })
  assert.equal((await post({ customers:[] })).statusCode,400)
  assert.equal((await post({ location:'Chennai',capital:'₹1 lakh' })).statusCode,200)
  assert.match(prompt,/Chennai/)
  assert.doesNotMatch(prompt,/Vijayawada|200000/)
})

test('capital labels and founder experience are distinct from deadlines and buyers', () => {
  const details = extract('I have 3 years of experience. I have ₹4 lakh to start a retail shop for families in Pune within 8 weeks.')
  assert.equal(details.capital,'₹400000')
  assert.equal(details.customers,'families')
  assert.equal(details.deadline,'8 weeks')
  assert.equal(extract('₹2 lakh capital to start a shop').capital,'₹200000')
  assert.equal(extract('I want a profitable business in seven months').location,'')
})

test('website copy cannot use the founder narrative as a benefit headline', async () => {
  const data = await execute(async () => response({ ...drafts.website, solution: 'I want to start a profitable business' }),['website'])
  assert.equal(data.errors.website,'invalid_output')
  assert.equal(data.results.website,undefined)
  assert.match(data.diagnostics.website.failures.join(' '),/customer benefit/)
})

for (const key of ['product','finance']) {
  test(key + ' constrains numerical copy and uses a bounded correction for a noncompliant provider', async () => {
    let attempts = 0
    const data = await execute(async options => {
      const property = key === 'product' ? 'pricingExperiment' : 'costDriver'
      const pattern = new RegExp(options.schema.properties.suggestions.items.properties[property].pattern)
      assert.equal(pattern.test('₹500'), false)
      assert.equal(pattern.test('15% margin'), false)
      assert.equal(pattern.test(drafts[key][property]), true)
      if (++attempts === 1) return response({ ...drafts[key], [property]: '₹500' })
      assert.match(options.prompt, /Omit digits/)
      return response(drafts[key])
    }, [key])
    assert.equal(attempts, 2)
    assert.ok(data.results[key])
    assert.doesNotMatch(JSON.stringify(data.results),/₹500/)
    assert.equal(data.diagnostics[key].repairs,1)
  })
}

test('extracts explicit founder experience with spelled-out and numeric durations', () => {
  for (const duration of ['three', '3']) {
    const idea = `I want to start a solar panel installation business in Hyderabad with ₹5 lakh. I have ${duration} years of electrical engineering experience and want to serve residential homeowners.`
    const fields = extract(idea)
    assert.equal(fields.experience, `${duration} years of electrical engineering experience`)
    assert.equal(fields.capital, '₹500000')
    assert.equal(fields.customers, 'residential homeowners')
    assert.equal(fields.deadline, '')
  }
  assert.equal(extract('I want to start a bakery.').experience, '')
})
