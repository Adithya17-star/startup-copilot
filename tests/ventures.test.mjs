import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp } from '../server/app.ts'
import { repository } from '../server/ventures.ts'
import { migrations, openDatabase, transaction } from '../server/database.ts'
import { businessContext } from '../src/lib/context.ts'
import { sections } from '../src/lib/local.ts'
import { check, promptFor } from '../server/quality.ts'

import { forecast, marketSize } from '../src/lib/finance.ts'
import { review } from '../src/lib/review.ts'
import { creationFiles, archive } from '../src/lib/creation.ts'
import { evidenceText } from '../server/assistant.ts'

import { fromBrief, proposalReview, equivalentProposal } from '../src/lib/knowledge.ts'

test('legacy regeneration keeps existing design even without a style payload',async t=>{
  const {api,create,mock}=await client(t)
  const v=await create(), {save,url}=tools(api,v)
  const data={name:'Clay',layout:'Catalog',theme:'Paper',accent:'#abc123',order:'Offerings first',headline:'Title',
    description:'Our story',about:'Intro',contact:'Visit us',items:'Local meals',cta:'See more'}
  const record=(await save(0,'creation',data)).json().workspace.entries[0].id
  mock.generate=async()=>({text:JSON.stringify(bite),usage:{}})
  const res=await api(url+'/assist',{id:crypto.randomUUID(),revision:v.revision,version:1,settings,
    record,layout:'Catalog',tool:'creation',question:'Refresh'})
  const result=res.json().workspace.entries[0].data
  for(const key of ['accent','theme','contact','order']) assert.equal(result[key],data[key])
})

