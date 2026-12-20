import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {migrations,openDatabase} from '../server/database.ts'
import {repository} from '../server/ventures.ts'
import {createApp} from '../server/app.ts'
import {selectContext} from '../server/contextSelection.ts'
import {businessContext} from '../src/lib/context.ts'
import {projectGraph,trust} from '../src/lib/brain.ts'
import {allocation,compareEvents,extractAnswer,questions} from '../src/lib/memory.ts'
import {impact,reviewQueue} from '../src/lib/impact.ts'
import {fixture,approve,command} from './brain.fixture.mjs'

function sample(t){
  const store=repository(':memory:')
  t.after(()=>store.close())
  return {store,v:fixture(store)}
}
const pathFor=t=>{
  const dir=mkdtempSync(join(tmpdir(),'genesis3a-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return join(dir,'test.sqlite')
}
test('stable projection, directed evidence, dependencies and graph isolation',t=>{
  const {store,v}=sample(t)
  const g=projectGraph(v),again=projectGraph(store.get(v.id),g)
  assert.ok(g.verify())
  assert.deepEqual(g,again)
  assert.equal(g.nodes.get(g.id('capital')),again.nodes.get(g.id('capital')))
  const claim=v.workspace.entries.find(e=>e.kind==='assumption')
  const id=g.id('work:'+claim.id)
  for(const [field,type] of [['support','SUPPORTS'],['against','CONTRADICTS']])
    assert.ok(g.related(id).some(e=>e.from===g.id('work:'+claim.data[field])&&e.type===type&&e.to===id))
  assert.match(trust(v,'customers'),/Hypothesis/)
  const other=projectGraph(store.create(businessContext('Another team')))
  assert.throws(()=>g.link(g.id('root'),'SUPPORTS',other.id('root'),'External'))
  assert.throws(()=>g.node(other.nodes.get(other.id('root'))))
  assert.throws(()=>g.node(g.nodes.get(id)))
  assert.throws(()=>g.link(g.id('capital'),'VALIDATES',id,'Invalid evidence'))
  const count=g.edges.size
  g.link(g.id('capital'),'BELONGS_TO',g.id('root'),'Already connected')
  assert.equal(g.edges.size,count)
  const s=g.id('section:finance')
  assert.ok(g.walk(s,'dependencies').some(r=>r.node.topic==='capital'))
  assert.ok(impact(g,'capital').some(r=>r.node.kind==='Task'&&r.depth===2))
  g.link(g.id('capital'),'DEPENDS_ON',s,'Synthetic cycle')
  const visited=g.walk(s,'dependencies').map(r=>r.node.id)
  assert.equal(visited.length,new Set(visited).size)
  assert.ok(!visited.includes(s))
  g.nodes.delete(id)
  assert.equal(g.verify(),false)
})
test('interview reserve math, immutable history, cancellation, stale writes and individual reviews',t=>{
  const {store,v}=sample(t)
  const statement='I have ₹2 lakh but want to keep ₹50,000 as emergency working capital.'
  const edits=extractAnswer('financialLimits',statement)
  assert.deepEqual(allocation(v.knowledge,edits),{total:200000,held:50000,free:150000})
  const first=questions(v)[0]
  assert.match(first.why,/blocked/)
  const skipped=store.decide(v,command(v,'skip',{key:first.key}))
  assert.notEqual(questions(skipped)[0].key,first.key)
  assert.throws(()=>store.decide(v,command(v,'skip',{key:first.key})),/stale_context/)
  const old=store.snapshot(v.id,v.revision)
  const saved=store.decide(skipped,approve(skipped,edits,{statement,reason:'Keep liquid funds'}))
  const graph=projectGraph(saved)
  const before=store.get(v.id)
  const targets=impact(graph,'capital')
  assert.ok(targets.some(r=>r.node.label==='Commission pilot'))
  assert.ok(targets.some(r=>r.node.label==='Financial Engine'))
  assert.deepEqual(store.get(v.id),before)
  assert.deepEqual(store.snapshot(v.id,v.revision),old)
  assert.equal(saved.memory.events.at(-1).note.statement,statement)
  assert.equal(compareEvents(saved.memory.events,v.revision,saved.revision).length,2)
  const queue=reviewQueue(saved,graph)
  const reviewed=store.decide(saved,command(saved,'review',{stamp:queue[0].stamp}))
  assert.equal(reviewQueue(reviewed,graph).length,queue.length-1)
  assert.deepEqual(reviewed.workspace,v.workspace)
  assert.throws(()=>store.decide(reviewed,approve(reviewed,[{key:'capital',value:'₹100'}])),/invalid_knowledge/)
  assert.deepEqual(store.get(v.id),reviewed)
})
test('verification applies only to a founder-checked version and cannot verify demand',t=>{
  const {store,v}=sample(t)
  const source=v.workspace.entries.find(e=>e.kind==='source')
  const verify=ref=>store.decide(ref,command(ref,'verify',{source:source.id}))
  assert.throws(()=>verify(v),/invalid_decision/)
  const revised=store.save(v,v.workspace.version,'source',{...source.data,quality:'Direct observation'},source.id)
  const observed=verify(revised)
  const graph=projectGraph(observed)
  assert.match(graph.nodes.get(graph.id('work:'+source.id)).trust,/Verified observation/)
  assert.match(trust(observed,'customers'),/Hypothesis/)
  const later=store.save(observed,observed.workspace.version,'source',source.data,source.id)
  assert.doesNotMatch(projectGraph(later).nodes.get(graph.id('work:'+source.id)).trust,/Verified/)
})
test('context retrieval is owner scoped, evidence aware, bounded and deterministic without an AI model',t=>{
  const {v}=sample(t)
  const options={owner:v.id,workspace:'research',question:'student pickup',window:2048,budget:950,reserve:1200}
  const data=selectContext(v,options)
  assert.deepEqual(data,selectContext(v,options))
  assert.match(data.refs[0].data.name,/Student/)
  assert.ok(data.bytes<=848)
  assert.ok(!JSON.stringify(data.rows).includes('BiteRoute'))
  assert.throws(()=>selectContext(v,{...options,owner:'different'}))
  assert.deepEqual(selectContext(v,{...options,budget:1}).rows,[])
  assert.equal(selectContext(v,{...options,reserve:3000}).bytes,0)
  assert.throws(()=>selectContext(v,{...options,budget:-1}))
})
test('conflicting proposals can be superseded without accepting either or resuggesting rejected text',t=>{
  const {store}=sample(t)
  const v=store.create(businessContext('Catering service'))
  const generate=ref=>{
    const run=store.start(ref,'market','mock')
    store.finish(run,{results:{market:{segments:['Office workers','Office workers.','Students'].map(name=>({name,description:'Need food'}))}},diagnostics:{market:{reason:'completed'}},errors:{},cancelled:false})
    return store.get(ref.id)
  }
  const active=generate(v),buyers=active.proposals.filter(p=>p.key==='customers')
  assert.equal(buyers.length,2)
  const [a,b]=buyers
  const changed=store.decide(active,command(active,'supersede',{proposal:a.id,replacement:b.id}))
  assert.equal(changed.memory.superseded[a.id],b.id)
  assert.equal(changed.knowledge.customers.state,'unknown')
  assert.throws(()=>store.decide(changed,{action:'accept',proposalId:a.id}),/already_reviewed/)
  const research=store.decide(changed,command(changed,'classify',{proposal:b.id,kind:'hypothesis'}))
  assert.equal(research.memory.classification[b.id],'hypothesis')
  assert.throws(()=>store.decide(research,{action:'accept',proposalId:b.id}),/invalid_decision/)
  const rejected=store.decide(research,{action:'reject',proposalId:b.id})
  assert.equal(generate(rejected).proposals.length,active.proposals.length)
  assert.ok([...projectGraph(rejected).edges.values()].some(e=>e.type==='REPLACES'&&e.to.endsWith(a.id)))
})
test('brain API rejects foreign links, unsupported changes and invalid hypotheses atomically',async t=>{
  let app
  t.after(async()=>{await app?.close()})
  const file=pathFor(t),store=repository(file),v=fixture(store),other=fixture(store)
  store.close()
  app=await createApp({health:async()=>false},false,file)
  const headers={host:'127.0.0.1:8787'}
  const post=payload=>app.inject({url:'/api/ventures/'+v.id+'/knowledge',headers,method:'POST',payload:{...payload,revision:v.revision}})
  for(const payload of [
    approve(v,[{key:'capital',value:'₹300000'}],{source:other.workspace.entries.find(e=>e.kind==='source').id}),
    approve(v,[{key:'revenue',value:'Other'},{key:'needs',value:'I have no employees'}]),
    approve(v,[{key:'unknown',value:'bad'}]),
    command(v,'review',{stamp:'forged'}),
    command(v,'skip',{key:'capital'}),
  ])assert.equal((await post(payload)).statusCode,400)
  assert.deepEqual((await app.inject({url:'/api/ventures/'+v.id,headers})).json(),JSON.parse(JSON.stringify(v)))
})
test('schema 4 upgrades transactionally and failure leaves the previous schema unchanged',t=>{
  for(const collision of [true,false]){
    const file=pathFor(t)
    let db=new DatabaseSync(file)
    db.exec(migrations.slice(0,4).join(';')+'; PRAGMA user_version=4')
    if(collision)db.exec('CREATE TABLE brain_state(x)')
    db.close()
    if(collision){
      assert.throws(()=>openDatabase(file))
      db=new DatabaseSync(file)
      assert.equal(db.prepare("SELECT count(*) n FROM sqlite_schema WHERE name='decision_notes'").get().n,0)
    }else db=openDatabase(file)
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,collision?4:5)
    db.close()
  }
})
test('fictional small and large graph performance and integrity',t=>{
  const {v}=sample(t)
  for(const count of [0,2500]){
    const entries=[...v.workspace.entries]
    const source=entries.find(e=>e.kind==='source')
    for(let i=0;i<count;i++)entries.push({...source,id:'sample-'+i})
    const start=performance.now()
    const graph=projectGraph({...v,workspace:{version:entries.length,entries}})
    const elapsed=performance.now()-start
    const time=performance.now()
    const connected=graph.walk(graph.id('root'))
    console.log('Projection',graph.nodes.size,'nodes',graph.edges.size,'edges',elapsed.toFixed(2),'ms. Traverse',(performance.now()-time).toFixed(2),'ms')
    assert.equal(connected.length,graph.nodes.size-1)
    assert.ok(graph.verify())
  }
})
