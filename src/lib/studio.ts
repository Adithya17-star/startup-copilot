import { Home, Boxes, ShieldCheck, Rocket, TrendingUp, Lightbulb, FlaskConical, Box,
  BarChart3, Presentation, Users, Map, Code2, Wallet, Megaphone, PanelsTopLeft, FileText } from 'lucide-react'
import type { Section } from './local'
import type { Context } from './context'

export const lifecycle = [
  { label: 'Studio', icon: Home, target: null },
  { label: 'Build', icon: Boxes, target: 'product' },
  { label: 'Validate', icon: ShieldCheck, target: 'market' },
  { label: 'Launch', icon: Rocket, target: 'gtm' },
  { label: 'Grow', icon: TrendingUp, target: 'finance' },
] as const

export const modules = {
  pitch: { label: 'Pitch', icon: Presentation, phase: 'Build' },
  market: { label: 'Market', icon: Users, phase: 'Validate' },
  product: { label: 'Product', icon: Box, phase: 'Build' },
  roadmap: { label: 'Roadmap', icon: Map, phase: 'Build' },
  tech: { label: 'Technology', icon: Code2, phase: 'Build' },
  finance: { label: 'Financials', icon: Wallet, phase: 'Grow' },
  gtm: { label: 'Go-to-market', icon: Megaphone, phase: 'Launch' },
  website: { label: 'Landing page', icon: PanelsTopLeft, phase: 'Launch' },
} as const satisfies Record<Section, { label: string, icon: typeof Home, phase: string }>

export const actions = [
  { name: 'Start with an Idea', copy: 'Describe your business, goal and resources.', icon: Lightbulb, target: null },
  { name: 'Validate the Opportunity', copy: 'Explore demand, customers and feasibility.', icon: FlaskConical, target: 'market' },
  { name: 'Build What You Need', copy: 'Plan your product, tools and first release.', icon: Box, target: 'product' },
  { name: 'Launch and Operate', copy: 'Design your launch and channel tests.', icon: Rocket, target: 'gtm' },
  { name: 'Grow and Evolve', copy: 'Review costs, funding and revenue options.', icon: BarChart3, target: 'finance' },
] as const
export const shortcuts = [
  { label: 'Business brief', icon: FileText, target: 'brief' },
  { label: 'Financials', icon: BarChart3, target: 'finance' },
  { label: 'Landing page', icon: PanelsTopLeft, target: 'website' },
  { label: 'Pitch', icon: Presentation, target: 'pitch' },
] as const
export type Destination = Section | 'brief' | 'knowledge'
export function ventureName(c: Context) {
  return c.fields.identity || [c.fields.location, c.fields.offering].filter(Boolean).join(' ') || 'Untitled venture'
}

export function command(text: string): Destination | undefined {
  const input = text.trim().toLowerCase().replace(/^\//, '').replace(/^(open|show|review|edit|view|go to) (my |the )?/, '')
  const aliases: Record<Destination, RegExp> = {
    knowledge: /^(knowledge|business knowledge|decisions)$/,
    pitch: /^(pitch|idea analysis)$/, market: /^(market|market research|validate|customers)$/,
    product: /^(build|product|features)$/, roadmap: /^(roadmap|milestones|timeline)$/,
    tech: /^(tech|tech stack|technology)$/, finance: /^(grow|financials?|finance|budget|costs)$/,
    gtm: /^(gtm|launch|go.to.market|marketing)$/, website: /^(website|landing page)$/,
    brief: /^(business brief|brief|context)$/,
  }
  return (Object.keys(aliases) as Destination[]).find(k => aliases[k].test(input))
}
