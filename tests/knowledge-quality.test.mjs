import { test } from 'node:test'
import assert from 'node:assert/strict'
import { businessContext } from '../src/lib/context.ts'
import { fromBrief, selectKnowledge } from '../src/lib/knowledge.ts'
import { check, promptFor } from '../server/quality.ts'
const c = businessContext('I want to start a food delivery business in Vijayawada with ₹2 lakh.')
const k = fromBrief('test',c.fields,1,'2026-12-14')
for (const [key,value] of Object.entries({customers:'Office workers and college students',existing:'No existing delivery app or certified chefs',planned:'WhatsApp ordering and manual delivery coordination'})) {
  k[key] = {...k[key],value,state:'confirmed',revision:2}
}
const good = {oneLiner:'Proposed meal service for office workers',problem:'Hypothesis: short lunch breaks limit meal choices',solution:'Pilot WhatsApp ordering and manual delivery coordination',uvp:'Aim to simplify meal ordering',differentiator:'Proposed local restaurant selection',risk:'Handoff delays'}
test('pitch context includes planned capabilities and confirmed audiences',()=>{
  assert.equal(selectKnowledge('pitch',k).planned,k.planned.value)
  assert.match(promptFor('pitch',c,Object.keys(good),1,k),/buyer pain/)
})
test('pitch rejects internal tasks, founder limitations and missing buyers',()=>{
  const bad = {...good,oneLiner:'Test manual delivery with local restaurants',problem:k.existing.value,uvp:'Immediate kitchen capacity and handoff time validation'}
  assert.ok(check('pitch',[bad],c,k).errors.length >= 3)
})
test('pitch permits proposed capabilities but rejects unsupported guarantees and credentials',()=>{
  assert.deepEqual(check('pitch',[good],c,k).errors,[])
  assert.ok(check('pitch',[{...good,uvp:'Ensures accurate delivery timing'}],c,k).errors.length)
  assert.ok(check('pitch',[{...good,solution:'Order from certified chefs'}],c,k).errors.length)
  assert.ok(check('pitch',[{...good,solution:'Download our app'}],c,k).errors.length)
})
test('market accepts an individual confirmed segment',()=>{
  assert.deepEqual(check('market',[{audience:'College students',need:'Hypothesis: convenient meals'}],c,k).errors,[])
  assert.ok(check('market',[{audience:'Busy parents',need:'Convenience'}],c,k).errors.length)
})

test('app-free buyer benefit is not an app download claim',()=>{
  assert.deepEqual(check('pitch',[{...good,uvp:'Order meals without downloading an app'}],c,k).errors,[])
  assert.deepEqual(check('pitch',[{...good,uvp:'No need to download an app'}],c,k).errors,[])
  assert.match(check('pitch',[{...good,uvp:'No need to download an app',solution:'Download our app'}],c,k).errors.join(' '),/app download.*solution/)
  assert.match(check('pitch',[{...good,solution:'Order from certified chefs'}],c,k).errors.join(' '),/credential.*solution/)
})

test('live pitch regression rejects absolute promises and unverified buyer pain',()=>{
  const row = {...good,problem:'Unverified food delivery services lead to inconsistent quality and safety',uvp:'Guaranteed fresh food with no delivery delays'}
  const {errors} = check('pitch',[row],c,k)
  assert.ok(errors.some(e=>e.includes('guarantees in uvp')))
  assert.ok(errors.some(e=>e.includes('hypothesis')))
  assert.deepEqual(check('pitch',[{...good,uvp:'Aim to reduce delivery delays'}],c,k).errors,[])
})
test('founder deadline is not an operational risk deadline',()=>{
  const timed = businessContext('I want to start a food delivery business in Vijayawada with ₹2 lakh and launch a profitable business within six months.')
  assert.ok(timed.time)
  assert.ok(check('pitch',[{...good,risk:'Restaurants cannot handle manual orders within six months'}],timed,k).errors.some(e=>e.includes('objective deadline')))
})
test('service venture also rejects unsupported absolute buyer promises',()=>{
  const solar = businessContext('I want to start a solar panel installation business in Hyderabad with ₹5 lakh.')
  const facts = fromBrief('solar',solar.fields,1,'2026-12-14')
  const row = {oneLiner:'Proposed solar installation service',problem:'Potential difficulty comparing installation options',solution:'Offer installation consultations',uvp:'Guaranteed savings',differentiator:'Local service',risk:'Supplier availability'}
  assert.ok(check('pitch',[row],solar,facts).errors.some(e=>e.includes('guarantees in uvp')))
  assert.deepEqual(check('pitch',[{...row,uvp:'Help compare installation options'}],solar,facts).errors,[])
})

test('individual confirmed customer does not trigger combined audience warning',()=>{
  const context = {...c,fields:{...c.fields,customers:k.customers.value}}
  assert.deepEqual(check('market',[{audience:'College students',need:'Hypothesis: convenient meals'}],context,k).warnings,[])
})
test('unestablished verification and fee claims are rejected',()=>{
  assert.match(check('pitch',[{...good,uvp:'Verified local food delivery without app fees'}],c,k).errors.join(' '),/verification.*fee/)
})
test('website receives proposed ordering context',()=>{
  assert.equal(selectKnowledge('website',k).planned,k.planned.value)
  assert.equal(selectKnowledge('website',k).capital,undefined)
})
