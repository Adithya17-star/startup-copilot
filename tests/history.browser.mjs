import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createApp} from '../server/app.ts'
import {repository} from '../server/ventures.ts'
import {fixture} from './brain.fixture.mjs'

test('Time Machine, memory, alternatives, interview, recommendations and grounded Cofounder',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'time-machine-')),file=join(dir,'demo.sqlite')
  const store=repository(file),v=fixture(store)
  store.close()
  const mock={health:async()=>true,models:async()=>[{name:'fixture'}],generate:async()=>({text:JSON.stringify({items:[
    {topic:'constraints',quote:'We have no delivery fleet.',kind:'statement'},
    {topic:'customers',quote:'office workers',kind:'assumption'}
  ]}),usage:{}})}
  let app=await createApp(mock,true,file)
  const browser=await chromium.launch({channel:'chrome'})
  t.after(async()=>{await browser.close();await app.close();rmSync(dir,{force:true,recursive:true})})
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1600,height:1110}})
  const host='127.0.0.1:8787',errors=[]
  page.setDefaultTimeout(10000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(url.host!==host)return route.abort()
    const res=await app.inject({method:req.method(),url:url.pathname,headers:{...req.headers(),host},payload:req.postData()??undefined})
    await route.fulfill({status:res.statusCode,contentType:res.headers['content-type'],body:res.rawPayload})
  })
  await page.addInitScript(id=>globalThis.localStorage.setItem('startup-copilot.active',id),v.id)
  const read=async()=> (await app.inject({url:'/api/ventures/'+v.id,headers:{host}})).json()
  const button=name=>page.getByRole('button',{name,exact:true}).first()
  const click=name=>button(name).click()
  const brain=page.locator('.brain')
  const view=name=>brain.getByRole('button',{name,exact:true}).first().click()
  async function start(){
    await page.goto('http://'+host+'/startup-copilot/')
    await page.getByText(v.name,{exact:true}).first().waitFor()
    await click('Build');await click('Business Knowledge');await click('Open Venture Brain')
    await brain.waitFor()
  }
  async function shot(name,el=brain){
    await el.evaluate(n=>n.scrollIntoView({block:'start'}))
    if(process.env.GENESIS_SHOTS)await page.screenshot({path:join(process.env.GENESIS_SHOTS,name+'.png')})
  }
  await start()
  await view('Timeline')
  await page.getByText('Restaurant commission',{exact:false}).first().waitFor()
  await brain.locator('.diff-list article').first().waitFor()
  await shot('TimeMachine')
  await page.getByLabel('Earlier snapshot').selectOption('1')
  await page.getByLabel('Comparison snapshot').selectOption('2')
  await brain.locator('.diff-list').getByText(/Operating model/).waitFor()
  await view('Alternatives')
  const populate=async()=>{
    await view('Compare funding, timing and revenue')
    await page.getByLabel(/Alternative · Available/).fill('₹1 lakh')
    await page.getByLabel(/Alternative · Time/).fill('Three months')
    await page.getByLabel(/Alternative · Revenue/).fill('Monthly subscription')
  }
  await populate()
  await brain.getByText(/uses Commission terms/).waitFor()
  await shot('Alternative')
  await view('Discard draft')
  assert.deepEqual(await read(),JSON.parse(JSON.stringify(v)))
  await populate()
  await page.getByLabel('Alternative name').fill('Lean subscription pilot')
  await view('Save alternative')
  await page.getByText(/baseline knowledge unchanged/).waitFor()
  assert.deepEqual((await read()).knowledge,v.knowledge)
  await app.close();app=await createApp(mock,true,file)
  await start();await view('Alternatives')
  await page.getByLabel('Saved alternatives').selectOption({index:1})
  await brain.getByRole('checkbox',{name:'₹1 lakh'}).check()
  await brain.getByRole('checkbox',{name:'Three months'}).check()
  await page.getByLabel('Promotion reason').fill('Test a smaller launch')
  await shot('Promotion')
  await view('Approve selected changes')
  await page.getByText('New knowledge revision saved').waitFor()
  assert.equal((await read()).knowledge.revenue.value,'Restaurant commission')
  await view('Timeline')
  await brain.getByText(/Restore selected decisions/).click()
  await brain.getByRole('checkbox',{name:/Available capital/}).check()
  await page.getByLabel('Restoration reason').fill('Restore the starting limit')
  await shot('Restoration',brain.locator('details').filter({hasText:'Restoration reason'}).last())
  await view('Approve restoration')
  await page.getByText('New knowledge revision saved').waitFor()
  const saved=await read()
  assert.equal(saved.revision,5)
  assert.equal(saved.knowledge.capital.value,'₹2 lakh')
  assert.equal(saved.knowledge.deadline.value,'Three months')
  await view('Memory')
  await page.getByLabel('Memory note').fill('Prefer a small pilot before signing long contracts.')
  await view('Save memory')
  await view('Correct')
  await shot('Memory')
  await view('Clear')
  await view('Recommendations')
  await brain.getByText('Plan this activity').first().click()
  await page.getByLabel('Activity owner').first().fill('Founder')
  await brain.locator('input[type=date]').first().fill('2099-05-10')
  await shot('Recommendations')
  await view('Approve activity in Execution Center')
  await page.getByText(/Activity approved/).waitFor()
  assert.equal((await read()).workspace.version,saved.workspace.version+1)
  await view('Interview')
  await page.getByLabel('Founder statement').fill('We have no delivery fleet. Our customers are office workers.')
  await view('Extract with local AI')
  await brain.getByText(/AI suggestions · compare/).waitFor()
  await brain.getByRole('checkbox').first().check()
  await brain.getByRole('checkbox',{name:/Potential customers · assumption/}).check()
  await shot('InterviewAI')
  await view('Review selected suggestions')
  await brain.getByLabel(/Assumptions to test · Previous/).waitFor()
  assert.equal(await brain.getByLabel(/Potential customers · Previous/).count(),0)
  await view('Cancel changes')
  assert.equal((await read()).revision,5)
  for(const width of [768,390,320]){
    await page.setViewportSize({width,height:865})
    for(const tab of ['Timeline','Memory','Recommendations','Alternatives']){
      await view(tab)
      if(tab==='Timeline')await brain.locator('.diff-list').waitFor()
      if(tab==='Alternatives')await page.getByLabel('Saved alternatives').selectOption({index:1})
      assert.ok(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1),tab+' '+width)
      if(width===390&&tab==='Alternatives')await shot('MobileAlternative')
    }
  }
  await page.setViewportSize({width:1600,height:1050})
  await click('AI Cofounder')
  await page.getByLabel('Ask the Cofounder').fill('Why did I choose my current business model?')
  await click('Check business memory')
  await page.locator('.recall').getByText(/Test partner funding/).waitFor()
  await shot('Cofounder',page.locator('.lab').filter({hasText:'Check business memory'}).last())
  assert.deepEqual(errors,[])
})
