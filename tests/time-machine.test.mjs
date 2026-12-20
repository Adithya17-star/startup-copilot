import test from 'node:test'
import assert from 'node:assert/strict'
import {repository} from '../server/ventures.ts'
import {createApp} from '../server/app.ts'
import {fixture,approve,command} from './brain.fixture.mjs'
import {diff,explore,latestNotes,recommendations} from '../src/lib/timeMachine.ts'
import {projectGraph} from '../src/lib/brain.ts'
import {recall} from '../server/recall.ts'
import {extractModel} from '../server/interview.ts'
import {assist} from '../server/assistant.ts'
import {selectContext} from '../server/contextSelection.ts'

function setup(t){
  const db=repository(':memory:')
  t.after(()=>db.close())
  return {db,v:fixture(db),act:(v,op,fields)=>db.decide(v,command(v,op,fields))}
}
const edits=[{key:'capital',value:'₹1 lakh'},{key:'deadline',value:'Three months'},{key:'revenue',value:'Monthly subscription'}]
test('snapshots use the exact knowledge save boundary and never leak a later observation, correction or assumption verdict',t=>{
  const {db,v}=setup(t)
  const initial=db.moment(v.id,1),old=db.moment(v.id,2)
  assert.equal(initial.records.length,0)
  assert.equal(old.records.filter(e=>e.kind==='source').length,2)
  const source=v.workspace.entries.find(e=>e.kind==='source'),claim=v.workspace.entries.find(e=>e.kind==='assumption')
  let next=db.save(v,v.workspace.version,'source',{...source.data,finding:'Corrected after approval'},source.id)
  next=db.save(next,next.workspace.version,'assumption',{...claim.data,state:'Refuted'},claim.id)
  assert.deepEqual(db.moment(v.id,2),old)
  assert.equal(db.moment(v.id,3).records.find(e=>e.id===claim.id).data.state,'Disputed')
  next=db.decide(next,{action:'set',key:'operations',value:''})
  const later=db.moment(v.id,next.revision)
  assert.equal(later.records.find(e=>e.id===claim.id).data.state,'Refuted')
  assert.equal(later.records.find(e=>e.id===source.id).data.finding,'Corrected after approval')
  const reopened=db.save(next,next.workspace.version,'assumption',claim.data,claim.id)
  assert.equal(reopened.memory.refutations[claim.id],next.workspace.version)
  assert.deepEqual(db.moment(v.id,2),old)
  assert.ok(diff(old,later).some(r=>r.key==='operations'&&r.type==='Removed'))
  assert.ok(diff(old,later).some(r=>r.key==='revenue'&&r.type==='Added'))
  assert.throws(()=>db.moment(v.id,500))
  assert.throws(()=>diff(old,db.moment(fixture(db).id,1)))
})
test('restore resolves only selected values server side, requires approval and appends history',t=>{
  const {db,v,act}=setup(t)
  const newer=db.decide(v,approve(v,edits))
  const old=db.moment(v.id,newer.revision)
  assert.equal(diff(db.moment(v.id,3),old).filter(r=>r.type==='Modified').length,3)
  const spec={revisionFrom:3,selected:['capital'],reason:'Restore original limit',approved:true}
  assert.throws(()=>act(newer,'restore',{...spec,approved:false}))
  assert.throws(()=>act(newer,'restore',{...spec,value:'₹900000'}))
  assert.throws(()=>act(newer,'restore',{...spec,revisionFrom:5}))
  assert.deepEqual(db.get(v.id),newer)
  const restored=act(newer,'restore',spec)
  assert.equal(restored.revision,newer.revision+1)
  assert.equal(restored.knowledge.capital.value,v.knowledge.capital.value)
  assert.equal(restored.knowledge.deadline.value,'Three months')
  assert.deepEqual(db.moment(v.id,newer.revision),old)
  assert.equal(restored.memory.events.at(-1).note.action,'Restored from revision 3')
  const cleared=act(restored,'restore',{...spec,revisionFrom:1,selected:['revenue']})
  assert.equal(cleared.knowledge.revenue.state,'unknown')
})
test('alternative preview, save, discard and selective promotion keep baseline and other ventures isolated',t=>{
  const {db,v,act}=setup(t)
  const other=fixture(db),original=db.get(v.id)
  const report=explore(v,projectGraph(v),edits)
  assert.ok(report.conflicts.length>=3)
  assert.ok(report.effects.some(r=>r.node.kind==='Task'&&r.depth>1))
  assert.ok(report.effects.some(r=>r.node.label==='Financial Engine'&&r.depth===1))
  assert.ok(report.missing.includes('Pricing decisions'))
  assert.deepEqual(original,db.get(v.id))
  const saved=act(v,'alternate',{title:'Smaller launch',edits})
  assert.equal(saved.revision,v.revision)
  assert.deepEqual(v.knowledge,saved.knowledge)
  const id=saved.memory.alternatives[0].id
  const spec={id,selected:['capital','deadline'],approved:true,reason:'Reduce scope'}
  assert.throws(()=>act(other,'promote',spec))
  assert.throws(()=>act(saved,'promote',{...spec,selected:['customers']}))
  assert.throws(()=>act(saved,'promote',{...spec,approved:false}))
  const promoted=act(saved,'promote',spec)
  assert.equal(promoted.knowledge.capital.value,'₹1 lakh')
  assert.equal(promoted.knowledge.deadline.value,'Three months')
  assert.deepEqual(promoted.knowledge.revenue,v.knowledge.revenue)
  const dropped=act(promoted,'discard',{id})
  assert.deepEqual(promoted.workspace,v.workspace)
  assert.deepEqual(dropped.knowledge,promoted.knowledge)
  assert.equal(dropped.memory.alternatives.length,0)
  assert.deepEqual(other,db.get(other.id))
})
test('corrected and archived memory is scoped, and lessons require version-specific verification',t=>{
  const {db,v,act}=setup(t)
  const other=fixture(db)
  const entry={id:'',category:'Preference',text:'Avoid debt',source:''}
  const saved=act(v,'remember',entry)
  const id=saved.memory.journal[0].id
  assert.throws(()=>act(other,'archive',{id}))
  assert.equal(latestNotes(other).length,0)
  const corrected=act(saved,'remember',{...entry,id,text:'Prefer preorders'})
  assert.equal(corrected.memory.journal.length,2)
  assert.equal(latestNotes(corrected)[0].text,'Prefer preorders')
  const opts={owner:v.id,question:'preferences',workspace:'chat',budget:2000,window:4096,reserve:500}
  assert.match(JSON.stringify(selectContext(corrected,opts).rows),/Prefer preorders/)
  const archived=act(corrected,'archive',{id})
  assert.equal(latestNotes(archived).length,0)
  assert.doesNotMatch(JSON.stringify(selectContext(archived,opts).rows),/Prefer preorders/)
  const source=v.workspace.entries.find(e=>e.kind==='source')
  const lesson={...entry,category:'Lesson',source:source.id,text:'Delivery fees need testing'}
  assert.throws(()=>act(archived,'remember',lesson))
  const updated=db.save(archived,v.workspace.version,'source',{...source.data,quality:'Direct observation',method:'Experiment'},source.id)
  const checked=act(updated,'verify',{source:source.id})
  const learned=act(checked,'remember',lesson)
  assert.equal(latestNotes(learned)[0].version,updated.workspace.version)
  const ask=act(learned,'remember',{...entry,category:'Question',text:'Do pickup customers return?'})
  const question=recommendations(ask).find(r=>r.id.startsWith('question-'))
  assert.match(question.next,/pickup customers/)
  assert.equal(recommendations(other).some(r=>r.id===question.id),false)
})
test('historical Cofounder answers cite decisions and evidence and cannot invent an unrecorded rationale',async t=>{
  const {v}=setup(t)
  const answer=await assist({generate(){throw Error('Unexpected inference')}},v,'chat','Why did I choose my current business model?',{},new AbortController().signal)
  assert.match(answer.answer,/Test partner funding/)
  assert.match(answer.references,/Revision 3/)
  assert.match(JSON.stringify(recall(v,'Why did I choose this capital?')),/No reason was recorded/)
  assert.match(JSON.stringify(recall(v,'What changed since my previous revision?')),/Restaurant commission/)
  assert.match(JSON.stringify(recall(v,'Which assumptions have insufficient evidence?')),/Contrary/)
  assert.match(JSON.stringify(recall(v,'What decisions are blocking my launch?')),/Pricing terms are unknown/)
  assert.match(JSON.stringify(recall(v,'What should I investigate before investing?')),/Suggested investigation/)
  assert.match(JSON.stringify(recall(v,'Which previous recommendations were rejected?')),/Monthly subscriptions/)
})
test('recommendation approval creates one traceable activity and rejects repeats or fabricated identifiers',t=>{
  const {db,v,act}=setup(t)
  const s=recommendations(v).find(r=>r.assumption)
  assert.ok(s.refs.some(r=>r.includes('Contrary')))
  const cmd={id:s.id,approved:true,mode:'Research',owner:'Founder',due:'2099-12-22'}
  assert.throws(()=>act(v,'schedule',{...cmd,approved:false}))
  assert.throws(()=>act(v,'schedule',{...cmd,id:'made up'}))
  const saved=act(v,'schedule',cmd)
  assert.equal(saved.workspace.version,v.workspace.version+1)
  const task=saved.workspace.entries[0]
  assert.equal(task.data.assumption,s.assumption)
  assert.ok(task.data.milestone.includes(s.id))
  assert.equal(task.data.state,'Planned')
  assert.throws(()=>act(saved,'schedule',cmd))
  assert.deepEqual(db.get(v.id).knowledge,v.knowledge)
})
test('interview rejects unsupported quotes, attributes, duplicate topics and a misclassified founder limitation',t=>{
  const {v}=setup(t),statement='We have no delivery fleet.'
  const parse=items=>extractModel(JSON.stringify({items}),statement,v.knowledge)
  const item={topic:'constraints',quote:statement,kind:'statement'}
  assert.equal(parse([item])[0].key,'constraints')
  for(const kind of ['assumption','uncertain','conditional','statement']){
    const [row]=extractModel(JSON.stringify({items:[{topic:'customers',quote:'students',kind}]}),'Our customers are students.',v.knowledge)
    assert.equal(row.kind,kind==='statement'?'contradiction':kind)
  }
  for(const invalid of [[item,item],[{...item,topic:'founder'}],[{...item,topic:'secret'}],[{...item,quote:'Invented'}],[{...item,code:'bad'}],[]])assert.throws(()=>parse(invalid))
  assert.equal(extractModel(JSON.stringify({items:[item]}),'If demand grows. '+statement,v.knowledge)[0].kind,'conditional')
})
test('AI proposals are preview-only, fail closed and manual recall still works when the provider is offline',async t=>{
  let raw='{}',online=true
  const app=await createApp({models:async()=>online?[{name:'fixture'}]:[],generate:async()=>({text:raw})})
  t.after(()=>app.close())
  const api=(url,payload)=>app.inject({url,method:payload?'POST':'GET',headers:{host:'127.0.0.1:8787'},payload})
  const v=(await api('/api/ventures',{idea:'A pottery business'})).json()
  const url='/api/ventures/'+v.id
  const ask={revision:v.revision,question:'We have no truck. Our customers are students.',settings:{model:'fixture',mode:'Balanced',timeout:120}}
  assert.equal((await api(url+'/recall',ask)).statusCode,422)
  raw=JSON.stringify({items:[{topic:'constraints',quote:'We have no truck.',kind:'statement'},{topic:'customers',quote:'students',kind:'assumption'}]})
  assert.equal((await api(url+'/recall',ask)).json().items.length,2)
  online=false
  assert.equal((await api(url+'/recall',ask)).statusCode,404)
  assert.equal((await api(url+'/recall',{question:'Previous lessons',revision:v.revision})).statusCode,200)
  assert.deepEqual((await api(url)).json(),v)
  const saved=await api(url+'/assist',{...ask,question:'Why did I choose this business model?',id:crypto.randomUUID(),tool:'chat',version:0})
  assert.equal(saved.statusCode,200)
  const chat=saved.json().workspace.entries[0]
  assert.equal(chat.model,'Venture memory')
  assert.match(chat.data.answer,/No matching record/)
})
