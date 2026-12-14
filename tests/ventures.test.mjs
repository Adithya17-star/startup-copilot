import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp } from '../server/app.ts'
import { repository } from '../server/ventures.ts'
import { openDatabase, transaction } from '../server/database.ts'
import { sections } from '../src/lib/local.ts'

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
  const row = Object.fromEntries(keys.map(key => [key,'Draft ' + key]))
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
  return {api,create,generate,update,get,restart,mock,file}
}

test('SQLite migrates once, enforces foreign keys, rolls back and excludes competing owners', t => {
  const path = temporary(t)
  const db = openDatabase(path)
  try {
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,1)
    assert.throws(() => db.exec("INSERT INTO briefs VALUES ('missing',1,'{}','now')"),/FOREIGN KEY/)
    assert.throws(() => transaction(db,() => {
      db.exec("INSERT INTO ventures VALUES ('a','b','c',1,'d','e')")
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
