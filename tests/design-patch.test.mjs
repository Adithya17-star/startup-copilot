import test from 'node:test'
import assert from 'node:assert/strict'
import {createApp} from '../server/app.ts'
import {applyPlan,journeyPlan,localPlan,parsePlan} from '../src/lib/designPatch.ts'
import {starter} from '../src/lib/industries.ts'
import {composition} from '../src/lib/composition.ts'
import {creationFiles} from '../src/lib/creation.ts'

test('legacy layout stays intact and layout proposals preserve every locked field',()=>{
  const site=starter(0),project=composition(site.components)
  delete project.direction
  project.blocks[0].locked=true
  const before=JSON.stringify(project)
  assert.match(creationFiles({...site,components:before})['index.html'],/class="feature"/)
  const plan=localPlan('Keep colors, switch to editorial layout and move basket to drawer',project)
  const after=applyPlan(project,plan,'test')
  assert.equal(after.direction,'Editorial')
  assert.equal(after.drawer,true)
  assert.deepEqual(after.blocks,project.blocks)
  assert.equal(JSON.stringify(project),before)
  assert.throws(()=>applyPlan(project,[{key:'font',value:'<script>'}],'bad'))
  assert.throws(()=>parsePlan({direction:'Editorial',execute:true}))
})
test('local journey suggestions use the brief without copying private text into the site',()=>{
  const original=composition()
  const proposal=journeyPlan(original,'food delivery for confidential campus','')
  const result=applyPlan(original,proposal,'sample')
  assert.equal(result.industry,0)
  assert.equal(result.direction,'Marketplace')
  assert.equal(result.blocks[0].kind,'Food pilot')
  assert.doesNotMatch(JSON.stringify(result),/confidential/)
  assert.equal(original.blocks.length,0)
  assert.equal(journeyPlan(result,'','editorial layout')[0].value,'Editorial')
  assert.equal(journeyPlan(original,'software for enterprise buyers','')[1].value,'Studio')
})
test('design assistant only accepts bounded model choices and never writes venture data',async t=>{
  const draft={industry:'Keep',direction:'Dashboard',font:'Keep',mobile:'Early',spacing:'Keep',basket:'Keep',insert:'FAQ'}
  const app=await createApp({models:async()=>[{name:'fixture'}],generate:async()=>({text:JSON.stringify(draft),usage:{}})})
  t.after(()=>app.close())
  const headers={host:'127.0.0.1:8787'}
  const plan=()=>app.inject({method:'POST',headers,url:'/api/design-plan',payload:{question:'Make a dashboard',settings:{model:'fixture',mode:'Balanced',timeout:120}}})
  const res=await plan()
  assert.equal(res.statusCode,200)
  assert.deepEqual(res.json().changes.map(c=>c.key),['direction','mobile','insert'])
  draft.insert='<script>'
  assert.equal((await plan()).statusCode,422)
  assert.deepEqual((await app.inject({headers,url:'/api/ventures'})).json(),[])
})
