import { domainFor, domainNames, domains } from './domains.ts'
import type { Domain } from './domains.ts'

const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
const numeric = (s: string) => /^\d/.test(s) ? Number(s.replace(/,/g, '')) : words.indexOf(s.toLowerCase())
const amount = /(?:(₹|inr\b|rs\.?|rupees?)\s*)?(\d[\d,]*(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(lakhs?|lacs?|crores?|cr|k)?\s*(inr|rupees?)?(?!\w)/gi
export function money(value: string) {
  for (const m of value.matchAll(amount)) {
    if (!m[1] && !m[4] && (!m[3] || /^k$/i.test(m[3]))) continue
    if (m[2].includes(',') && !/^\d{1,3}(?:,\d{2})*,\d{3}(?:\.\d+)?$|^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(m[2])) continue
    const unit = m[3] ?? ''
    const scale = /^c/i.test(unit) ? 1e7 : /^l/i.test(unit) ? 1e5 : unit ? 1000 : 1
    const paise = Math.round(numeric(m[2]) * scale * 100)
    if (Number.isSafeInteger(paise) && paise >= 0) return { amount: paise / 100, currency: 'INR' as const }
  }
  return null
}

export function horizon(value: string) {
  const m = value.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -]+(day|week|month|year)s?\b/i)
  if (!m) return null
  const count = numeric(m[1])
  const unit = m[2].toLowerCase() as 'day'|'week'|'month'|'year'
  return count > 0 && count <= 3650 ? { count, unit, days: count * { day: 1, week: 7, month: 30, year: 365 }[unit] } : null
}

export const labels = {
  identity: 'Business name', offering: 'Offering', industry: 'Industry', location: 'Location',
  experience: 'Founder experience', capabilities: 'Founder capabilities', capital: 'Available capital (INR)',
  objective: 'Objective', deadline: 'Time horizon', customers: 'Potential customers', partners: 'Potential partners',
  resources: 'Available resources', constraints: 'Constraints', assumptions: 'Assumptions to test',
  validation: 'Additional validation needed',
}
export type Details = Record<keyof typeof labels, string> & { domain: Domain }
export const fieldNames = Object.keys(labels) as (keyof typeof labels)[]
const capture = (text: string, pattern: RegExp) => text.match(pattern)?.[1]?.trim().slice(0,160) ?? ''

