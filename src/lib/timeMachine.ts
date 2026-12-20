import type {Knowledge,Topic} from './knowledge.ts'
import {keys,topics,proposalReview} from './knowledge.ts'
import {businessContext,labels} from './context.ts'
import type {Edit} from './memory.ts'
import {allocation,questions} from './memory.ts'
import type {Venture} from './ventures.ts'
import type {Entry} from './work.ts'
import {overdue} from './work.ts'
import {impact} from './impact.ts'
import type {Graph} from './brain.ts'

export type Moment={owner:string,revision:number,at:string,facts:Knowledge,records:Entry[],sections:{section:string,resultRevision:number,model:string}[]}
export type Alternative={id:string,title:string,base:number,at:string,edits:Edit[]}
export type Memo={id:string,category:'Preference'|'Lesson'|'Question'|'Constraint',text:string,source:string,version?:number,at:string,revision:number,archived:boolean}
export type Archive={refutations?:Record<string,number>,alternatives:Alternative[],journal:Memo[]}
export type Action={op:'remember',id:string,category:Memo['category'],text:string,source:string}|{op:'archive',id:string}|
  {op:'alternate',title:string,edits:Edit[]}|{op:'discard',id:string}|
  {op:'restore',revisionFrom:number,selected:Topic[],reason:string,approved:true}|
  {op:'promote',id:string,selected:Topic[],reason:string,approved:true}|
  {op:'schedule',id:string,mode:'Research'|'Execution',due:string,owner:string,approved:true}
export function latestNotes(v:Venture){
  const map=new Map<string,Memo>()
  for(const n of v.memory?.journal??[])map.set(n.id,n)
  return [...map.values()].filter(n=>!n.archived).reverse()
}
export function diff(a:Moment,b:Moment){
  if(a.owner!==b.owner)throw Error('Unrelated ventures')
  return keys.flatMap(key=>{
    const from=a.facts[key],to=b.facts[key]
    if(from.value===to.value&&from.state===to.state&&from.sourceId===to.sourceId&&from.sourceVersion===to.sourceVersion&&from.origin===to.origin)return []
    return [{key,from,to,type:!from.value?'Added':!to.value?'Removed':'Modified'}]
  })
}
export function problem(v:Venture,edits:Edit[]){
  if(!Array.isArray(edits)||!edits.length||edits.length>8||edits.some(e=>!e||!keys.includes(e.key)||Object.keys(e).length!==2||
    typeof e.value!=='string'||!e.value.trim()||e.value.length>160||/\p{Cc}/u.test(e.value))||new Set(edits.map(e=>e.key)).size!==edits.length)return 'Use one to eight distinct topics with valid values.'
  const fields={...v.context.fields}
  for(const e of edits){
    if(e.key==='needs'&&proposalReview(e.key,e.value,v.knowledge).kind==='invalid')return 'Check the proposed customer problem.'
    if(Object.hasOwnProperty.call(labels,e.key))Object.assign(fields,{[e.key]:e.value})
  }
  try{businessContext(v.context.original,fields)}catch{return 'Check the capital amount and launch horizon.'}
  if((allocation(v.knowledge,edits)?.free??0)<0)return 'The reserve exceeds alternative capital.'
  return ''
}
export function explore(v:Venture,g:Graph,edits:Edit[]){
  if(v.id!==g.owner)throw Error('Unrelated venture')
  const changed=edits.filter(e=>e.value.trim()&&v.knowledge[e.key].value!==e.value)
  const effects=new Map<string,ReturnType<typeof impact>[number]>()
  for(const e of changed)for(const row of impact(g,e.key)){
    const prior=effects.get(row.node.id)
    if(!prior||prior.depth>row.depth)effects.set(row.node.id,row)
  }
  const fields={...v.context.fields}
  for(const e of changed)if(Object.hasOwnProperty.call(labels,e.key))Object.assign(fields,{[e.key]:e.value})
  const conflicts:string[]=[],checks=new Set<string>(),missing=new Set<string>()
  let context
  try{context=businessContext(v.context.original,fields)}catch{conflicts.push('Capital or time format needs review.')}
  const available=allocation(v.knowledge,changed)?.free??context?.capital?.amount
  const has=(key:Topic)=>changed.some(e=>e.key===key)
  const need=(key:Topic)=>{if(!has(key)&&!v.knowledge[key].value)missing.add(topics[key])}
  if(has('capital')||has('financialLimits')){
    need('financialLimits');need('resources');checks.add('Recheck setup costs and reserve commitments against the funding limit.')
  }
  if(has('deadline')){
    need('capabilities');checks.add('Check milestones and prerequisite dates against the proposed horizon.')
    if(context?.time&&v.context.time&&context.time.days<v.context.time.days)conflicts.push('The shorter horizon may compress the launch plan.')
  }
  if(has('revenue')){
    need('pricing');need('validation');checks.add('Test willingness to pay and review partner terms before changing the revenue model.')
  }
  for(const entry of v.workspace.entries){
    const d=entry.data
    if(entry.kind==='scenario'){
      if((has('capital')||has('financialLimits'))&&available!==undefined&&Number(d.cash)>available)conflicts.push(d.name+' assumes more cash than the alternative allows.')
      if(has('revenue')&&!changed.find(e=>e.key==='revenue')!.value.toLowerCase().includes(d.model.toLowerCase()))conflicts.push(d.name+' uses '+d.model+' terms. Review the model.')
    }
    if(entry.kind==='task'&&entry.data.state==='Blocked'&&effects.has(g.id('work:'+entry.id)))conflicts.push(d.name+' is blocked · '+d.outcome)
  }
  if(!checks.size&&changed.length)checks.add('Validate '+changed.map(e=>topics[e.key]).join(', ')+' with the owners of affected work.')
  return {effects:[...effects.values()],conflicts,checks:[...checks],missing:[...missing],error:problem(v,edits)}
}

