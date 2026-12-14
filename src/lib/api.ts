import { groundedPlan } from './planner.ts'
import type { Knowledge } from './knowledge.ts'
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
export function worksheet(c: Context, knowledge?: Knowledge): Plan {
  if (knowledge) return groundedPlan(c, knowledge)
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
      phases: [
        { phase: 'Discovery', timeline: schedule(c, 0, 3), title: 'Validate the need', description: g.validate, milestones: ['Record evidence for and against the idea.'] },
        { phase: 'Pilot', timeline: schedule(c, 1, 3), title: 'Test the smallest workflow', description: g.pilot, milestones: ['Record costs and ' + g.measure + '.'] },
        { phase: 'Review', timeline: schedule(c, 2, 3), title: 'Decide whether to expand', description: 'Compare pilot evidence with the founder objective before spending more.', milestones: ['Review demand, costs and unresolved risks.'] },
      ],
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
body{background:radial-gradient(ellipse at 12% 75%,#623f3d68,transparent 52%),radial-gradient(ellipse at 90% 10%,#43588677,transparent 64%),#10131e;color:#f7f4ff;font-family:system-ui,sans-serif;min-height:100vh;line-height:1.6}
nav{background:#161a2c88;border-bottom:1px solid #cbd8ff38;padding:1rem 5%;display:flex;justify-content:space-between;color:#ffda9e}
.logo{font-weight:600;color:#fff}
.hero{padding:clamp(3rem,10vh,8rem) 6%;text-align:center;overflow-wrap:anywhere}
.hero h1{font:normal clamp(2.4rem,7vw,5rem)/1.03 Georgia,serif;letter-spacing:-.045em;max-width:21ch;margin:auto}
.hero p{font-size:1.05rem;color:#d6d9ea;max-width:44ch;margin:1.15rem auto}
.hero p:first-of-type{color:#ffce99;font-size:.8rem;letter-spacing:.08em}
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