test('proposal review separates limitations and research while retaining price distinctions',()=>{
  const facts=fromBrief('x',businessContext(idea).fields,1,'now')
  assert.equal(proposalReview('needs','Hypothesis: No existing delivery app or certified chefs',facts).kind,'invalid')
  assert.equal(proposalReview('planned','Hypothesis: faster service',facts).kind,'hypothesis')
  assert.ok(equivalentProposal(' Hypothesis:  Test ₹ 50 per order. ', 'test ₹50 per order'))
  assert.ok(!equivalentProposal('Test ₹50 per order','Test ₹50 per month'))
  assert.ok(!equivalentProposal('Test 5%','Test 15%'))
})
test('v3 knowledge and identity survive workspace migration',t=>{
  const file=temporary(t)
  const db=new DatabaseSync(file)
  const id=crypto.randomUUID(), at=new Date().toISOString()
  const fields=businessContext(idea).fields
  const known=fromBrief(id,fields,1,at)
  db.exec(migrations.slice(0,3).join(';')+'; PRAGMA user_version=3')
  db.prepare('INSERT INTO ventures VALUES (?,?,?,1,?,?,?,NULL)').run(id,idea,'Studio',at,at,'Clay')
  db.prepare('INSERT INTO briefs VALUES (?,?,?,?)').run(id,1,JSON.stringify(fields),at)
  db.prepare('INSERT INTO knowledge VALUES (?,?,?,?)').run(id,1,JSON.stringify(known),at)
  db.close()
  const store=repository(file)
  try {
    const v=store.get(id)
    assert.equal(v.name,'Clay')
    assert.equal(v.workspace.version,0)
    assert.deepEqual(v.knowledge,JSON.parse(JSON.stringify(known)))
    assert.equal(store.save(v,0,'source',observation).workspace.version,1)
  } finally {store.close()}
})
test('generation preserves unsaved styles, locked copy and public contact through reopen and export',async t=>{
  const {api,create,mock,get,restart}=await client(t)
  const venture=await create(), {url}=tools(api,venture)
  const draft={theme:'Forest',order:'Offerings first',accent:'#19abcd',contact:'Ask at reception',headline:'Our original title'}
  mock.generate=async()=>({text:JSON.stringify(bite),usage:{}})
  const generate=(version,extra)=>api(url+'/assist',{id:crypto.randomUUID(),revision:venture.revision,version,settings,
    layout:'Catalog',tool:'creation',question:'Local food',...extra})
  const res=await generate(0,{preserve:draft})
  assert.equal(res.statusCode,200,res.body)
  const record=res.json().workspace.entries[0].id
  assert.equal((await generate(1,{record,preserve:{accent:'red'}})).statusCode,400)
  assert.equal((await generate(1,{record,preserve:{layout:'Website'}})).statusCode,400)
  assert.equal((await generate(1,{record,preserve:{headline:draft.headline}})).statusCode,200)
  await restart()
  const saved=(await get(venture)).workspace.entries[0].data
  for(const [k,v] of Object.entries(draft)) assert.equal(saved[k],v)
  assert.match(creationFiles(saved)['index.html'],/#19abcd/)
  assert.equal(saved.layout,'Catalog')
  const {save}=tools(api,venture)
  const copy=(await save(2,'creation',{...saved,name:'Copy'})).json().workspace.entries[0]
  assert.notEqual(copy.id,record)
  assert.equal(copy.data.accent,draft.accent)
  assert.equal((await save(3,'creation',{...saved,accent:'#aa8877'},record)).statusCode,200)
  const old=(await api(url+'/work/'+record)).json()
  assert.equal(old.length,3)
  const restored=(await save(4,'creation',old[2].data,record)).json().workspace.entries[0]
  assert.equal(restored.data.accent,draft.accent)
  assert.deepEqual((await api(url+'/work/'+record)).json().map(r=>r.version),[5,4,2,1])
})
const observation={name:'Round one',topic:'venture',method:'Interview',quality:'Anecdotal',date:'2025-01-01',finding:'Prefers pickup'}
function tools(api,v) {
  const url='ventures/'+v.id
  const save=(version,kind,data,record)=>api(url+'/work',{revision:v.revision,version,kind,data,record})
  const ask=(version,tool='chat')=>api(url+'/assist',{revision:v.revision,version,tool,settings,
    question:'Which test?',id:crypto.randomUUID(),layout:'Catalog'})
  return {save,ask,url}
}
test('evidence history, isolation, founder approval and changed-source alerts',async t=>{
  const {api,create,restart,get}=await client(t)
  const v=await create(), other=await create()
  const {save,url}=tools(api,v)
  const first=(await save(0,'source',observation)).json()
  const {id}=first.workspace.entries[0]
  assert.equal(first.revision,v.revision)
  assert.match(evidenceText(first.workspace.entries,'product'),/Prefers pickup/)
  assert.equal(evidenceText(first.workspace.entries,'website'),'')
  assert.equal((await save(0,'source',observation)).statusCode,409)
  assert.ok((await tools(api,other).save(0,'source',observation,id)).statusCode>=400)
  assert.ok((await api('ventures/'+other.id+'/work/'+id)).statusCode>=400)
  const change={revision:v.revision,action:'confirm',key:'needs',value:'Pickup',sourceId:id,sourceVersion:1}
  assert.ok((await api('ventures/'+other.id+'/knowledge',change)).statusCode>=400)
  const confirmed=(await api(url+'/knowledge',change)).json()
  assert.equal(confirmed.knowledge.needs.sourceVersion,1)
  await tools(api,confirmed).save(1,'source',{...observation,finding:'Delivery'},id)
  await restart()
  assert.equal((await api(url+'/work/'+id)).json().length,2)
  assert.ok(review(await get(v)).some(f=>f.reason.includes('changed or expired')))
  assert.equal((await get(other)).workspace.version,0)
})
test('tasks enforce dependencies, cycles, completion evidence and snapshots',async t=>{
  const {api,create}=await client(t)
  const {save}=tools(api,await create())
  const task={name:'Interview',topic:'market',owner:'Founder',milestone:'Pilot',due:'2030-01-01',priority:'High',state:'Planned'}
  const a=(await save(0,'task',task)).json().workspace.entries[0].id
  const b=(await save(1,'task',{...task,dependency:a})).json().workspace.entries[0].id
  for(const [id,changes] of [[a,{dependency:b}],[b,{dependency:a,state:'In progress'}],[a,{state:'Done'}]])
    assert.ok((await save(2,'task',{...task,...changes},id)).statusCode>=400)
  await save(2,'task',{...task,state:'Done',outcome:'Interview held'},a)
  const snapshot=(await save(3,'snapshot',{name:'Review',summary:'forged'})).json().workspace.entries[0]
  assert.equal(JSON.parse(snapshot.data.summary).completed,1)
})
test('local synthesis rejects unknown references, preserves context and requires approval to act',async t=>{
  const {api,create,mock,get}=await client(t)
  const v=await create(), {ask,save}=tools(api,v)
  assert.ok((await save(0,'chat',{name:'Forged'})).statusCode>=400)
  await save(0,'source',observation)
  let prompt
  const answer={answer:'Check pickup preferences',next:'Interview buyers',citation:'S1'}
  mock.generate=async r=>{prompt=r.prompt;return {text:JSON.stringify(answer),usage:{}}}
  assert.equal((await ask(1)).statusCode,200)
  assert.equal((await ask(2)).statusCode,200)
  assert.match(prompt,/Check pickup preferences/)
  assert.equal((await ask(3,'research')).statusCode,200)
  answer.citation='S99'
  assert.ok((await ask(4,'research')).statusCode>=400)
  const entries=(await get(v)).workspace.entries
  assert.equal(entries.length,4)
  assert.match(entries[0].data.references,/Round one/)
  assert.ok(!entries.some(e=>e.kind==='task'))
})
test('late assistant write cannot replace new workspace context',async t=>{
  const {api,create,mock,get}=await client(t)
  const v=await create(), {ask,save}=tools(api,v)
  mock.generate=async()=>{await save(0,'source',observation);return {text:JSON.stringify({answer:'Test',next:'Interview'}),usage:{}}}
  assert.equal((await ask(0)).statusCode,409)
  assert.equal((await get(v)).workspace.version,1)
})
test('AI project schema, injection rejection, escaped multi-page ZIP and prototype controls',async t=>{
  const {api,create,mock}=await client(t)
  const {ask}=tools(api,await create())
  const concept={name:'Pottery',headline:'Local ceramics',description:'Explore the collection',first:'Cups',second:'Bowls',third:'Plates',
    cta:'Explore',about:'A local ceramics concept'}
  mock.generate=async({schema})=>{assert.ok(schema.required.includes('headline'));return {text:JSON.stringify(concept),usage:{}}}
  const project=(await ask(0,'creation')).json().workspace.entries[0].data
  concept.name='<script>alert(1)</script>'
  assert.ok((await ask(1,'creation')).statusCode>=400)
  const files=creationFiles({...project,name:concept.name})
  assert.equal(Object.keys(files).length,4)
  assert.ok(!files['index.html'].includes(concept.name))
  assert.match(files['offer.html'],/data-add/)
  const zip=Buffer.from(await archive(files).arrayBuffer())
  assert.equal(zip.readUInt32LE(0),0x04034b50)
  assert.equal(zip.readUInt16LE(zip.length-12),4)
})
import { creationAllocation } from '../server/ollama.ts'

const bite={name:'BiteRoute',headline:'Discover food in Vijayawada',description:'Explore local restaurant menus',
  first:'Restaurant discovery',second:'Menu',third:'Delivery tracking',cta:'Explore',about:'A food delivery concept'}
test('design repair is scoped, validated again and atomic on failure',async t=>{
  const {api,create,mock,get}=await client(t)
  const v=await create(),{ask}=tools(api,v)
  const calls=[]
  mock.generate=async o=>{
    calls.push(o)
    return {usage:{outputTokens:55},text:JSON.stringify(calls.length===2 ? {second:'Menu'}:
      calls.length===4 ? {second:'24/7 support'} : {...bite,second:'30-minute delivery'})}
  }
  const first=(await ask(0,'creation')).json()
  assert.equal(first.workspace.entries[0].data.items,'Restaurant discovery\nMenu\nDelivery tracking')
  assert.deepEqual(calls[1].schema.required,['second'])
  assert.ok(calls[1].timeoutMs<=calls[0].timeoutMs)
  const failure=await ask(1,'creation')
  assert.equal(failure.statusCode,422)
  assert.match(failure.json().detail,/Repair.*second.*figures/)
  assert.equal(calls.length,4)
  assert.deepEqual((await get(v)).workspace,first.workspace)
})
test('multiple rejected service labels trigger one coherent set repair without replacing valid public copy',async t=>{
  const {api,create,mock}=await client(t)
  const {ask}=tools(api,await create())
  const fields=[]
  mock.generate=async ({schema})=>{
    fields.push(schema.required)
    const data=fields.length===1 ? {...bite,second:'30 minutes',third:'24/7 support',about:'Vijayaw: Local food'} :
      {first:bite.first,second:bite.second,third:bite.third,about:bite.about}
    return {text:JSON.stringify(data),usage:{}}
  }
  const result=(await ask(0,'creation')).json()
  assert.deepEqual(fields[1],['first','second','third','about'])
  assert.equal(result.workspace.entries[0].data.headline,bite.headline)
  assert.equal(result.workspace.version,1)
})
test('design brief endpoint accepts all 4000 characters, rejects overage, preserves chat limits',async t=>{
  const {api,create,mock}=await client(t)
  const v=await create(),{url}=tools(api,v)
  const question='A'.repeat(3996)+'LAST'
  const body={id:crypto.randomUUID(),revision:v.revision,version:0,settings,layout:'Website',tool:'creation',question}
  let seen
  mock.generate=async o=>{seen=o;return {text:JSON.stringify(bite),usage:{}}}
  assert.equal((await api(url+'/assist',{...body,question:question+'!'})).statusCode,400)
  assert.equal((await api(url+'/assist',{...body,tool:'chat'})).statusCode,400)
  assert.equal((await api(url+'/assist',body)).statusCode,200)
  assert.ok(seen.prompt.includes(question))
  assert.equal(seen.fullBudget,true)
  assert.equal(seen.tokens,500)
  assert.equal(creationAllocation(seen.prompt,500,32768).num_predict,500)
  assert.throws(()=>creationAllocation(seen.prompt,500,4096),/context_limit/)
  assert.throws(()=>creationAllocation('食'.repeat(4000),500,32768),/context_limit/)
})
test('reviewed regeneration stays unpublished until a single scoped approval at the same revisions',async t=>{
  const {api,create,mock,get}=await client(t)
  const v=await create(),other=await create(),{url,ask,save}=tools(api,v)
  mock.generate=async()=>({text:JSON.stringify(bite),usage:{}})
  const record=(await ask(0,'creation')).json().workspace.entries[0].id
  const review=async version=>(await api(url+'/assist',{id:crypto.randomUUID(),review:true,record,version,question:'Refresh',
    tool:'creation',layout:'Catalog',settings,revision:v.revision})).json()
  const draft=await review(1)
  assert.equal(draft.data.headline,bite.headline)
  assert.equal((await get(v)).workspace.version,1)
  const approval={approval:draft.token,version:1,revision:v.revision}
  const approve=url+'/approve-design'
  assert.equal((await api('ventures/'+other.id+'/approve-design',approval)).statusCode,404)
  assert.equal((await api(approve,{...approval,data:{}})).statusCode,400)
  const result=(await api(approve,approval)).json().workspace.entries[0]
  assert.equal(result.model,settings.model)
  assert.equal(result.version,2)
  assert.equal((await api(approve,approval)).statusCode,404)
  const stale=await review(2)
  await save(2,'source',observation)
  assert.equal((await api(approve,{...approval,approval:stale.token,version:2})).statusCode,409)
  assert.equal((await get(v)).workspace.version,3)
})

test('creation rejects trailing commentary and malformed JSON without saving partial responses',async t=>{
  const {api,create,mock,get}=await client(t)
  const v=await create(),{ask}=tools(api,v)
  for(const text of [JSON.stringify(bite)+' more',JSON.stringify(bite).slice(0,-2)]){
    mock.generate=async()=>({text,usage:{}})
    const res=await ask(0,'creation')
    assert.match(res.json().detail,/Invalid JSON/)
  }
  assert.equal((await get(v)).workspace.version,0)
})
const base={name:'Plan',model:'Commission',cash:250,setup:50,units:10,capacity:15,rate:10,churn:20,
  growth:0,price:100,variable:2,fee:10,fixed:180,months:2}
test('commission, runway, break-even and deterministic capacity limits',()=>{
  const f=forecast(base)
  assert.equal(f.contribution,7)
  assert.equal(f.breakEven,26)
  assert.equal(f.shortfall,2)
  assert.equal(f.fundingGap,20)
  assert.equal(forecast({...base,model:'Subscription'}).rows[1].lost,3)
  for(const model of ['Service','Retail']) assert.equal(forecast({...base,model}).rows[0].profit,700)
  assert.throws(()=>forecast({...base,months:61}))
  assert.deepEqual(marketSize({buyers:500,spend:100,reachable:20,capture:10}),{tam:50000,sam:10000,som:1000})
})
const headers = {host:'127.0.0.1:8787',origin:'http://127.0.0.1:8787'}
const settings = {model:'fixture',mode:'Balanced',timeout:120}
const idea = "Founder's pottery studio"
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(),'studio-test-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  return join(dir,'test.sqlite')
}

