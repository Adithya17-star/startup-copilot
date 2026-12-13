import type { Blueprint } from '../types'

export const sections = ['pitch','market','product','roadmap','tech','finance','gtm','website'] as const
export type Section = typeof sections[number]
type Mode = 'Quick' | 'Balanced' | 'Deep'
type ModeLimits = { items: number, tokens: Record<Section, number> }
export const modes: Record<Mode, ModeLimits> = {
  Quick: { items: 1, tokens: {
    pitch: 220, market: 300, product: 400, roadmap: 350, tech: 300, finance: 400, gtm: 300, website: 350,
  } },
  Balanced: { items: 2, tokens: {
    pitch: 400, market: 450, product: 600, roadmap: 500, tech: 450, finance: 600, gtm: 450, website: 500,
  } },
  Deep: { items: 3, tokens: {
    pitch: 640, market: 700, product: 900, roadmap: 800, tech: 700, finance: 900, gtm: 700, website: 800,
  } },
}
export type Settings = { model: string, mode: keyof typeof modes, timeout: number }
export const defaults: Settings = { model: '', mode: 'Balanced', timeout: 120 }
export type Diagnostic = {
  model: string, section: Section, durationMs: number, inputTokens?: number, outputTokens?: number,
  tokenBudget: number, attempts: { limit: number, inputTokens?: number, outputTokens?: number, thinkingObserved?: boolean }[]
  reason: string, truncated: boolean, failures: string[], warnings: string[], repairs: number,
  timedOut: boolean, cancelled: boolean
}
export type Generation = {
  diagnostics: Partial<Record<Section, Diagnostic>>
  results: Partial<Blueprint>
  errors: Partial<Record<Section, string>>
  cancelled: boolean
}
export function validSettings(v: unknown): v is Settings {
  if (!v || typeof v !== 'object') return false
  const s = v as Settings
  return Object.keys(s).length === 3 && typeof s.model === 'string' &&
    /^[a-zA-Z0-9_.:/-]{1,180}$/.test(s.model) &&
    typeof s.mode === 'string' && Object.prototype.hasOwnProperty.call(modes, s.mode) &&
    Number.isInteger(s.timeout) && s.timeout >= 10 && s.timeout <= 600
}