export function extract(idea: string): Details {
  const simple = idea.length <= 65 && !/\b(i|my|we|our|want|start|budget|experience|within|capital|founder|profit|earn|cost|inr|lakh|crore)\b|[₹$@]|\d{4}/i.test(idea)
  const offering = capture(idea, /^(?:offering|product):\s*([^;.\n]+)/im) || capture(idea, /\b(?:start|launch|build|open|run|sell|offer)\s+(?:an? |my )?([^,.;:\n]+?)(?=\s+(?:business|in|with|for|within|and|using|by|called)\b|[,.;\n]|$)/i) ||
    (simple ? idea.split(/\s+(?:in|for|with)\s+/i)[0] : '')
  const budget = capture(idea.replace(/\b(?:have|with)\s+\d+\s+(?:years?|months?|weeks?|days?)\b/gi, ''), /\b(?:with|budget|capital|invest|investment|funds|have|savings)\s*(?:of |is |up to |: ?|= ?)?((?:₹|inr|rs\.?)?\s*(?:\d[\d,]*(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:lakhs?|lacs?|crores?|cr|k)?\s*(?:inr|rupees?)?)(?!\w)/i)
  const beforeLabel = capture(idea, /((?:₹|inr|rs\.?)?\s*\d[\d,.]*\s*(?:lakhs?|lacs?|crores?|cr|k)?)\s+(?:of |in )?(?:available )?(?:capital|budget|savings)\b/i)
  const funds = money(budget) ?? money(beforeLabel)
  const deadline = capture(idea, /\b(?:within|in|over|next|by|horizon:)\s+(?:the next )?((?:\d+|\w+)[ -]+(?:days?|weeks?|months?|years?))\b/i)
  return {
    domain: domainFor(offering && !/^business$/i.test(offering) ? offering : idea), offering,
    identity: capture(idea, /\b(?:named|called|business name:)\s+([^,.\n]+?)(?= in | with | for |[.,\n]|$)/i),
    industry: capture(idea, /\bindustry:\s*([^,.;\n]+)/i),
    location: capture(idea, /\b(?:in|based in|location:)\s+(?!\d|one |two |three |four |five |six |seven |eight |nine |ten |eleven |twelve |the |a )([a-z][a-z .'-]{1,55}?)(?= with | within | for | using | and |[,.;\n]|$)/i),
    experience: capture(idea, /\b(no (?:prior )?(?:business )?experience|(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) years? (?:of )?(?:[\w-]+ ){0,3}experience)\b/i),
    capabilities: capture(idea, /\b(?:skills:|i can|skilled in)\s+([^.;\n]+)/i),
    capital: funds ? '₹' + funds.amount : '',
    objective: capture(idea, /\b((?:launch|build|start|run) a profitable business|(?:goal|objective):[^.;\n]+)/i),
    deadline: horizon(deadline) ? deadline : '',
    customers: capture(idea, /\b(?:customers?:|targeting|serve|for)\s+(?!\d|a profitable|my |me\b|the next|(?:one|two|three|four|five|six) (?:months|years))([^,.;\n]+?)(?= in | with | and | within |[,.;\n]|$)/i),
    partners: capture(idea, /\b(?:partner with|partners?:|partnering with)\s+([^,.;\n]+?)(?= and | in | within |[,.;\n]|$)/i),
    resources: capture(idea, /\b(?:resources:|i own)\s+([^.;\n]+)/i),
    constraints: capture(idea, /\b(?:constraints?:|limited by)\s+([^.;\n]+)/i),
    assumptions: capture(idea, /\b(?:assume|assumptions?:)\s+([^.;\n]+)/i),
    validation: '',
  }
}

export function businessContext(original: string, value: unknown = extract(original)) {
  const f = value as Details
  if (!original.trim() || original.length > 2000 || !f || typeof f !== 'object' ||
      !domainNames.includes(f.domain) || Object.keys(f).length !== fieldNames.length + 1 ||
      fieldNames.some(k => typeof f[k] !== 'string' || f[k].length > 160))
    throw Error('Check the business brief fields.')
  const capital = money(/^\d[\d,.]*$/.test(f.capital.trim()) ? '₹' + f.capital.trim() : f.capital)
  const time = horizon(f.deadline)
  if (f.capital.trim() && (!capital || !/^(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr|k)?\s*(?:inr|rupees?)?$/i.test(f.capital.trim())))
    throw Error('Use an INR amount such as ₹2 lakh or clear the field.')
  if (f.deadline.trim() && (!time || !/^(?:\d+|[a-z]+)[ -]+(?:days?|weeks?|months?|years?)$/i.test(f.deadline.trim()))) throw Error('Use a duration such as six months or clear the field.')
  const guidance = domains[f.domain]
  const facts = Object.fromEntries(fieldNames.filter(k => f[k].trim() && k !== 'assumptions' && k !== 'validation').map(k => [k, f[k].trim()]))
  const unknowns = fieldNames.filter(k => !f[k].trim() && k !== 'assumptions' && k !== 'validation').map(k => labels[k])
  return { original, fields: f, capital, time, facts, guidance, assumptions: [f.assumptions].filter(Boolean),
    unknowns: [...unknowns, 'Verified demand', 'Price', 'Sales volume', 'Unit costs'],
    validation: [guidance.validate, guidance.constraint, f.validation].filter(Boolean) }
}
export type Context = ReturnType<typeof businessContext>

export function budgetLabel(c: Context) {
  return c.capital ? '₹' + c.capital.amount.toLocaleString('en-IN') : 'Unknown'
}
export function headline(c: Context) {
  const { offering, location, domain } = c.fields
  const safe = (v: string) => v.length <= 65 && !/[₹$@%]|\b(i|we|my|our|profit|capital|budget|experience|founder|lakh|crore|customers|rated|trusted|want|need|plan|partner|within)\b|\d{4}/i.test(v)
  const title = offering && !/^(?:business|company|startup)$/i.test(offering) && safe(offering) ? offering[0].toUpperCase() + offering.slice(1) : domains[domain].headline
  return (domain === 'food' && /^food delivery$/i.test(title) ? 'Get local meals delivered' : title) + (location && safe(location) && !title.includes(location) ? ' in ' + location : '')
}
export function schedule(c: Context, index: number, total: number) {
  if (!c.time) return 'Proposed step ' + (index + 1) + ' · deadline unknown'
  const { count, unit } = c.time
  const start = Math.floor(index * count / total) + 1
  const end = Math.max(start, Math.floor((index + 1) * count / total))
  return 'Proposed ' + unit + (start === end ? ' ' + end : 's ' + start + '–' + end)
}