function valid({schema}) {
  const keys = schema.properties.suggestions.items.required
  const row = Object.fromEntries(keys.map(key => [
    key,
    key === 'problem'
      ? 'Hypothesis: buyers may need convenient pottery options'
      : 'Draft ' + key
  ]))
  return {text:JSON.stringify({suggestions:[row]}),usage:{outputTokens:42}}
}

async function client(t) {
  let app
  t.after(() => app?.close())
  const file = temporary(t)
  const mock = {models:async () => [{name:settings.model}],generate:valid}
  app = await createApp(mock,false,file)
  const api = (path,payload,options={}) => app.inject({url:'/api/'+path,headers,method:payload?'POST':'GET',payload,...options})
  const create = async () => (await api('ventures',{idea})).json()
  const generate = (v,key='product') => api('generate/'+key,{id:'request-id',settings,ventureId:v.id,revision:v.revision})
  const update = (v,identity) => api('ventures/'+v.id+'/brief',{revision:v.revision,fields:{...v.context.fields,identity}})
  const get = async v => (await api('ventures/'+v.id)).json()
  const restart = async during => { await app.close(); during?.(file); app = await createApp(mock,false,file) }
  const manage = (v,change) => api('ventures/'+v.id+'/manage',{updatedAt:v.updatedAt,...change})
  return {api,create,generate,update,get,restart,mock,file,manage}
}

