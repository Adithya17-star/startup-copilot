import { labels } from './context.ts'
import type { Details } from './context.ts'
import type { Section } from './local.ts'

export const topics = {
  ...labels, founder: 'Founder name', geography: 'Service area', financialLimits: 'Financial constraints',
  needs: 'Customer problems and needs', suppliers: 'Suppliers', existing: 'Existing capabilities and credentials',
  planned: 'Proposed capabilities', revenue: 'Revenue streams', pricing: 'Pricing decisions',
  operations: 'Operating model', questions: 'Open questions',
}
export type Topic = keyof typeof topics
export const keys = Object.keys(topics) as Topic[]
export type Fact = {
  id: string, value: string, state: 'provided'|'confirmed'|'unknown',
  origin: 'idea'|'brief'|'founder'|'suggestion', revision: number, updatedAt: string, proposalId?: string
}
export type Knowledge = Record<Topic, Fact>
export type Proposal = {
  id: string, key: Topic, value: string, section: Section, model: string, revision: number,
  status: 'pending'|'confirmed'|'rejected', createdAt: string, reviewedAt: string|null
}
export type Decision = { action:'set'|'confirm', key:Topic, value:string } |
  { action:'accept'|'reject', proposalId:string }

export function fromBrief(id:string, fields:Details, revision:number, updatedAt:string, previous?:Knowledge): Knowledge {
  const next = {} as Knowledge
  for (const key of keys) {
    const value = key in labels ? fields[key as keyof typeof labels].trim() : ''
    const prior = previous?.[key]
    next[key] = prior && (!(key in labels) || prior.value === value) ? prior : {
      id:id + '/' + key, value, state:value ? 'provided' : 'unknown',
      origin:revision === 1 ? 'idea' : 'brief', revision, updatedAt,
    }
  }
  return next
}

const shared: Topic[] = ['offering','location','geography','customers','needs','existing']
const internal: Topic[] = [...shared,'objective','capital','financialLimits','deadline','constraints']
export const relevant: Record<Section,Topic[]> = {
  pitch:[...internal,'identity','industry','partners','operations','revenue','planned'],
  market:[...internal,'industry','partners','pricing','validation'],
  product:[...internal,'planned','capabilities','operations','revenue','pricing','partners','resources'],
  roadmap:[...internal,'experience','capabilities','resources','partners','suppliers','planned','operations','validation','questions'],
  tech:[...internal,'experience','capabilities','resources','planned','operations','suppliers'],
  finance:[...internal,'experience','resources','partners','suppliers','operations','revenue','pricing','planned'],
  gtm:[...internal,'partners','resources','operations','pricing','revenue','validation'],
  website:[...shared,'identity','industry','planned','operations'],
}

export function selectKnowledge(section:Section, facts:Knowledge) {
  const selected: Record<string,string> = {}
  const confirmed: Topic[] = []
  for (const key of relevant[section]) {
    const fact = facts[key]
    if (!fact.value || fact.state === 'unknown') continue
    selected[key] = fact.value
    if (fact.state === 'confirmed') confirmed.push(key)
  }
  return { ...selected, ...(confirmed.length ? {confirmed} : {}) }
}
