import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'

test('Pages runs at the repository subpath without server calls or private files', {timeout:120000},async t=>{
  const live=process.env.VERIFY_PUBLIC_SITE==='1'
  for(const file of readdirSync('build-pages',{recursive:true,withFileTypes:true})){
    if(!file.isFile())continue
    const path=join(file.parentPath,file.name).replaceAll('\\','/')
    assert.match(path,/^build-pages\/(?:sql-js-license\.txt|index\.html|assets\/[\w-]+\.(?:js|css|wasm)|studio\/\d+s?\.webp|\.vite\/manifest\.json)$/)
    if(!/\.(js|css|html)$/.test(file.name))continue
    const body=readFileSync(path,'utf8')
    assert.ok(!/(?:gsk_[a-zA-Z0-9]{25,}|ghp_[a-zA-Z0-9]{30,}|BEGIN PRIVATE KEY|api\.groq\.com|127\.0\.0\.1:11434|ventures\.sqlite)/.test(body),'Unexpected sensitive or server-only material in '+file.name)
  }
  let origin='https://adithya17-star.github.io'
  if(!live){
    const server=await preview({mode:'pages',configFile:false,base:'/startup-copilot/',build:{outDir:'build-pages'},
      preview:{host:'127.0.0.1',port:0,strictPort:true}})
    origin='http://127.0.0.1:'+server.httpServer.address().port
    t.after(()=>server.httpServer.close())
  }
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'})
  page.setDefaultTimeout(live?24000:8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])})
  await page.route('**/*',route=>{
    const u=new URL(route.request().url())
    if(['data:','blob:','about:'].includes(u.protocol))return route.continue()
    if(u.origin===origin&&u.pathname.startsWith('/startup-copilot/')&&!u.pathname.includes('/api/')&&route.request().method()==='GET')return route.continue()
    errors.push('Unexpected request to '+u.origin+u.pathname)
    return route.abort()
  })
  const button=name=>page.getByRole('button',{name,exact:true}).first()
  const click=name=>button(name).click()
  const shot=async name=>{
    await page.evaluate(()=>globalThis.document.fonts.ready)
    if(process.env.GENESIS_SHOTS)await page.screenshot({path:join(process.env.GENESIS_SHOTS,name+'.png')})
  }
  async function library(){
    await click('Manage ventures')
    await page.getByRole('article',{name:/BiteRoute/}).waitFor()
  }
  try{
    await page.goto(origin+'/startup-copilot/',{waitUntil:'domcontentloaded'})
    await page.getByText('Public Demo',{exact:true}).first().waitFor()
    const release=await page.locator('script[type=module]').first().getAttribute('src')
    assert.ok(readFileSync('build-pages/index.html','utf8').includes(release),'Live bundle differs from verified build')
    console.log('Verified entry',release)
    await page.evaluate(()=>globalThis.localStorage.setItem('unrelated-demo-test','keep'))
    await shot('Pages-Home')
    await library()
    await page.getByRole('article',{name:/BiteRoute/}).getByRole('button',{name:'Open',exact:true}).click()
    await click('Generate all eight')
    await page.getByText(/8 of 8 updated/).first().waitFor()
    await click('Business Knowledge')
    await click('Open Venture Brain')
    const brain=page.locator('.brain')
    const tab=name=>brain.getByRole('button',{name,exact:true}).first().click()
    await tab('Timeline')
    await brain.locator('.diff-list article').first().waitFor()
    await shot('Pages-History')
    await tab('Alternatives')
    await page.getByLabel('Saved alternatives').selectOption({index:1})
    await brain.getByRole('checkbox',{name:'Three months'}).check()
    await page.getByLabel('Promotion reason').fill('Test a shorter fictional pilot')
    await tab('Approve selected changes')
    await page.getByText('New knowledge revision saved').waitFor()
    await click('Creation Studio')
    await click('Open editor')
    await page.locator('iframe').first().waitFor()
    const download=page.waitForEvent('download')
    await click('Export source ZIP')
    const zip=await download
    assert.equal(zip.suggestedFilename(),'venture-source.zip')
    assert.ok(readFileSync(await zip.path()).length>10000)
    await click('Close editor')
    await click('AI Cofounder')
    await page.getByLabel('Ask the Cofounder').fill('Why did I choose my current business model?')
    await click('Check business memory')
    await page.locator('.recall').getByText(/Test partner funding/).waitFor()
    await click('Startup Copilot home')
    await library()
    await click('New venture')
    await page.locator('#idea').fill('Fictional ceramic classes in Pune')
    await click('Open workspace')
    await button('Business Knowledge').waitFor()
    await page.reload()
    await page.getByText(/ceramic classes/i).first().waitFor()
    await page.setViewportSize({width:390,height:844})
    await shot('Pages-Mobile')
    assert.ok(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1))
    await click('Public demo settings')
    page.once('dialog',d=>d.accept())
    await click('Reset demo data')
    await page.waitForFunction(()=>!globalThis.localStorage.getItem('startup-copilot.pages.active'))
    await page.waitForLoadState('domcontentloaded')
    await library()
    assert.equal(await page.getByRole('dialog').getByRole('article').count(),2)
    assert.equal(await page.evaluate(()=>globalThis.localStorage.getItem('unrelated-demo-test')),'keep')
    assert.deepEqual(errors,[])
  }catch(error){
    console.log('Browser diagnostics',errors,(await page.locator('body').innerText()).slice(-500))
    throw error
  }
})
