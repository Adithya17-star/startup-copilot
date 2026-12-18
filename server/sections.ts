import { groundedPlan } from '../src/lib/planner.ts'
import { evidenceText } from './assistant.ts'
import type { Entry } from '../src/lib/work.ts'
import { budgetLabel, schedule, headline } from '../src/lib/context.ts'
import type { Context } from '../src/lib/context.ts'
import type { Knowledge } from '../src/lib/knowledge.ts'
import type { Diagnostic } from '../src/lib/local.ts'
import { conflicts } from '../src/lib/consistency.ts'
import { check, descriptiveOnly, promptFor } from './quality.ts'
import { landingPage } from '../src/lib/api.ts'
import type { Blueprint } from '../src/types/index.ts'
import { modes } from '../src/lib/local.ts'
import type { Section, Settings } from '../src/lib/local.ts'
import type { Provider, Usage } from './provider.ts'
import { failure, ProviderError } from './provider.ts'

const fields = {
  pitch: ['oneLiner','problem','solution','uvp','differentiator','risk'],
  market: ['audience','need','alternativeToInvestigate','trendToResearch'],
  product: ['feature','benefit','revenueStream','pricingExperiment','kpi'],
  roadmap: ['phase','goal','milestone','role','fundingQuestion'],
  tech: ['technology','reason','architecture','challenge','service'],
  finance: ['costDriver','fundingConsideration','investorQuestion'],
  gtm: ['launchStrategy','channel','experiment','partnerType','action'],
  website: ['audience','problem','solution','nextStep'],
}
const banned = /testimonial|endorsed by|trusted by|rated by|star rating|satisfaction rate|\d[\d,.]*\s*[km+]*\s*(users|customers|clients|downloads)|[★⭐]/i
function invalid(): never { throw new ProviderError('invalid_output') }

function sectionSchema(section: Section, maxItems: number, locked: Record<string, string[]> = {}) {
  const keys = fields[section]
  // Ollama compiles patterns into grammar rules inside the JSON quotes.
  // A negated class must not consume string delimiters, escapes or raw controls.
  const excluded = descriptiveOnly(section) ? '0-9%$£€₹' : ''
  const pattern = '^[^' + excluded + '<>"\\\\\\x00-\\x1f]+$'
  const field = { type: 'string', minLength: 1, maxLength: 260, pattern }
  const items = {
    type: 'object', additionalProperties: false, required: keys,
    properties: Object.fromEntries(keys.map(k => [k, { ...field, ...(locked[k] ? { enum: locked[k] } : {}) }])),
  }
  return {
    type: 'object', required: ['suggestions'], additionalProperties: false,
    properties: { suggestions: { type: 'array', minItems: 1, maxItems, items } },
  }
}

function parse(raw: string, schema: ReturnType<typeof sectionSchema>) {
  const { minItems, maxItems, items } = schema.properties.suggestions
  const keys = items.required
  let rows: unknown
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        !Object.hasOwn(data, 'suggestions') || Object.keys(data).length !== 1) invalid()
    rows = data.suggestions
  } catch { invalid() }
  if (!Array.isArray(rows) || rows.length < minItems || rows.length > maxItems) invalid()
  return rows.map((row): Record<string, string> => {
    if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== keys.length) invalid()
    for (const key of keys) {
      const value = row[key]
      if (!Object.hasOwn(row, key) || typeof value !== 'string' || !value.trim() ||
          value.length > items.properties[key].maxLength || banned.test(value) ||
          (items.properties[key].enum && !items.properties[key].enum.includes(value)) ||
          /[<>]/.test(value)) invalid()
    }
    return row
  })
}

