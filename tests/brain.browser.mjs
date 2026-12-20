import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright-core'
import {createApp} from '../server/app.ts'
import {repository} from '../server/ventures.ts'
import {fixture} from './brain.fixture.mjs'

test('Venture Brain works without AI and preserves changes across restarts',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'brain-')),path=join(dir,'isolated.sqlite')
  const store=repository(path),v=fixture(store)
  store.close()
  const boot=()=>createApp({health:async()=>false},true,path)
  let app=await boot()
  const browser=await chromium.launch({channel:'chrome'})
  t.after(async()=>{await browser.close();await app.close();rmSync(dir,{force:true,recursive:true})})
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1600,height:1050}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  page.setDefaultTimeout(8000)
  const host='127.0.0.1:8787'
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.host!==host)return route.abort()
    const res=await app.inject({method:req.method(),url:url.pathname,headers:{...req.headers(),host},payload:req.postData()??undefined})
    await route.fulfill({status:res.statusCode,contentType:res.headers['content-type'],body:res.rawPayload})
  })
  const read=async()=> (await app.inject({url:'/api/ventures/'+v.id,headers:{host}})).json()
  await page.addInitScript(id=>globalThis.localStorage.setItem('startup-copilot.active',id),v.id)
  const click=async name=>{
    const within=page.locator('.brain').getByRole('button',{name,exact:true})
    return (await within.count()?within:page.getByRole('button',{name,exact:true})).first().click()
  }
  async function start(){
    await page.goto('http://'+host+'/startup-copilot/')
    await page.getByText(v.name,{exact:true}).first().waitFor()
    await click('Build')
    await click('Business Knowledge')
    await click('Open Venture Brain')
    await page.locator('.brain').waitFor()
  }
  async function shot(name){
    await page.locator('.brain').evaluate(el=>el.scrollIntoView({block:'start'}))
    if(process.env.GENESIS_SHOTS)await page.screenshot({path:join(process.env.GENESIS_SHOTS,name+'.png')})
  }
  await start()
  await shot('Overview')
  await click('Graph')
  const box=await page.locator('.brain-map').boundingBox()
  assert.ok(box.height>390&&box.width>500,'Map must be readable')
  await shot('Graph')
  await click('Zoom in')
  await click('Fit')
  await page.getByLabel('Search entities').fill('Available capital')
  const capital=page.getByRole('button',{name:'Inspect Available capital (INR)'})
  await capital.focus()
  await page.keyboard.press('Enter')
  await page.locator('.brain-inspect').getByText('₹2 lakh',{exact:true}).waitFor()
  await shot('Inspector')
  await click('Preview a change')
  await page.getByLabel('Founder statement').fill('₹1 lakh')
  await click('Preview impact')
  await page.getByText('Commission pilot',{exact:true}).waitFor()
  await shot('Impact')
  await click('Cancel changes')
  assert.deepEqual(await read(),JSON.parse(JSON.stringify(v)))
  await click('Evidence')
  await page.getByText(/contradicts →/).waitFor()
  await shot('Evidence')
  await click('Timeline')
  await shot('Timeline')
  await click('Interview')
  await shot('Interview')
  const select=page.getByLabel('Decision topic')
  const first=await select.inputValue()
  await click('Skip for later')
  await page.getByText('Question saved for later').waitFor()
  assert.notEqual(await select.inputValue(),first)
  await select.selectOption('financialLimits')
  await page.getByLabel('Founder statement').fill('I have ₹2 lakh but want to keep ₹50,000 as emergency working capital.')
  await click('Preview impact')
  await page.getByText(/Potentially allocatable · ₹1,50,000/).waitFor()
  await page.getByLabel('Reason for decision').fill('Protect emergency cash')
  await click('Approve decision')
  await page.getByText('Decision saved').waitFor()
  await app.close()
  app=await boot()
  await start()
  const saved=await read()
  assert.equal(saved.knowledge.financialLimits.value,'Reserved capital · ₹50,000')
  assert.equal(saved.memory.events.at(-1).note.reason,'Protect emergency cash')
  await click('Risks & reviews')
  await click('Approve as current')
  await page.getByText(/Review recorded/).waitFor()
  await click('Overview')
  for(const width of [768,390,375,320]){
    await page.setViewportSize({width,height:844})
    if(width===390)await shot('Mobile')
    for(const tab of ['Overview','Graph','Evidence','Timeline','Interview','Risks & reviews']){
      await click(tab)
      assert.ok(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1),tab+' '+width)
    }
    await click('Overview')
  }
  assert.deepEqual(errors,[])
})
