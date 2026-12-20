import type {Connection} from './schema.ts'
import type {Memory,Note,BrainCommand} from '../src/lib/memory.ts'
import type {Knowledge,Topic} from '../src/lib/knowledge.ts'
import {keys,proposalReview} from '../src/lib/knowledge.ts'
import type {Venture} from '../src/lib/ventures.ts'
import {projectGraph} from '../src/lib/brain.ts'
import {impact,reviewQueue} from '../src/lib/impact.ts'
import {overdue} from '../src/lib/work.ts'

export function memory(db:Connection,id:string):Memory{
  const row=db.prepare('SELECT * FROM brain_state WHERE venture=?').get(id)
  const state=row?JSON.parse(String(row.state)):{skips:[],reviews:[],superseded:{}}
  const events:Memory['events']=[]
  let prior:Knowledge|undefined
  for(const record of db.prepare('SELECT k.revision,k.createdAt,k.snapshot,n.note FROM knowledge k LEFT JOIN decision_notes n USING(venture,revision) WHERE k.venture=? ORDER BY k.revision').iterate(id)){
    const facts:Knowledge=JSON.parse(String(record.snapshot))
    const revision=Number(record.revision)
    const changes=keys.filter(key=>facts[key].revision===revision&&!!(prior||facts[key].value))
      .map(key=>({key,from:prior?.[key],to:facts[key]}))
    events.push({revision,at:String(record.createdAt),changes,note:record.note?JSON.parse(String(record.note)):undefined})
    prior=facts
  }
  // Keep subsequent verdicts separate from immutable knowledge snapshots, even if later reopened.
  const refutations:Record<string,number>={}
  for(const r of db.prepare(`SELECT id,max(version) AS version FROM work WHERE venture=? AND kind='assumption'
    AND json_extract(data,'$.state')='Refuted' GROUP BY id`).iterate(id))refutations[String(r.id)]=Number(r.version)
  return {alternatives:[],journal:[],classification:{},verified:{},...state,refutations,version:Number(row?.version??0),events}
}
const clean=(s:unknown,max=500)=>typeof s==='string'&&s.length<=max&&!/\p{Cc}/u.test(s.replace(/[\n\r\t]/g,''))
export function prepare(db:Connection,v:Venture,c:BrainCommand,fail:(code:string)=>never):Note|undefined{
  const m=v.memory!
  if(c.version!==m.version||c.work!==v.workspace.version)return fail('stale_context')
  const shape=(fields:string[])=>Object.keys(c).every(k=>['revision','action','version','work','op',...fields].includes(k))
  let note:Note|undefined
  if(c.op==='classify'&&shape(['proposal','kind'])&&['research','hypothesis'].includes(c.kind)){
    const p=v.proposals.find(x=>x.id===c.proposal)
    if(!p||p.status!=='pending'||proposalReview(p.key,p.value,v.knowledge).kind==='invalid')return fail('invalid_decision')
    m.classification[c.proposal]=c.kind
    note={proposal:p.id,action:'reclassified as '+c.kind}
  }else if(c.op==='verify'&&shape(['source'])){
    const source=v.workspace.entries.find(e=>e.id===c.source&&e.kind==='source')
    if(!source||overdue(source)||!['Direct observation','Replicated'].includes(source.data.quality)||!source.data.limits) return fail('invalid_decision')
    const key=source.id+'@'+source.version
    if(m.verified[key])return fail('invalid_decision')
    m.verified[key]=new Date().toISOString()
  }else if(c.op==='skip'&&shape(['key'])&&keys.includes(c.key)&&!v.knowledge[c.key].value){
    m.skips=[...m.skips.filter(k=>k!==c.key),c.key]
  }else if(c.op==='review'&&shape(['stamp'])&&reviewQueue(v,projectGraph(v)).some(r=>r.stamp===c.stamp)){
    m.reviews.push(c.stamp)
  }else if(c.op==='supersede'&&shape(['proposal','replacement'])){
    const a=v.proposals.find(p=>p.id===c.proposal),b=v.proposals.find(p=>p.id===c.replacement)
    if(!a||!b||a.status!=='pending'||b.status==='rejected'||a.id===b.id||a.key!==b.key)return fail('invalid_decision')
    m.superseded[a.id]=b.id
    note={proposal:a.id,action:'superseded'}
  }else if(c.op==='confirm'&&shape(['edits','statement','reason','alternatives','source','assumption'])){
    if(!Array.isArray(c.edits)||!c.edits.length||c.edits.length>8||c.edits.some(e=>!e||Object.keys(e).length!==2||!keys.includes(e.key)||!clean(e.value,160)||!e.value.trim()||/[\t\n]/.test(e.value))||
      new Set(c.edits.map(e=>e.key)).size!==c.edits.length||!clean(c.statement,1200)||!clean(c.alternatives)||!clean(c.reason)||
      !clean(c.source,64)||!clean(c.assumption,64))return fail('invalid_knowledge')
    const source=v.workspace.entries.find(e=>e.id===c.source&&e.kind==='source')
    const assumption=v.workspace.entries.find(e=>e.id===c.assumption&&e.kind==='assumption')
    if((c.source&&(!source||overdue(source)))||(c.assumption&&!assumption))return fail('invalid_decision')
    const graph=projectGraph(v)
    note={reason:c.reason,statement:c.statement,alternatives:c.alternatives,assumption:assumption?.id,assumptionVersion:assumption?.version,
      affected:[...new Set(c.edits.flatMap(e=>impact(graph,e.key as Topic).map(item=>item.node.id)))]}
    m.skips=m.skips.filter(k=>!c.edits.some(e=>e.key===k))
  }else return fail('invalid_decision')
  persist(db,v)
  return note
}
export function persist(db:Connection,v:Venture){
  const m=v.memory!
  const {skips,reviews,superseded,verified,classification,alternatives,journal}=m
  db.prepare('INSERT OR REPLACE INTO brain_state VALUES(?,?,?)').run(v.id,m.version+1,JSON.stringify({skips,reviews,superseded,verified,classification,alternatives,journal}))
}