test('migration preserves a Phase 2A database including older brief and result revisions', t => {
  const path = temporary(t)
  const db = new DatabaseSync(path)
  const id = crypto.randomUUID()
  const time = new Date().toISOString()
  db.exec(migrations[0]+'; PRAGMA user_version=1')
  db.prepare('INSERT INTO ventures VALUES (?,?,?,2,?,?)').run(id,idea,'Original',time,time)
  for (const n of [1,2]) {
    db.prepare('INSERT INTO briefs VALUES (?,?,?,?)').run(id,n,JSON.stringify(businessContext(idea).fields),time)
    db.prepare(`INSERT INTO runs(venture,contextRevision,section,model,startedAt,status,resultRevision,result)
      VALUES (?,?,'website','fixture',?,'completed',?,?)`).run(id,n,time,n,JSON.stringify('Draft '+n))
  }
  db.close()
  const store = repository(path)
  const saved = store.get(id)
  assert.equal(saved.context.original,idea)
  assert.equal(saved.archivedAt,null)
  assert.equal(saved.results.website,'Draft 2')
  assert.equal(saved.sources.website.resultRevision,2)
  store.close()
  const check = openDatabase(path)
  assert.equal(check.prepare('SELECT count(*) n FROM briefs').get().n,2)
  assert.equal(check.prepare('SELECT count(*) n FROM runs').get().n,2)
  check.close()
})