function assemble(section: Section, rows: Record<string,string>[], c: Context, knowledge?: Knowledge): Partial<Blueprint> {
  const g = c.guidance
  const a = rows[0]
  const distinct = (values: string[]) => [...new Map(values.map(v => [v.trim().toLowerCase(), v.trim()])).values()]
  const all = (key: string) => distinct(rows.map(r => r[key]))
  switch (section) {
    case 'pitch': return { pitch: {
      oneLiner: a.oneLiner, problem: a.problem, solution: a.solution, uvp: a.uvp,
      differentiators: all('differentiator'), risks: all('risk'), viabilityScore: null, scoreBreakdown: [],
    } }
    case 'market': return { market: {
      metrics: [{ label: 'Market size', value: 'Unknown' }],
      segments: rows.map(r => ({ name: r.audience, description: r.need, size: 'Unknown' })),
      competitiveSummary: g.validate, alternatives: all('alternativeToInvestigate'), competitors: [], trends: all('trendToResearch'),
    } }
    case 'product': return { product: {
      features: rows.map(r => ({ name: r.feature, description: r.benefit, priority: 'MVP' })),
      revenueStreams: knowledge?.revenue.value ? [knowledge.revenue.value] : all('revenueStream'), pricing: a.pricingExperiment, kpis: all('kpi'),
    } }
    case 'roadmap': return { roadmap: {
      phases: rows.map((r,i) => ({ phase: 'Phase ' + (i+1), title: r.phase, description: r.goal,
        timeline: schedule(c,i,rows.length), milestones: [
          r.milestone, i ? 'Depends on completion of phase ' + i : 'First validate demand. ' + g.validate,
        ] })),
      team: all('role'), funding: a.fundingQuestion,
    } }
    case 'tech': return { tech: {
      stack: rows.map(r => ({ role: 'Candidate', tech: r.technology, reason: r.reason })),
      architecture: a.architecture, challenges: all('challenge'), services: all('service'), mvpTimeline: schedule(c,0,3),
    } }
    case 'finance': return { finance: {
      metrics: [{ label: 'Founder capital', value: budgetLabel(c) }, { label: 'Revenue', value: 'Unknown' }],
      projections: [], costs: distinct([...g.costs, ...all('costDriver')]),
      revenueOptions: knowledge?.revenue.value ? [knowledge.revenue.value] : g.revenue, missing: ['Selling price', 'Sales volume', 'Variable cost per sale', 'Fixed costs'],
      fundingStrategy: a.fundingConsideration, pitchPoints: all('investorQuestion'),
    } }
    case 'gtm': return { gtm: {
      launchStrategy: a.launchStrategy, partnerships: all('partnerType'), actionPlan: [...all('action'), 'Measure ' + g.measure + ' before expanding the pilot.'],
      channels: rows.map((r,i) => ({ name: r.channel, priority: i ? 'Secondary' : 'Primary', description: r.experiment })),
    } }
    case 'website': {
      if (rows.some(row => Object.values(row).some(v => /\d|%|reviews?|testimonials?|ratings?|endorse|trusted|thousands|millions|loved by|used by|rated|stars?|award.winning|satisfied|recommended by/i.test(v)))) invalid()
      return { website: landingPage(knowledge?.planned.value && knowledge.customers.value ? 'Explore a proposed ' + knowledge.offering.value + ' service' : headline(c), 'Concept in development · not yet available', knowledge?.planned.value && knowledge.customers.value ? ['For ' + knowledge.customers.value + (knowledge.location.value ? ' in ' + knowledge.location.value : '') + '.', 'Planned workflow: ' + knowledge.planned.value + '.', ...all('nextStep')] : [a.solution, a.problem, ...all('nextStep')]) }
    }
  }
}

