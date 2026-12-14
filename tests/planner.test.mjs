import { test } from 'node:test'
import assert from 'node:assert/strict'
import { businessContext } from '../src/lib/context.ts'
import { fromBrief } from '../src/lib/knowledge.ts'
import { groundedPlan } from '../src/lib/planner.ts'
for (const idea of ['I want to start a food delivery business in Vijayawada with ₹2 lakh.', 'I want to start a solar panel installation business in Hyderabad.', 'I want to build SaaS for accountants.', 'I want to start a retail shop.', 'Pottery']) {
  test('grounded plan: '+idea,()=>{
    const c=businessContext(idea), k=fromBrief('test',c.fields,1,'2026-12-14')
    k.revenue={...k.revenue,state:'confirmed',value:'Commission'}
    const p=groundedPlan(c,k)
    assert.equal(p.pitch.viabilityScore,null)
    assert.equal(p.market.metrics[0].value,'Unknown')
    assert.deepEqual(p.product.revenueStreams,['Commission'])
    assert.deepEqual(p.finance.revenueOptions,['Commission'])
    assert.equal(p.roadmap.phases.length,3)
    assert.equal(p.finance.projections.length,0)
    assert.equal(p.gtm.channels.length,2)
  })
}

import { run } from '../server/sections.ts'
const pilot = businessContext('I want to start a food delivery business in Vijayawada with ₹2 lakh.')
const facts = fromBrief('pilot',pilot.fields,1,'2026-12-14')
for (const [key,value] of Object.entries({customers:'Office workers and college students',planned:'WhatsApp ordering and manual delivery coordination',existing:'No existing delivery app or certified chefs'})) facts[key]={...facts[key],value,state:'confirmed'}
const settings={model:'mock',mode:'Balanced',timeout:120}
for (const section of ['pitch','website']) {
  test(section+' constrains public copy before inference and rejects changed locked text',async()=>{
    let calls=0
    const provider={generate:async req=>{
      calls++
      const fields=req.schema.properties.suggestions.items.properties
      assert.ok(fields.problem.enum?.length)
      assert.ok(fields.solution.enum?.length)
      const row=Object.fromEntries(Object.entries(fields).map(([key,field])=>[key,field.enum?.[0] ?? (key==='risk'?'Manual handoff delays':'Proposed direct ordering')]))
      if(calls===2) row.problem='Guaranteed verified local food delivery'
      return {text:JSON.stringify({suggestions:[row]}),usage:{}}
    }}
    const execute=()=>run(provider,settings,pilot,[section],new AbortController().signal,()=>{},false,facts)
    const valid=await execute()
    assert.equal(valid.diagnostics[section].reason,'completed')
    assert.ok(valid.results[section])
    const invalid=await execute()
    assert.equal(invalid.diagnostics[section].reason,'invalid_output')
    assert.equal(invalid.results[section],undefined)
  })
}