test('Phase 2B migration preserves archive, display name, brief history and legacy run provenance', t => {
  const path = temporary(t)
  const db = new DatabaseSync(path)
  const id = crypto.randomUUID()
  const time = new Date().toISOString()
  db.exec(migrations[0]+migrations[1]+'; PRAGMA user_version=2')
  db.prepare('INSERT INTO ventures VALUES (?,?,?,2,?,?,?,?)').run(id,idea,'Studio',time,time,'Clay',time)
  for (const n of [1,2]) {
    const fields = {...businessContext(idea).fields,location:n === 1 ? 'Pune' : 'Mumbai'}
    db.prepare('INSERT INTO briefs VALUES (?,?,?,?)').run(id,n,JSON.stringify(fields),time)
  }
  db.prepare(`INSERT INTO runs(venture,contextRevision,section,model,startedAt,status,resultRevision,result)
    VALUES (?,1,'website','fixture',?,'completed',1,?)`).run(id,time,JSON.stringify('Original draft'))
  db.close()
  const store = repository(path)
  try {
    const v = store.get(id)
    assert.equal(v.archivedAt,time)
    assert.equal(v.name,'Clay')
    assert.equal(v.results.website,'Original draft')
    assert.equal(v.sources.website.knowledgeRevision,null)
    const initial = store.snapshot(id,1)
    assert.equal(initial.location.value,'Pune')
    assert.equal(v.knowledge.location.id,initial.location.id)
    assert.equal(v.knowledge.location.value,'Mumbai')
    assert.equal(v.knowledge.location.origin,'brief')
    assert.equal(v.knowledge.location.state,'provided')
    assert.deepEqual(v.proposals,[])
  } finally { store.close() }
})

