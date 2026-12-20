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
  origin: 'idea'|'brief'|'founder'|'suggestion', revision: number, updatedAt: string, proposalId?: string,
  sourceId?:string, sourceVersion?:number
}
export type Knowledge = Record<Topic, Fact>
export type Proposal = {
  id: string, key: Topic, value: string, section: Section, model: string, revision: number,
  status: 'pending'|'confirmed'|'rejected', createdAt: string, reviewedAt: string|null
}
export type Decision = import('./memory.ts').BrainCommand | { action:'set'|'confirm', key:Topic, value:string, sourceId?:string, sourceVersion?:number } |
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
  market:[...internal,'revenue','industry','partners','pricing','validation'],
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

// Suggestions are not evidence. Only explicit plan decisions may be promoted.
export function proposalReview(key: Topic, value: string, facts: Knowledge): {kind: 'decision'|'hypothesis'|'research'|'invalid', reason: string} {
  const text = value.normalize('NFKC').trim().replace(/^hypothesis\s*:\s*/i,'')
  const limitation=/^(?:no existing\b|(?:we|i|the founder|our team|the business)\s+(?:lack|lacks|have no|has no|do not have|don't have|cannot)\b)/i
  if (!text || (key==='needs' && (limitation.test(text) || [facts.existing,facts.constraints].some(f=>f?.value && equivalentProposal(f.value,text)))))
    return {kind:'invalid',reason:'Founder limitations belong under constraints. Review the original statement there.'}
  if (/^\s*hypothesis\s*:/i.test(value)) return {kind:'hypothesis',reason:'Collect evidence before treating this as a fact.'}
  if (key === 'needs') return {kind:'hypothesis',reason:'Customer needs require evidence; confirmation alone cannot establish demand.'}
  if (key === 'pricing' || /^(test|validate|investigate|interview|measure|evaluate|hypothesis)\b/i.test(text)) return {kind:'research',reason:'Record as a research task, not an established decision.'}
  return {kind:'decision',reason:'Confirm only if this is your intended business plan.'}
}

export function knowledgeQuestion(key: Topic, facts: Knowledge): string {
  const offering = facts.offering.value || 'your offering'
  const questions: Partial<Record<Topic,string>> = {
    identity: `Have you chosen a name for ${offering}?`,
    geography: `Which areas${facts.location.value ? ' of '+facts.location.value : ''} will the initial pilot cover?`,
    needs: 'What problems have prospective customers actually reported, and how did you learn about them?',
    pricing: 'What price or commission arrangement will you test with paying customers or partners?',
    financialLimits: 'How much capital must remain available for contingency and working capital?',
    resources: 'Which equipment, tools and people are available for the pilot?',
    capabilities: 'Which tasks can you perform yourself, and where do you need help?',
    suppliers: 'Which suppliers can support the pilot, and what terms need verification?',
    validation: 'What evidence would justify proceeding to the next stage?',
    assumptions: 'Which untested assumption could prevent the business from working?',
  }
  return questions[key] || 'What should the studio know about ' + topics[key].toLowerCase() + '?'
}

// Conservative near-duplicate detection: retain numbers, negation and segment names.
export function equivalentProposal(a: string, b: string): boolean {
  const normalize = (v:string) => v.normalize('NFKC').toLowerCase().trim()
    .replace(/^hypothesis\s*:\s*/,'').replace(/[.!?]+$/,'').replace(/\s+/g,' ')
    .replace(/₹ (?=\d)/g,'₹').replace(/(\d) %/g,'$1%').trim()
  return normalize(a) === normalize(b)
}

// Hints only. Never merge different values, quantities or negations by similarity.
export function relatedProposals(a:string,b:string) {
  const words=(s:string)=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>w.length>2))
  const left=words(a),right=words(b)
  const common=[...left].filter(w=>right.has(w)).length
  return common>=2 && common>=Math.max(left.size,right.size)*0.6
}
