import test from 'node:test'
import assert from 'node:assert/strict'
import { repository } from '../server/ventures.ts'
import { businessContext } from '../src/lib/context.ts'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('knowledge proposals require review, preserve history and remain venture scoped', t => {
  const dir = mkdtempSync(join(tmpdir(),'knowledge-test-'))
  const path = join(dir,'test.sqlite')
  let store = repository(path)
  t.after(()=>{store.close(); rmSync(dir,{recursive:true,force:true})})
  const a = store.create(businessContext('Pottery studio'))
  const b = store.create(businessContext('Solar installation service'))
  const seq = store.start(a,'market','fixture')
  store.finish(seq,{results:{market:{segments:[{name:'Local buyers',description:'Potential need for handmade gifts'}]}},diagnostics:{market:{reason:'completed'}},errors:{},cancelled:false})
  const pending = store.get(a.id)
  assert.equal(pending.knowledge.customers.state,'unknown')
  assert.equal(pending.proposals.length,2)
  const buyer = pending.proposals.find(p=>p.key==='customers')
  const need = pending.proposals.find(p=>p.key==='needs')
  assert.throws(()=>store.decide(b,{action:'accept',proposalId:buyer.id}),/missing_proposal/)
  assert.throws(()=>store.decide(pending,{action:'accept',proposalId:need.id}),/invalid_decision/)
  assert.equal(store.get(a.id).revision,pending.revision)
  const task={name:'Interview buyers',topic:'market',owner:'Founder',milestone:'Validation',due:'2030-04-01',state:'Planned',priority:'Medium',proposal:need.id}
  assert.throws(()=>store.save(b,0,'task',task),/invalid_work/)
  assert.throws(()=>store.save(a,0,'task',{...task,proposal:buyer.id}),/invalid_work/)
  assert.equal(store.save(a,0,'task',task).workspace.entries[0].data.proposal,need.id)
  assert.throws(()=>store.save(a,1,'task',task),/invalid_work/)
  const accepted = store.decide(pending,{action:'accept',proposalId:buyer.id})
  assert.equal(accepted.knowledge.customers.state,'confirmed')
  assert.equal(accepted.knowledge.customers.proposalId,buyer.id)
  assert.equal(store.snapshot(a.id,1).customers.state,'unknown')
  assert.throws(()=>store.decide(pending,{action:'reject',proposalId:need.id}),/stale_context/)
  const rejected = store.decide(accepted,{action:'reject',proposalId:need.id})
  assert.equal(rejected.knowledge.needs.state,'unknown')
  assert.equal(rejected.proposals.find(p=>p.id===need.id).status,'rejected')
  assert.equal(rejected.sources.market.knowledgeRevision,1)
  store.close(); store = repository(path)
  assert.deepEqual(store.get(a.id).knowledge,rejected.knowledge)
  assert.deepEqual(store.get(b.id).knowledge,b.knowledge)
})

test('knowledge edits invalidate in-flight results and stale proposal acceptance',t=>{
  const dir = mkdtempSync(join(tmpdir(),'knowledge-stale-'))
  const store = repository(join(dir,'test.sqlite'))
  t.after(()=>{store.close(); rmSync(dir,{recursive:true,force:true})})
  const a = store.create(businessContext('Pottery studio'))
  const result = {results:{market:{segments:[{name:'Local buyers',description:'Potential need for gifts'}]}},diagnostics:{market:{reason:'completed'}},errors:{},cancelled:false}
  store.finish(store.start(a,'market','fixture'),result)
  const pending = store.get(a.id)
  const seq = store.start(pending,'market','fixture')
  const edited = store.decide(pending,{action:'confirm',key:'customers',value:'Gift shops'})
  assert.equal(store.finish(seq,result),'stale')
  assert.equal(store.get(a.id).sources.market.knowledgeRevision,1)
  assert.throws(()=>store.decide(edited,{action:'accept',proposalId:pending.proposals.find(p=>p.key==='customers').id}),/stale_proposal/)
})