export type Suggestion={id:string,title:string,why:string,refs:string[],impact:string,requires:string,uncertain:string,next:string,topic:string,assumption?:string,source?:string}
export function recommendations(v:Venture){
  const list:Suggestion[]=[],rows=v.workspace.entries,k=v.knowledge
  const add=(s:Suggestion)=>{
    if(!rows.some(e=>e.kind==='task'&&e.data.milestone.endsWith(' · '+s.id)))list.push(s)
  }
  const objective=k.objective.value||k.offering.value||v.name
  for(const e of rows){
    const d=e.data
    if(e.kind==='assumption'&&(d.state!=='Supported'||!d.support||d.against||!rows.some(s=>s.id===d.support&&!overdue(s)))){
      const evidence=rows.filter(s=>s.kind==='source'&&[d.support,d.against].includes(s.id))
      add({id:'claim-'+e.id,title:'Test '+d.name,why:d.state+' claim · '+d.risk+' impact on '+objective,
        refs:['Assumption v'+e.version,...evidence.map(s=>(s.id===d.against?'Contrary':'Supporting')+' · '+s.data.name+' v'+s.version)],
        impact:'May change '+d.topic+' planning and '+rows.filter(t=>t.data.assumption===e.id).length+' linked tasks.',
        requires:'Agree on a sample and success criterion.',uncertain:d.against?'Contrary evidence remains unresolved.':'Evidence is incomplete or due for review.',
        next:d.test,topic:d.topic,assumption:e.id,source:d.support||undefined})
    }
    if(e.kind==='task'&&d.state==='Blocked'){
      const parent=rows.find(r=>r.id===d.dependency)
      add({id:'block-'+e.id,title:'Resolve '+d.name,why:d.outcome,refs:['Task v'+e.version,d.milestone],
        impact:'May delay '+d.milestone+' for '+objective,requires:parent?.data.name||'Confirm the blocker with '+d.owner,
        uncertain:'The completion date is unconfirmed.',next:'Ask '+d.owner+' for a resolution plan for '+d.name,topic:d.topic})
    }
  }
  for(const note of latestNotes(v).filter(n=>n.category==='Question')){
    add({id:'question-'+note.id,title:'Investigate an open question',why:note.text,
      refs:['Founder question · v'+note.revision,note.at],impact:'Clarify a founder concern before committing to '+objective,
      requires:'Choose an observation that could answer the question.',uncertain:'No resolution recorded in active memory.',
      next:'Gather evidence for '+note.text,topic:'venture'})
  }
  const q=questions(v).find(q=>!q.skipped&&!rows.some(e=>e.kind==='task'&&e.data.milestone.endsWith(' · gap-'+q.key)))
  if(q)add({id:'gap-'+q.key,title:'Clarify '+topics[q.key],why:q.why,refs:['Knowledge v'+v.revision,topics[q.key]+' · unknown'],
    impact:'Reduce uncertainty before committing to '+objective,requires:'Identify a source for this answer.',uncertain:'There is no saved answer.',
    next:'Collect a documented answer about '+topics[q.key].toLowerCase()+' for '+objective,topic:'venture'})
  return list
}