export async function run(provider: Provider, settings: Settings, c: Context, requested: Section[],
  signal: AbortSignal, progress: (section: Section) => void, allowRepair = true, knowledge?: Knowledge, entries:Entry[] = []) {
  const diagnostics: Partial<Record<Section, Diagnostic>> = {}
  const results: Partial<Blueprint> = {}
  const errors: Partial<Record<Section, string>> = {}
  const usage: Partial<Record<Section, Usage>> = {}
  const mode = modes[settings.mode]
  for (const section of requested) {
    if (signal.aborted) break
    progress(section)
    const plan = knowledge ? groundedPlan(c, knowledge) : undefined
    const locked: Record<string, string[]> = {}
    // Lock only safe, short, validated public copy. The model still supplies pitch risks
    // and differentiators; website chooses a safe invitation rather than inventing claims.
    if (plan && knowledge?.planned.value && knowledge.customers.value) {
      const candidate: Record<string,string> | undefined = section === 'pitch' ? {
        oneLiner: plan.pitch.oneLiner, problem: plan.pitch.problem,
        solution: plan.pitch.solution, uvp: plan.pitch.uvp,
      } : section === 'website' ? {
        audience: knowledge.customers.value, problem: plan.pitch.problem,
        solution: plan.pitch.uvp, nextStep: 'Share feedback on this proposed concept.',
      } : undefined
      // eslint-disable-next-line no-control-regex -- Reject control characters in constrained JSON text.
      if (candidate && Object.values(candidate).every(v => typeof v === 'string' && v.length <= 260 && /^[^0-9%$£€₹<>"\\\x00-\x1f]+$/.test(v)) &&
          !check(section, [candidate], c, knowledge).errors.length) {
        for (const [key,value] of Object.entries(candidate)) locked[key] = [value]
        if (section === 'website') locked.nextStep.push('Register interest in the proposed concept.')
      }
    }
    const schema = sectionSchema(section, Object.keys(locked).length ? 1 : mode.items, locked)
    const { items, maxItems } = schema.properties.suggestions
    const started = performance.now()
    const budget = settings.timeout * 1000
    const deadline = AbortSignal.timeout(budget)
    const bounded = AbortSignal.any([signal, deadline])
    const d: Diagnostic = {
      section, model: settings.model, tokenBudget: mode.tokens[section], attempts: [], reason: 'completed', durationMs: 0, repairs: 0,
      truncated: false, timedOut: false, cancelled: false, failures: [], warnings: [],
    }
    diagnostics[section] = d
    function account(stats: Usage) {
      d.attempts.push({
        limit: stats.effectiveLimit ?? d.tokenBudget, inputTokens: stats.inputTokens,
        outputTokens: stats.outputTokens, thinkingObserved: stats.thinkingObserved,
      })
      for (const key of ['inputTokens','outputTokens'] as const) {
        if (stats[key] !== undefined) d[key] = (d[key] ?? 0) + stats[key]
      }
    }
    try {
      const prompt = promptFor(section, c, items.required, maxItems,knowledge) + evidenceText(entries,section) +
        (Object.keys(locked).length ? '\nUse the exact allowed text for these fields; only choose from the listed values: ' + JSON.stringify(locked) : '')
      for (let attempt = 0; attempt <= 1; attempt++) {
        bounded.throwIfAborted()
        const response = await provider.generate({
          signal: bounded, model: settings.model, timeoutMs: Math.max(1, Math.floor(budget - (performance.now() - started))),
          tokens: d.tokenBudget, schema,
          prompt: attempt ? prompt + '\nCorrect these issues: ' + d.failures.join(' ') : prompt,
        })
        account(response.usage)
        bounded.throwIfAborted()
        const rows = parse(response.text, schema)
        const review = check(section, rows, c,knowledge)
        if (rows.some(row => items.required.some(k => !new RegExp(items.properties[k].pattern).test(row[k]))))
          review.errors.push('Use single-line text without double quotes or backslashes.' +
            (descriptiveOnly(section) ? ' Omit digits, currency and percentages, including the supplied budget.' : ''))
        d.warnings = review.warnings
        if (review.errors.length) {
          d.failures = review.errors
          const elapsed = performance.now() - started
          if (!allowRepair || attempt || budget - elapsed < Math.max(3000, elapsed)) invalid()
          d.repairs = 1
          continue
        }
        const draft = assemble(section, rows, c, knowledge)
        // Keep AI wording where validated; structural decisions belong to the planner.
        if (knowledge && plan) {
          if (section === 'product' && knowledge.planned.value && draft.product) draft.product = { ...draft.product, features: plan.product.features, pricing: plan.product.pricing, kpis: plan.product.kpis }
          if (section === 'market' && knowledge.customers.value && draft.market) draft.market.segments = plan.market.segments.map(segment => draft.market!.segments.find(r => r.name.toLowerCase() === segment.name.toLowerCase()) ?? segment)
          if (section === 'finance' && draft.finance) draft.finance = { ...draft.finance, costs: plan.finance.costs, missing: plan.finance.missing, fundingStrategy: plan.finance.fundingStrategy, pitchPoints: plan.finance.pitchPoints }
          if (section === 'gtm' && knowledge.customers.value && draft.gtm) draft.gtm = { ...draft.gtm, channels: plan.gtm.channels, partnerships: plan.gtm.partnerships, actionPlan: plan.gtm.actionPlan }
          if (section === 'tech' && /manual|whatsapp/i.test(knowledge.planned.value + ' ' + knowledge.operations.value)) draft.tech = plan.tech
          if (section === 'roadmap' && c.time && draft.roadmap) draft.roadmap = plan.roadmap
        }
        // Validate the actual public-facing fields after deterministic assembly.
        const finalPitch = draft.pitch
        const finalRows = finalPitch ? finalPitch.differentiators.map(differentiator => ({
          oneLiner:finalPitch.oneLiner, problem:finalPitch.problem, solution:finalPitch.solution,
          uvp:finalPitch.uvp, differentiator, risk:finalPitch.risks[0] ?? '',
        })) : draft.product ? draft.product.features.map(feature => ({feature:feature.name,benefit:feature.description})) : []
        const finalReview = finalRows.length ? check(section,finalRows,c,knowledge) : {errors:[],warnings:[]}
        if (finalReview.errors.length) {
          d.failures = finalReview.errors
          invalid()
        }
        d.warnings.push(...finalReview.warnings)
        Object.assign(results, draft)
        d.warnings.push(...conflicts(results).filter(w => w.includes(section)))
        usage[section] = response.usage
        break
      }
    } catch (error) {
      if (error instanceof ProviderError && error.usage) account(error.usage)
      const reason = signal.aborted ? 'cancelled' : deadline.aborted ? 'timeout' : failure(error)
      d.reason = reason
      d.truncated = reason === 'truncated'
      d.timedOut = reason === 'timeout'
      d.cancelled = reason === 'cancelled'
      if (reason === 'unsupported')
        d.failures.push('The local provider cannot use the required JSON schema with thinking off. Previous content kept.')
      if (reason === 'invalid_output' && !d.failures.length)
        d.failures.push('Incomplete JSON, missing fields or disallowed copy.')
      errors[section] = reason
      if (reason !== 'invalid_output' && reason !== 'truncated') break
    } finally {
      d.durationMs = Math.round(performance.now() - started)
    }
  }
  return { results, usage, errors, diagnostics, cancelled: signal.aborted }
}