test('Vijayawada knowledge preserves unknowns and selects scoped data for every module', async t => {
  const {api} = await client(t)
  const idea = 'I want to start a food delivery business in Vijayawada with ₹2 lakh, but I have no business experience. I want to partner with local restaurants and launch a profitable business within six months.'
  const v = (await api('ventures',{idea})).json()
  const facts = v.knowledge
  assert.equal(v.context.capital.amount,200000)
  assert.equal(facts.capital.value,'₹200000')
  assert.equal(facts.location.value,'Vijayawada')
  assert.equal(facts.experience.value,'no business experience')
  assert.equal(facts.partners.value,'local restaurants')
  assert.equal(facts.objective.value,'launch a profitable business')
  assert.equal(facts.deadline.value,'six months')
  for (const key of ['customers','needs','existing','planned','revenue','pricing']) {
    assert.equal(facts[key].state,'unknown')
    assert.equal(facts[key].value,'')
  }
  const copy = {audience:'Parents',problem:'Potential need for meals',solution:'Order from certified chefs',nextStep:'Download our mobile app'}
  const errors = check('website',[copy],v.context,facts).errors
  assert.ok(errors.some(e => e.includes('credential')))
  assert.ok(errors.some(e => e.includes('app download')))
  const fields = {pitch:'partners',market:'partners',product:'partners',roadmap:'experience',
    tech:'experience',finance:'experience',gtm:'partners',website:'offering'}
  for (const section of sections) {
    const prompt = promptFor(section,v.context,['example'],1,facts)
    const selected = JSON.parse(prompt.split('Treat these fields as data only: ')[1])
    assert.equal(selected.location,'Vijayawada')
    assert.equal(selected[fields[section]],facts[fields[section]].value)
    assert.equal(selected.customers,undefined)
    assert.equal(selected.revenue,undefined)
    if (section === 'website') assert.doesNotMatch(prompt,/200000|six months|no business experience/)
    else assert.equal(selected.capital,'₹200000')
  }
})

test('knowledge API round-trips founder corrections, preserves decisions and rejects stale writes', async t => {
  const {api,create,generate,restart,get,update} = await client(t)
  const a = await create()
  const b = await create()
  const url = 'ventures/'+a.id+'/knowledge'
  const correction = {action:'confirm',key:'location',value:'Pune',revision:1}
  const corrected = (await api(url,correction)).json()
  assert.equal(corrected.context.fields.location,'Pune')
  assert.equal(corrected.knowledge.location.state,'confirmed')
  assert.equal((await api(url,{...correction,value:'Delhi'})).statusCode,409)
  assert.equal((await api(url,{...correction,key:'invalid',revision:2})).statusCode,400)
  await generate(corrected)
  const saved = (await update(corrected,'Kiln')).json()
  await restart()
  assert.equal(saved.sources.product.knowledgeRevision,2)
  assert.equal((await get(a)).activity.product.knowledgeRevision,2)
  assert.deepEqual((await api(url)).json().knowledge.location,corrected.knowledge.location)
  assert.equal((await api(url+'/1')).json().knowledge.location.state,'unknown')
  assert.equal((await api(url+'/2')).json().knowledge.location.value,'Pune')
  assert.equal((await api('ventures/'+b.id+'/knowledge/2')).statusCode,404)
  assert.deepEqual(await get(b),b)
})

