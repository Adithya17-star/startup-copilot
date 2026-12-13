import type { Blueprint } from '../types'

export type Plan = Omit<Blueprint, 'website'>

type Reader<T> = (input: unknown, path: string) => T

function invalid(path: string): never {
  throw new Error('Missing or invalid field at ' + path)
}

const text: Reader<string> = (v, path) =>
  typeof v === 'string' && v.trim() ? v.trim() : invalid(path)

const percent: Reader<number> = (v, path) =>
  typeof v === 'number' && v >= 0 && v <= 100 ? v : invalid(path)

function choice<T extends string>(...options: T[]): Reader<T> {
  return (v, path) => options.find(option => option === v) ?? invalid(path)
}

function list<T>(read: Reader<T>): Reader<T[]> {
  return (v, path) => {
    if (!Array.isArray(v)) invalid(path)
    return v.map((item, i) => read(item, path + '[' + i + ']'))
  }
}

// Reconstruct known fields only. Raw website HTML is never part of a response.
function record<T extends object>(fields: { [K in keyof T]-?: Reader<T[K]> }): Reader<T> {
  return (v, path) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) invalid(path)
    const result = {} as T
    for (const key in fields) {
      const field = fields[key]((v as Record<string, unknown>)[key], path + '.' + key)
      if (field !== undefined) result[key] = field
    }
    return result
  }
}

const strings = list(text)
const metrics = list(record({
  label: text, value: text,
  color: (v, path) => v === undefined ? undefined :
    typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : invalid(path),
}))

const readPlan = record<Plan>({
  pitch: record({
    oneLiner: text, problem: text, solution: text, uvp: text,
    differentiators: strings, risks: strings, viabilityScore: percent,
    scoreBreakdown: list(record({ label: text, value: percent })),
  }),
  market: record({
    metrics, segments: list(record({ name: text, size: text, description: text })),
    competitors: list(record({ name: text, threat: choice('High', 'Medium', 'Low'), weakness: text })),
    alternatives: (v,path) => v === undefined ? undefined : strings(v,path),
    competitiveSummary: text, trends: strings,
  }),
  product: record({
    features: list(record({ name: text, priority: choice('MVP', 'V2', 'Future'), description: text })),
    revenueStreams: strings, pricing: text, kpis: strings,
  }),
  roadmap: record({
    phases: list(record({ phase: text, timeline: text, title: text, description: text, milestones: strings })),
    team: strings, funding: text,
  }),
  tech: record({
    stack: list(record({ role: text, tech: text, reason: text })),
    architecture: text, mvpTimeline: text, challenges: strings, services: strings,
  }),
  finance: record({
    metrics, projections: list(record({ year: text, revenue: text, pct: percent })),
    revenueOptions: (v,path) => v === undefined ? undefined : strings(v,path),
    missing: (v,path) => v === undefined ? undefined : strings(v,path),
    costs: strings, fundingStrategy: text, pitchPoints: strings,
  }),
  gtm: record({
    launchStrategy: text,
    channels: list(record({ name: text, priority: choice('Primary', 'Secondary'), description: text })),
    partnerships: strings, actionPlan: strings,
  }),
})

export function parseResponse(raw: string): Plan {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Expected a complete JSON blueprint.')
  }
  return readPlan(value, 'blueprint')
}
