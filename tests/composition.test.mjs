import test from 'node:test'
import assert from 'node:assert/strict'
import { composition } from '../src/lib/composition.ts'
import { creationFiles } from '../src/lib/creation.ts'
import { validateEntry } from '../src/lib/work.ts'
import { designPreferences } from '../server/design.ts'

const data={name:'Project',headline:'Home',description:'Draft',theme:'Paper',order:'Intro first',layout:'Website',
  items:'A\nB',cta:'Explore',about:'Local',contact:'',accent:'#454545'}
const block={id:'item',page:'about',kind:'FAQ',title:'Before <script>',body:'A & B',surface:'Tint',
  align:'Center',locked:true,position:'Before'}
const project={version:1,font:'Technical',spacing:'Compact',blocks:[block]}
const components=JSON.stringify(project)

test('nested pages export, escape navigation and reject cycles and unsafe image schemes',()=>{
  const page='page123456abcdef'
  const grid={...block,id:'root',page,kind:'Grid',columns:[3,2,1]}
  const child={...block,page,parent:'root'}
  const make=blocks=>JSON.stringify({...project,pages:{[page]:'A < B'},blocks})
  const pages=creationFiles({...data,components:make([grid,child])})
  assert.match(pages['index.html'],/A &lt; B/)
  assert.match(pages[page+'.html'],/--w:3;--m:2;--s:1"><section/)
  assert.throws(()=>composition(make([{...grid,parent:'root'}])))
  assert.throws(()=>composition(make([{...grid,images:['javascript:alert(1)']}])))
  assert.throws(()=>composition(make([child])))
})

test('existing designs need no migration and new page layers render identically in preview and export',()=>{
  assert.equal(composition(data.components).blocks.length,0)
  const valid=validateEntry('creation',{...data,components},[],'')
  const files=creationFiles(valid)
  const preview=creationFiles(valid,true)['index.html']
  for(const html of [files['about.html'],preview]){
    assert.ok(html.includes('<summary>Before &lt;script&gt;</summary><p>A &amp; B</p>'))
    assert.ok(html.indexOf('<details>')<html.indexOf('<h1>About'))
    assert.ok(html.includes('ui-monospace'))
    assert.ok(!html.includes('data-edit="item"'))
  }
  assert.ok(!files['index.html'].includes('Before &lt;script&gt;'))
  assert.equal(designPreferences(valid,{accent:'#ffff00'}).components,components)
  assert.ok(creationFiles(valid,true,'about')['index.html'].includes('data-edit="item"'))
})

test('components fail closed on malformed JSON, duplicate identifiers, unsafe CSS and unknown commands',()=>{
  for(const value of ['{',null,{...project,version:2},{...project,blocks:[block,block]},
    {...project,font:'constructor'},...[
      {page:'__proto__'},{id:'" onclick="'},{body:'x'.repeat(701)},{kind:'script'},
      {command:'bad'},{align:'url(x)'},{locked:1}
    ].map(patch=>({...project,blocks:[{...block,...patch}]}))]){
    const components=JSON.stringify(value)
    assert.throws(()=>validateEntry('creation',{...data,components},[],''))
    assert.throws(()=>designPreferences(data,{components}))
    assert.throws(()=>creationFiles({...data,components}))
  }
})
