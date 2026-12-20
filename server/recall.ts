import {topics,keys} from '../src/lib/knowledge.ts'
import {latestNotes,recommendations} from '../src/lib/timeMachine.ts'
import {allocation,rupees} from '../src/lib/memory.ts'
import {overdue} from '../src/lib/work.ts'
import type {Venture} from '../src/lib/ventures.ts'
import type {Topic} from '../src/lib/knowledge.ts'

export function recall(v:Venture,question:string){
  const rows:{type:string,text:string,reference:string}[]=[]
  const add=(type:string,text:string,reference:string)=>rows.push({type,text,reference})
  const q=question.toLowerCase(),events=v.memory?.events??[],work=v.workspace.entries
  if(/reject|declin|supersed|passed over/.test(q)){
    for(const p of v.proposals.filter(p=>p.status==='rejected'))add('AI suggestion',p.value,(v.memory?.superseded[p.id]?'Superseded':'Rejected')+' · '+p.model+' · '+p.section+' · v'+p.revision)
    for(const e of events)if(e.note?.alternatives)add('Rejected alternative',e.note.alternatives,'Decision v'+e.revision)
  }else if(/changed|since|last revision|previous revision/.test(q)){
    const from=Number(q.match(/(?:revision|v)\s*(\d+)/)?.[1]??v.revision-1)
    if(from>0&&from<v.revision)for(const event of events.filter(e=>e.revision>from)){
      for(const change of event.changes)add('Recorded change',topics[change.key]+' · '+(change.from?.value||'Unknown')+' → '+(change.to.value||'Unknown'), 'Knowledge v'+event.revision+' · '+(event.note?.reason||'No reason recorded'))
      if(!event.changes.length&&event.note?.action)add('Review',event.note.action,'Knowledge v'+event.revision)
    }
  }else if(/assumption|insufficient|weak evidence/.test(q)){
    for(const a of work.filter(e=>e.kind==='assumption')){
      const support=work.find(e=>e.id===a.data.support),against=work.find(e=>e.id===a.data.against)
      if(a.data.state==='Supported'&&support&&!overdue(support)&&!against&&v.memory?.verified[support.id+'@'+support.version])continue
      add('Hypothesis',a.data.name+' · '+a.data.state,'Assumption v'+a.version)
      for(const s of [support,against])if(s)add('Observation',s.data.finding,(s===against?'Contrary':'Supporting')+' · '+s.data.name+' v'+s.version+(overdue(s)?' · review overdue':''))
    }
  }else if(/block|launch risk/.test(q)){
    for(const e of work.filter(e=>e.kind==='task'&&e.data.state==='Blocked')){
      const parent=work.find(p=>p.id===e.data.dependency)
      add('Recorded blocker',e.data.name+' · '+e.data.outcome,'Task v'+e.version+' · '+e.data.milestone+(parent?' · requires '+parent.data.name+' v'+parent.version:''))
    }
  }else if(/investigat|invest|before spending|priorit/.test(q)){
    for(const r of recommendations(v))add('Suggested investigation',r.next+' · '+r.uncertain,r.refs.join(' · '))
    const cash=allocation(v.knowledge)
    if(cash)add('Calculation',rupees(cash.free)+' potentially allocatable after reserves','Capital and financial constraints · v'+v.revision)
  }else if(/preference|lesson|learn|experiment|question|constraint/.test(q)){
    for(const n of latestNotes(v))add(n.category,n.text,'Founder memory · v'+n.revision+(n.version?' · observation v'+n.version:''))
    for(const e of work.filter(r=>r.kind==='source'&&r.data.method==='Experiment'))add('Observation',e.data.finding,e.data.name+' · v'+e.version)
  }else if(/why|chose|choose|decision|revenue|business model/.test(q)){
    const k:Topic|undefined=/revenue|business model|commission|subscription/.test(q)?'revenue':/capital|budget/.test(q)?'capital':/horizon|deadline/.test(q)?'deadline':keys.find(k=>q.includes(k.toLowerCase()))
    if(k){
      const f=v.knowledge[k],event=events.find(e=>e.revision===f.revision)
      if(f.value){
        add(f.state==='confirmed'?'Founder decision':'Reported value',topics[k]+' · '+f.value,'Knowledge v'+f.revision)
        add('Reason',event?.note?.reason||'No reason was recorded for this value.','Revision '+f.revision)
        if(f.sourceId)add('Evidence reference','Check the observation as recorded at approval.','Evidence v'+f.sourceVersion+' · decision v'+f.revision)
      }
    }
  }
  if(!rows.length)add('Unknown','No matching record was found. No conclusion can be drawn.','Venture v'+v.revision)
  return rows
}
export function historicalIntent(s:string){
  return /why did i|why (?:was|were)|what changed|since (?:my |the )?(?:previous |last )?revision|rejected|insufficient evidence|blocking my launch|investigate before investing/i.test(s)
}