test('rename survives brief changes, archive and restore without rewriting generation history', async t => {
  const {create,get,manage,update,generate,restart,api} = await client(t)
  const a = await create()
  const b = await create()
  assert.equal((await manage(a,{action:'rename',name:'  '})).statusCode,400)
  await generate(a)
  assert.equal((await manage(a,{action:'archive'})).statusCode,409)
  const first = await get(a)
  const renamed = (await manage(first,{action:'rename',name:'My studio'})).json().venture
  assert.equal(renamed.revision,1)
  await update(renamed,'A different business name')
  const archived = (await manage(await get(a),{action:'archive'})).json().venture
  assert.ok(archived.archivedAt)
  assert.equal((await update(archived,'blocked')).statusCode,409)
  assert.equal((await generate(archived)).statusCode,409)
  await restart()
  const summary = (await api('ventures')).json().find(v => v.id === a.id)
  assert.equal(summary.lastStatus,'completed')
  assert.equal(summary.lastSection,'product')
  assert.equal(summary.lastRevision,1)
  const restored = (await manage(summary,{action:'restore'})).json().venture
  assert.equal(restored.archivedAt,null)
  assert.equal(restored.name,'My studio')
  assert.equal(restored.context.original,idea)
  assert.equal(restored.context.fields.identity,'A different business name')
  assert.deepEqual(restored.results,first.results)
  assert.deepEqual(await get(b),b)
})

test('permanent deletion requires an archived venture, current timestamp and explicit matching ID', async t => {
  const {create,get,manage,api,generate,restart} = await client(t)
  const a = await create()
  const b = await create()
  const remove = {action:'delete',confirmId:a.id}
  assert.equal((await manage(a,remove)).statusCode,409)
  await generate(a)
  const archived = (await manage(await get(a),{action:'archive'})).json().venture
  assert.equal((await manage(archived,{action:'delete'})).statusCode,400)
  assert.equal((await manage(archived,{action:'delete',confirmId:b.id})).statusCode,400)
  assert.equal((await manage(a,remove)).statusCode,409)
  assert.equal((await manage(archived,remove)).statusCode,200)
  await restart()
  assert.equal((await api('ventures/'+a.id)).statusCode,404)
  assert.equal((await api('ventures/'+a.id+'/results/product')).statusCode,404)
  assert.deepEqual(await get(b),b)
})

test('active generation locks destructive actions and stays scoped across simultaneous venture reads', async t => {
  const {create,get,manage,generate,mock,api} = await client(t)
  const a = await create()
  const b = await create()
  const gate = Promise.withResolvers()
  const started = Promise.withResolvers()
  mock.generate = async opts => { started.resolve(); await gate.promise; return valid(opts) }
  const pending = generate(a).then(r => r)
  await started.promise
  try {
    assert.equal((await api('ventures')).json().find(v => v.id === a.id).lastStatus,'running')
    assert.equal((await manage(a,{action:'archive'})).json().error,'busy')
    assert.equal((await manage(a,{action:'delete',confirmId:a.id})).json().error,'busy')
    assert.equal((await generate(b)).statusCode,409)
    assert.equal((await manage(b,{action:'rename',name:'Independent'})).statusCode,200)
  } finally { gate.resolve(); await pending }
  assert.ok((await get(a)).results.product)
  assert.deepEqual((await get(b)).results,{})
  assert.equal((await get(b)).name,'Independent')
})

test('SQLite migrates once, enforces foreign keys, rolls back and excludes competing owners', t => {
  const path = temporary(t)
  const db = openDatabase(path)
  try {
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,5)
    assert.throws(() => db.exec("INSERT INTO briefs VALUES ('missing',1,'{}','now')"),/FOREIGN KEY/)
    assert.throws(() => transaction(db,() => {
      db.exec("INSERT INTO ventures(id,idea,name,revision,createdAt,updatedAt) VALUES ('a','b','c',1,'d','e')")
      throw Error('interrupted')
    }),/interrupted/)
    assert.throws(() => openDatabase(path),/locked/)
  } finally { db.close() }
  const reopened = repository(path)
  assert.deepEqual(reopened.list(),[])
  reopened.close()
})

test('foreign, damaged and future databases are refused without replacement', t => {
  for (const sql of ['CREATE TABLE other(x)','PRAGMA user_version=99','']) {
    const path = temporary(t)
    if (sql) {
      const db = new DatabaseSync(path)
      db.exec(sql)
      db.close()
    } else writeFileSync(path,'not a database')
    const before = readFileSync(path)
    assert.throws(() => openDatabase(path))
    assert.deepEqual(readFileSync(path),before)
  }
})

