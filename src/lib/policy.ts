import type { Section } from './local.ts'

type Task = Section | 'extract' | 'summarize' | 'template' | 'calculate'
export const profiles = [
  { match: /^qwen2\.5:3b(?:-|$)/i, tier: 'light' },
  { match: /^qwen3:4b(?:-|$)/i, tier: 'reasoning' },
]
export function route(tasks: readonly Task[], installed: string[], selected: string, adaptive = false) {
  const needed = tasks.filter(t => !['template','calculate','extract'].includes(t))
  if (!needed.length) return null
  if (!installed.includes(selected)) throw Error('missing_model')
  if (!adaptive) return selected
  const tier = needed.some(t => ['market','roadmap','finance','tech'].includes(t)) ? 'reasoning' : 'light'
  const matches = (name: string) => profiles.some(p => p.tier === tier && p.match.test(name))
  return matches(selected) ? selected : installed.find(matches) ?? selected
}
