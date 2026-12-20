import { composition } from './composition.ts'
import { dishes } from './foodPilot.ts'
import { forecast, marketSize } from './finance.ts'
import { sections } from './local.ts'
import type { Venture } from './ventures.ts'

export const designLimit=4000
export type Values = Record<string,string>
type Field = {label:string, type?:'date'|'number'|'textarea'|'url', choices?:readonly string[], optional?:boolean, link?:Kind}
type Form = Record<string,Field>
const note = (label:string,optional=false):Field => ({label,type:'textarea',optional})
const number = (label:string):Field => ({label,type:'number'})
const date = (label:string,optional=false):Field => ({label,type:'date',optional})
const pick = (label:string,...choices:string[]):Field => ({label,choices})
const link = (label:string,kind:Kind):Field => ({label,link:kind,optional:true})
const topic = pick('Applies to','venture',...sections)
const source = link('Supporting source','source')
const name = {label:'Name'}
export type Kind = 'source'|'assumption'|'scenario'|'competitor'|'size'|'creation'|'task'|'actual'|'chat'|'snapshot'|'research'|'segment'|'swot'|'price'|'resolution'
export const forms:Record<Kind,Form> = {
  source:{name,topic,method:pick('Source type','Interview','Observation','Report','Experiment','Public page'),
    url:{label:'Source URL (HTTPS)',type:'url',optional:true},date:date('Observed on'),review:date('Review by',true),
    quality:pick('Evidence quality','Unassessed','Anecdotal','Direct observation','Replicated'),
    protocol:note('Interview questions or experiment design',true),finding:note('Finding or excerpt'),limits:note('Sample, bias or limitations',true)},
  assumption:{name:{label:'Claim to test'},topic,risk:pick('Impact','High','Medium','Low'),test:note('Test and success criterion'),
    review:date('Review by'),support:link('Supporting evidence','source'),against:link('Contrary evidence','source'),
    state:pick('Founder assessment','Untested','Supported','Disputed','Refuted')},
  scenario:{name,model:pick('Revenue model','Retail','Service','Commission','Subscription'),
    cash:number('Starting cash (₹)'),setup:number('One-time setup (₹)'),units:number('Month one demand / new subscribers'),
    capacity:number('Capacity per month'),rate:number('Commission rate (%)'),churn:number('Monthly churn (%)'),
    growth:number('Monthly volume growth (%)'),price:number('Revenue per unit (₹)'),variable:number('Variable cost per unit (₹)'),
    fee:number('Processing fee (%)'),fixed:number('Monthly fixed costs (₹)'),months:number('Months (1–60)'),source},
  competitor:{name,segment:{label:'Buyer segment'},offer:note('Offer and pricing'),strength:note('Observed strength'),
    gap:note('Gap to investigate'),source},
  size:{name:{label:'Market segment'},buyers:number('Potential buyers'),spend:number('Annual spend per buyer (₹)'),
    reachable:number('Serviceable share (%)'),capture:number('Attainable share of serviceable market (%)'),source},
  segment:{name,need:note('Problem to validate'),channel:note('How to reach buyers'),source},
  swot:{name:{label:'Observation'},category:pick('Quadrant','Strength','Weakness','Opportunity','Threat'),response:note('Strategic response'),source},
  price:{name:{label:'Offer or competitor'},unit:{label:'Comparable unit'},price:number('Observed price (₹)'),source},
  resolution:{name:{label:'Finding'},topic,reason:note('Review notes and rationale'),source},
  creation:{components:note('Page components',true),name:{label:'Project name'},layout:pick('Experience','Website','Catalog','Booking','Task board'),
    order:pick('Section order','Intro first','Offerings first'),accent:{label:'Accent color (#RRGGBB)'},
    theme:pick('Art direction','Midnight','Paper','Forest'),headline:{label:'Headline'},description:note('Introduction'),
    items:note('Offerings or steps · one per line'),cta:{label:'Action label'},about:note('About page'),contact:{label:'Public contact or instructions',optional:true}},
  task:{proposal:{label:'Research proposal',optional:true},name:{label:'Action'},topic,owner:{label:'Owner'},milestone:{label:'Milestone'},due:date('Due date'),
    priority:pick('Priority','High','Medium','Low'),state:pick('Status','Planned','In progress','Blocked','Done'),
    dependency:link('Depends on','task'),assumption:link('Test assumption','assumption'),outcome:note('Outcome or blocker',true),source},
  actual:{name:{label:'Reporting period (YYYY-MM)'},sales:number('Actual revenue (₹)'),expenses:number('Actual expenses (₹)'),
    units:number('Units delivered'),cash:number('Closing cash (₹)'),source},
  chat:{name:{label:'Question'},answer:note('Response'),next:note('Next step'),references:note('Source references',true)},
  research:{name:{label:'Research question'},answer:note('Synthesis'),next:note('Research gap'),references:note('Source references')},
  snapshot:{name,summary:note('Snapshot')},
}
export type Entry = {id:string,kind:Kind,data:Values,version:number,revision:number,at:string,model?:string}
export type Workspace = {version:number,entries:Entry[]}
export const kinds = Object.keys(forms) as Kind[]
export const aiKinds = ['chat','research','creation'] as const
export type Tool = typeof aiKinds[number]
export function scenario(d:Values) {
  return {name:d.name,model:d.model,rate:+d.rate,churn:+d.churn,capacity:+d.capacity,cash:+d.cash,setup:+d.setup,units:+d.units,growth:+d.growth,price:+d.price,
    variable:+d.variable,fee:+d.fee,fixed:+d.fixed,months:+d.months}
}
export const sizing = (d:Values) => marketSize({buyers:+d.buyers,spend:+d.spend,reachable:+d.reachable,capture:+d.capture})
export const today = () => {
  const d = new Date()
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function overdue(entry:Entry) {
  const d = entry.data
  return entry.kind==='task' ? d.state!=='Done' && d.due<today() : !!d.review && d.review<today()
}
export function validateEntry(kind:Kind,input:unknown,entries:Entry[],id:string): Values {
  if (!kinds.includes(kind) || !input || typeof input!=='object' || Array.isArray(input) ||
      Object.keys(input).some(key => !Object.prototype.hasOwnProperty.call(forms[kind],key))) throw Error('Invalid record.')
  const d:Values = {}
  for (const [key,f] of Object.entries(forms[kind])) {
    const raw = (input as Values)[key] ?? ''
    if (typeof raw!=='string') throw Error('Use text for '+f.label)
    const v = raw.trim()
    d[key] = v
    if (!v && f.optional) continue
    if (kind==='creation' && key==='components') {
      if(composition(v).blocks.some(b=>b.kind==='Food pilot' && !dishes(b.body).length))
        throw Error('Check food pilot rows. Use 1 to 12 dishes with kitchen, cuisine, dish, diet and positive rupee price.')
      continue
    }
    if (!v || v.length > (f.type==='textarea' ? 2500 : f.type==='url' ? 1000 : key==='name' ? 500 : 180) ||
      v.includes('\0') || (f.choices && !f.choices.includes(v))) throw Error('Check '+f.label)
    if (f.type==='date' && (!/^\d{4}-\d\d-\d\d$/.test(v) || !Number.isFinite(Date.parse(v)) ||
        new Date(v).toISOString().slice(0,10)!==v)) throw Error('Invalid date.')
    if (f.type==='url') {
      const u = new URL(v)
      if (u.protocol!=='https:' || u.username || u.password) throw Error('Use a public HTTPS link without credentials.')
    }
    if (f.type==='number' && (!/^-?\d{1,11}(\.\d{1,2})?$/.test(v) || (+v<0 && key!=='growth'))) throw Error('Check '+f.label)
    if (f.link && !entries.some(e => e.id===v && e.kind===f.link && e.id!==id)) throw Error('Invalid link.')
  }
  if (kind==='scenario') forecast(scenario(d))
  if (kind==='size') sizing(d)
  if (kind==='source' && (d.date>today() || (d.review && d.review<d.date) || (d.method==='Public page' && !d.url)))
    throw Error('Check observation date, review date and source URL.')
  if (kind==='assumption' && ((d.support && d.support===d.against) || (d.state==='Supported' && (!d.support || d.against)) ||
    (d.state==='Refuted' && !d.against) || (d.state==='Disputed' && !(d.support && d.against))))
    throw Error('Supply distinct evidence consistent with the assessment.')
  if (kind==='actual' && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.name) || d.name>today().slice(0,7) ||
    !Number.isInteger(+d.units) || entries.some(e=>e.kind===kind && e.id!==id && e.data.name===d.name))) throw Error('Use a unique current or past month.')
  if (kind==='task') {
    if(d.proposal && entries.some(e=>e.kind==='task' && e.id!==id && e.data.proposal===d.proposal)) throw Error('Proposal already scheduled.')
    const visited = new Set([id])
    let parent = d.dependency
    while (parent) {
      if (visited.has(parent)) throw Error('Circular task dependency.')
      visited.add(parent)
      const task = entries.find(e=>e.id===parent)
      if (task?.data.state!=='Done' && ['In progress','Done'].includes(d.state)) throw Error('Complete the prerequisite first.')
      parent = task?.data.dependency ?? ''
    }
    if (id && d.state!=='Done' && entries.some(e=>e.data.dependency===id && ['In progress','Done'].includes(e.data.state)))
      throw Error('Reopen downstream tasks first.')
    if (['Done','Blocked'].includes(d.state) && !d.outcome) throw Error('Record the outcome or blocker.')
  }
  if (kind==='creation' && !/^#[\da-f]{6}$/i.test(d.accent)) throw Error('Choose a valid accent color.')
  if (kind==='creation' && (!d.items.split('\n').some(s=>s.trim()) || d.items.split('\n').length>20)) throw Error('Use one to twenty items.')
  if (kind==='price' && !d.source) throw Error('Link the observed price to its source.')
  return d
}

export function twin(v:Venture,entries:Entry[]) {
  const group = (kind:Kind) => entries.filter(e=>e.kind===kind)
  const tasks = group('task'), assumptions = group('assumption')
  const actual = group('actual').sort((a,b)=>b.data.name.localeCompare(a.data.name))[0]?.data
  return {revision:v.revision,offering:v.knowledge.offering.value || null,customers:v.knowledge.customers.value || null,
    planned:v.knowledge.planned.value || null,existing:v.knowledge.existing.value || null,capital:v.context.capital?.amount ?? null,
    objective:v.knowledge.objective.value || null,deadline:v.knowledge.deadline.value || null,
    drafts:Object.keys(v.sources).length, sources:group('source').length, dueReviews:entries.filter(e=>e.kind!=='task' && overdue(e)).length,
    unresolved:assumptions.filter(a=>a.data.state!=='Supported').length, tasks:tasks.length,
    completed:tasks.filter(t=>t.data.state==='Done').length,overdue:tasks.filter(overdue).length,
    lastPeriod:actual?.name ?? null, revenue:actual ? +actual.sales : null, expenses:actual ? +actual.expenses : null,
    cash:actual ? +actual.cash : null}
}
