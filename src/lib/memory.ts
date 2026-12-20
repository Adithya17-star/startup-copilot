import {money} from './context.ts'
import {keys,relevant,topics} from './knowledge.ts'
import type {Topic,Knowledge,Fact} from './knowledge.ts'
import type {Venture} from './ventures.ts'

export type Note={reason?:string,alternatives?:string,statement?:string,assumption?:string,assumptionVersion?:number,proposal?:string,action?:string,affected?:string[]}
export type Event={revision:number,at:string,changes:{key:Topic,from?:Fact,to:Fact}[],note?:Note}
export type Memory=import('./timeMachine.ts').Archive & {classification:Record<string,'research'|'hypothesis'>,verified:Record<string,string>,version:number,skips:Topic[],reviews:string[],events:Event[],superseded:Record<string,string>}
export type Edit={key:Topic,value:string}
export type BrainCommand={action:'brain',version:number,work:number} & (
  import('./timeMachine.ts').Action|{op:'classify',proposal:string,kind:'research'|'hypothesis'}|{op:'verify',source:string}|{op:'skip',key:Topic}|{op:'review',stamp:string}|{op:'supersede',proposal:string,replacement:string}|
  {op:'confirm',edits:Edit[],reason:string,alternatives:string,statement:string,source:string,assumption:string})
export function questions(v:Venture){
  const waiting=v.workspace.entries.filter(e=>e.kind==='task'&&e.data.state==='Blocked')
  const skipped=v.memory?.skips??[]
  return keys.filter(k=>!v.knowledge[k].value).map(key=>{
    const areas=Object.entries(relevant).filter(([,fields])=>fields.includes(key)).map(([area])=>area)
    const blockers=waiting.filter(e=>areas.includes(e.data.topic))
    const skip=skipped.indexOf(key)
    const score=skip<0?areas.length+blockers.length*12+(['capital','financialLimits','customers','revenue','offering'].includes(key)?10:0):-100+skip
    const why=blockers.length?'Relevant to blocked work · '+blockers.map(e=>e.data.name).join(', '):
      key==='financialLimits'?'Separate emergency reserves before planning spending.':
      areas.length?'Informs '+areas.join(', ')+'.':'Fills a gap in the venture brief.'
    return {key,why,score,skipped:skip>=0}
  }).sort((a,b)=>b.score-a.score)
}
export const rupees=(amount:number)=>'₹'+amount.toLocaleString('en-IN',{maximumFractionDigits:2})
export function allocation(facts:Knowledge,edits:Edit[]=[]){
  const value=(key:Topic)=>edits.find(e=>e.key===key)?.value??facts[key].value
  const total=money(value('capital').replace(/^(\d)/,'₹$1'))?.amount
  const reserve=value('financialLimits').match(/^Reserved capital · (₹[\d,.]+)$/)?.[1]
  const held=reserve&&money(reserve)?.amount
  if(total===undefined||typeof held!=='number')return
  return {total,held,free:(Math.round(total*100)-Math.round(held*100))/100}
}
export function extractAnswer(key:Topic,text:string):Edit[]{
  const raw=text.trim()
  if(!raw)return []
  const result:Edit[]=[]
  const reserve=raw.match(/(?:reserve|keep|set aside|retain|save)\s+(₹?\s*[\d,.]+(?:\s*(?:lakhs?|crores?|k))?)/i)
  const total=raw.match(/(?:have|budget(?: is)?|capital(?: is)?|available)\s+(₹?\s*[\d,.]+(?:\s*(?:lakhs?|crores?|k))?)/i)
  const parse=(s:string)=>money(s.trim().replace(/[.,]$/,'').replace(/^(\d)/,'₹$1'))?.amount
  const available=total&&parse(total[1]),held=reserve&&parse(reserve[1])
  if(available!=null)result.push({key:'capital',value:rupees(available)})
  if(held!=null)result.push({key:'financialLimits',value:'Reserved capital · '+rupees(held)})
  if(result.length)return result
  if(key==='financialLimits'&&/^(?:₹|inr)?\s*[\d,.]+(?:\s*(?:lakh|crore|k))?$/i.test(raw)){
    const amount=parse(raw)
    if(amount!==undefined)return [{key,value:'Reserved capital · '+rupees(amount)}]
  }
  for(const row of raw.split(/[;\n]/)){
    const [label,...rest]=row.split(':')
    const topic=keys.find(k=>[k,topics[k].toLowerCase()].includes(label.trim().toLowerCase()))
    if(topic&&rest.join(':').trim()&&!result.some(e=>e.key===topic))result.push({key:topic,value:rest.join(':').trim()})
  }
  return result.length?result:[{key,value:raw}]
}
export function compareEvents(events:Event[],before:number,after:number){
  const changes=new Map<Topic,Event['changes'][number]>()
  for(const event of events)if(event.revision>before&&event.revision<=after)
    for(const change of event.changes)changes.set(change.key,{...change,from:changes.get(change.key)?.from??change.from})
  return [...changes.values()]
}
