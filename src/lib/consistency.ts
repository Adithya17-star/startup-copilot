import type { Blueprint } from '../types'
import type { Section } from './local.ts'

// Flag pairs for review without inferring that either suggestion is true.
export function conflicts(plan: Partial<Blueprint>) {
  const warnings: string[] = []
  const entries = Object.entries(plan).filter(([key]) => key !== 'website')
    .map(([key, value]) => ({ key: key as Section, text: JSON.stringify(value) }))
  for (const [a,b,topic] of [
    [/\b(?:free forever|no fees|free only)\b/i, /\b(?:monthly subscription|paid only|charge a fee)\b/i, 'pricing'],
    [/\b(?:offline only|in.person only)\b/i, /\b(?:online only|online.only)\b/i, 'delivery channel'],
    [/\b(?:manual only|no software|no app)\b/i, /\b(?:custom app|native app|build an app)\b/i, 'implementation approach'],
    [/\b(?:businesses only|b2b only)\b/i, /\b(?:consumers only|b2c only)\b/i, 'target buyer'],
  ] as const) {
    const first = entries.find(row => a.test(row.text))
    const second = entries.find(row => row !== first && b.test(row.text))
    if (first && second) warnings.push('Compare ' + first.key + ' and ' + second.key + ' for different assumptions about ' + topic + '.')
  }
  return warnings
}
