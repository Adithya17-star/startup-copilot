import { businessContext, headline, budgetLabel, schedule } from './context.ts'
import type { Context } from './context.ts'
import type { Blueprint } from '../types'
import type { Plan } from './response'

export function validateIdea(input: string): string {
  if (typeof input !== 'string' || !input.trim()) throw new Error('Enter a startup idea.')
  if (input.length > 2000) throw new Error('Keep the idea within 2,000 characters.')
  return input.trim()
}

// Local prompts only. No model, invented estimates or network requests.
export function worksheet(c: Context): Plan {
  const idea = c.original
  const g = c.guidance
  return {
    pitch: {
      oneLiner: idea, problem: 'Who experiences this problem, and how often?',
      solution: 'Describe the smallest change that would help.',
      uvp: 'Why would someone switch from their current approach?',
      differentiators: ['Identify one advantage you can demonstrate.'],
      risks: ['Which assumption could invalidate the idea?'],
      viabilityScore: null, scoreBreakdown: [],
    },
    market: {
      metrics: [{ label: 'Market size', value: 'Unknown' }],
      segments: [{ name: c.fields.customers || 'First audience', size: 'Unverified', description: g.validate }],
      competitors: [], competitiveSummary: 'List current alternatives and compare their costs.',
      trends: ['Find recent evidence for a change in demand.'],
    },
    product: {
      features: [{ name: 'Core workflow', priority: 'MVP', description: g.pilot }],
      revenueStreams: ['Identify who would pay and for what.'],
      pricing: 'Test willingness to pay before choosing a price.',
      kpis: ['Choose one observable measure of success.'],
    },
    roadmap: {
      phases: [{ phase: 'Discovery', timeline: schedule(c, 0, 1), title: 'Validate the need',
        description: 'Speak to prospective customers.', milestones: ['Record evidence for and against the idea.'] }],
      team: ['Who owns the next experiment?'], funding: 'Estimate the cost of validation.',
    },
    tech: {
      stack: [{ role: 'Prototype', tech: 'Undecided', reason: 'Choose the simplest tool that can test the workflow.' }],
      architecture: 'Map the data needed for the first workflow.', mvpTimeline: schedule(c, 0, 1),
      challenges: ['Identify the biggest technical uncertainty.'], services: ['List required integrations.'],
    },
    finance: {
      metrics: [{ label: 'Founder capital', value: budgetLabel(c) }, { label: 'Revenue', value: 'Unestimated' }], projections: [],
      costs: g.costs, revenueOptions: g.revenue, missing: ['Price', 'Sales volume', 'Unit costs'],
      fundingStrategy: 'Estimate expenses before setting a funding target.',
      pitchPoints: ['Document assumptions and evidence for each figure.'],
    },
    gtm: {
      launchStrategy: 'Track ' + g.measure + '.',
      channels: [{ name: 'First channel', priority: 'Primary', description: 'Where does your audience already gather?' }],
      partnerships: ['Who already serves your audience?'],
      actionPlan: ['Choose a channel.', 'Test one message.', 'Review responses before expanding.'],
    },
  }
}

export async function generateBlueprint(input: string): Promise<Blueprint> {
  const idea = validateIdea(input)
  const c = businessContext(idea)
  return { ...worksheet(c), website: landingPage(headline(c)) }
}

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
}

export function landingPage(idea: string, subtitle = 'Concept in development', copy: string[] = []): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"/>
<title>Startup concept</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#060B18;color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;line-height:1.6}
nav{position:sticky;top:0;background:rgba(6,11,24,0.9);backdrop-filter:blur(20px);padding:1rem 2rem;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1F2D45;z-index:100}
.logo{font-size:1.3rem;font-weight:800;background:linear-gradient(135deg,#6366F1,#14B8A6);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.hero{padding:5rem 2rem;text-align:center;background:radial-gradient(ellipse at 50% 0%,rgba(99,102,241,0.15),transparent 70%)}
.hero h1{font-size:clamp(2.5rem,6vw,4rem);font-weight:900;line-height:1.1;margin-bottom:1.5rem;letter-spacing:-.03em}
.hero h1 span{background:linear-gradient(135deg,#818CF8,#14B8A6);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.hero p{font-size:1.15rem;color:#94A3B8;max-width:560px;margin:0 auto 2.5rem}

.hero h1 { overflow-wrap: anywhere; }
</style>
</head>
<body>
<nav><div class="logo">Startup concept</div>Draft</nav>
<main class="hero">
  <h1><span>${esc(idea)}</span></h1>
  <p>${esc(subtitle)}</p>
  ${copy.map(line => `<p>${esc(line)}</p>`).join('\n')}
</main>
</body>
</html>`
}
