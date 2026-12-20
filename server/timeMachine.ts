import type {Connection} from './schema.ts'
import type {Action,Moment} from '../src/lib/timeMachine.ts'
import {latestNotes,problem,recommendations} from '../src/lib/timeMachine.ts'
import {keys,proposalReview} from '../src/lib/knowledge.ts'
import {overdue,validateEntry} from '../src/lib/work.ts'
import type {Entry} from '../src/lib/work.ts'
import type {Venture} from '../src/lib/ventures.ts'
import type {Edit,Note} from '../src/lib/memory.ts'
import {projectGraph} from '../src/lib/brain.ts'
import {impact} from '../src/lib/impact.ts'

export function atRevision(db:Connection,id:string,revision:number):Moment|undefined{
  const saved=db.prepare('SELECT createdAt,snapshot FROM knowledge WHERE venture=? AND revision=?').get(id,revision)
  if(!saved)return
  // A work row carrying revision N was written AFTER the knowledge snapshot N.
  const records=db.prepare(`SELECT id,kind,version,revision,at,model,data FROM work WHERE venture=? AND version IN
    (SELECT max(version) FROM work WHERE venture=? AND revision<? GROUP BY id)
    AND kind IN ('source','assumption','task','actual','scenario','resolution','competitor','segment','price','size','swot') ORDER BY version DESC`)
    .all(id,id,revision).map(row=>({...row,data:JSON.parse(String(row.data))}) as Entry)
  const sections=db.prepare(`SELECT section,resultRevision,model FROM runs WHERE seq IN
    (SELECT max(seq) FROM runs WHERE venture=? AND status='completed' AND contextRevision<? AND finishedAt<=? GROUP BY section) ORDER BY section`)
    .all(id,revision,saved.createdAt) as Moment['sections']
  return {owner:id,revision,at:String(saved.createdAt),facts:JSON.parse(String(saved.snapshot)),records,sections}
}
const text=(s:unknown,max:number)=>typeof s==='string'&&!!s.trim()&&s.length<=max&&!/\p{Cc}/u.test(s)
type Outcome={edits?:Edit[],note?:Note}
export function prepareAction(db:Connection,v:Venture,c:Action,at:string,fail:(code:string)=>never):Outcome{
  const m=v.memory!
  const shape=(...fields:string[])=>Object.keys(c).every(k=>['op','revision','version','work','action',...fields].includes(k))
  const bad=()=>fail('invalid_decision')
  if(c.op==='remember'&&shape('id','category','text','source')){
    const prior=latestNotes(v).find(n=>n.id===c.id)
    if((c.id!==''&&!prior)||(typeof c.text!=='string'||!text(c.text.replace(/[\n\r\t]/g,' '),500))||!['Lesson','Preference','Constraint','Question'].includes(c.category)||prior&&prior.category!==c.category)return bad()
    const source=v.workspace.entries.find(e=>e.id===c.source&&e.kind==='source')
    if(c.category==='Lesson'?(!source||overdue(source)||!m.verified[source.id+'@'+source.version]):c.source!=='')return bad()
    m.journal.push({id:prior?.id??crypto.randomUUID(),at,revision:v.revision,category:c.category,text:c.text.trim(),source:c.source,version:source?.version,archived:false})
  }else if(c.op==='archive'&&shape('id')){
    const old=latestNotes(v).find(n=>n.id===c.id)
    if(!old)return bad()
    m.journal.push({...old,revision:v.revision,at,archived:true})
  }else if(c.op==='alternate'&&shape('title','edits')){
    if(!text(c.title,90)||problem(v,c.edits)||!c.edits.some(e=>e.value.trim()!==v.knowledge[e.key].value)||m.alternatives.length>=40)return bad()
    m.alternatives.push({id:crypto.randomUUID(),at,title:c.title.trim(),edits:c.edits.map(e=>({...e,value:e.value.trim()})),base:v.revision})
  }else if(c.op==='discard'&&shape('id')){
    const i=m.alternatives.findIndex(a=>a.id===c.id)
    if(i<0)return bad()
    m.alternatives.splice(i,1)
  }else if((c.op==='restore'||c.op==='promote')&&shape('selected','approved','reason',c.op==='restore'?'revisionFrom':'id')){
    if(c.approved!==true||!text(c.reason,500)||!Array.isArray(c.selected)||!c.selected.length||c.selected.length>keys.length||
      c.selected.some(k=>!keys.includes(k))||new Set(c.selected).size!==c.selected.length)return bad()
    let edits:Edit[],action:string
    if(c.op==='restore'){
      if(!Number.isInteger(c.revisionFrom)||c.revisionFrom>=v.revision||c.revisionFrom<1)return bad()
      const state=atRevision(db,v.id,c.revisionFrom)
      if(!state)return bad()
      edits=c.selected.map(key=>({key,value:state.facts[key].value}))
      action='Restored from revision '+state.revision
    }else{
      const alt=m.alternatives.find(a=>a.id===c.id)
      if(!alt)return bad()
      edits=alt.edits.filter(e=>c.selected.includes(e.key))
      if(edits.length!==c.selected.length||problem(v,edits))return bad()
      action='Promoted from '+alt.title+' · based on revision '+alt.base
    }
    if(edits.some(e=>e.value===v.knowledge[e.key].value||e.value&&e.key==='needs'&&proposalReview(e.key,e.value,v.knowledge).kind==='invalid'))return bad()
    const graph=projectGraph(v)
    const affected=[...new Set(edits.flatMap(e=>impact(graph,e.key).map(r=>r.node.id)))]
    return {edits,note:{action,reason:c.reason.trim(),affected}}
  }else if(c.op==='schedule'&&shape('id','mode','due','owner','approved')){
    const s=recommendations(v).find(r=>r.id===c.id)
    if(c.approved!==true||!s||!['Research','Execution'].includes(c.mode)||!text(c.owner,160))return bad()
    let data
    try{
      data=validateEntry('task',{name:s.next.slice(0,500),owner:c.owner,due:c.due,priority:'Medium',state:'Planned',topic:s.topic,
        milestone:c.mode+' · '+s.id,assumption:s.assumption??'',source:s.source??'',outcome:('Approved from '+s.title+' · '+s.refs.join(' · ')).slice(0,2400)},v.workspace.entries,'')
    }catch{return bad()}
    db.prepare('INSERT INTO work(venture,version,id,kind,revision,at,model,data) VALUES (?,?,?,?,?,?,?,?)')
      .run(v.id,v.workspace.version+1,crypto.randomUUID(),'task',v.revision,at,null,JSON.stringify(data))
  }else return bad()
  return {}
}