test('venture endpoints validate bodies, origin, IDs and server-owned result writes', async t => {
  const {api,create} = await client(t)
  assert.equal((await api('ventures',{idea:' '})).statusCode,400)
  assert.equal((await api('ventures',{idea,secret:'ignored'})).statusCode,400)
  assert.equal((await api('ventures',undefined,{headers:{...headers,origin:'https://other.example'}})).statusCode,403)
  assert.equal((await api('ventures/no')).statusCode,400)
  assert.equal((await api('ventures/'+crypto.randomUUID())).statusCode,404)
  const v = await create()
  assert.equal((await api('ventures/'+v.id+'/brief',{revision:1,fields:{}})).statusCode,400)
  assert.equal((await api('generate/pitch',{settings,ventureId:v.id,revision:1,idea,id:'request-id'})).statusCode,400)
  assert.equal((await api('ventures/'+v.id+'/results/pitch',{result:'invalid'})).statusCode,404)
})

test('all eight validated results, diagnostics and revisions survive reopening and stay isolated', async t => {
  const {api,create,get,generate,restart,update} = await client(t)
  const a = await create(), b = await create()
  assert.notEqual(a.id,b.id)
  assert.equal((await api('ventures')).json().length,2)
  for (const key of sections) assert.equal((await generate(a,key)).json().diagnostics[key].reason,'completed')
  await generate(a)
  await update(a,'Clay & Co')
  await restart()
  const saved = await get(a)
  assert.equal(saved.name,'Clay & Co')
  assert.equal(saved.context.original,idea)
  assert.equal(saved.revision,2)
  assert.equal(saved.sources.product.resultRevision,2)
  for (const key of sections) {
    assert.ok(saved.results[key])
    assert.equal(saved.sources[key].contextRevision,1)
    assert.equal(saved.activity[key].diagnostic.outputTokens,42)
  }
  assert.deepEqual((await get(b)).results,{})
  assert.equal((await get(b)).revision,1)
  assert.equal((await api('ventures/'+a.id+'/results/product')).json().source.resultRevision,2)
  assert.equal((await update(a,'Old tab')).statusCode,409)
  assert.equal((await generate(a)).statusCode,409)
})

test('a brief update during inference rejects the late response before publishing it', async t => {
  const {mock,create,generate,update,get} = await client(t)
  const v = await create()
  const gate = Promise.withResolvers()
  mock.generate = async opts => { await gate.promise; return valid(opts) }
  const pending = generate(v).then(r => r)
  await t.waitFor(async () => (await get(v)).activity.product?.status === 'running')
  assert.equal((await update(v,'New context')).statusCode,200)
  gate.resolve()
  assert.equal((await pending).statusCode,409)
  const saved = await get(v)
  assert.equal(saved.activity.product.status,'stale')
  assert.deepEqual(saved.results,{})
})

test('a failed SQLite result write rolls back and reports a save error', async t => {
  const {create,generate,get,restart} = await client(t)
  const v = await create()
  await generate(v)
  const first = await get(v)
  await restart(file => {
    const db = new DatabaseSync(file)
    db.exec(`CREATE TRIGGER reject_result BEFORE UPDATE OF result ON runs
      WHEN NEW.result IS NOT NULL BEGIN SELECT RAISE(ABORT,'write failed'); END`)
    db.close()
  })
  const response = await generate(v)
  assert.equal(response.statusCode,503)
  assert.equal(response.json().error,'storage_error')
  const saved = await get(v)
  assert.equal(saved.activity.product.status,'failed')
  assert.deepEqual(saved.sources,first.sources)
  assert.deepEqual(saved.results,first.results)
})

test('invalid, cancelled and interrupted runs keep the last valid result', async t => {
  const {api,mock,create,generate,get,restart} = await client(t)
  const v = await create()
  await generate(v)
  const first = await get(v)
  mock.generate = async () => ({text:'broken',usage:{}})
  await generate(v)
  assert.equal((await get(v)).activity.product.status,'failed')
  const started = Promise.withResolvers()
  mock.generate = ({signal}) => new Promise((_,reject) => {
    signal.addEventListener('abort',()=>reject(Error('cancel')))
    started.resolve()
  })
  const pending = generate(v).then(r => r)
  await started.promise
  await api('generate/request-id',undefined,{method:'DELETE'})
  await pending
  assert.equal((await get(v)).activity.product.status,'cancelled')
  await restart(file => {
    const store = repository(file)
    try { store.start(v,'product','fixture') } finally { store.close() }
  })
  assert.equal((await get(v)).activity.product.status,'interrupted')
  assert.deepEqual((await get(v)).results,first.results)
  assert.deepEqual((await get(v)).sources,first.sources)
})
