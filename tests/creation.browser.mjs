// Explicit opt-in only. This script contacts local Ollama and never opens a personal database.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createApp } from '../server/app.ts'
import { ollama } from '../server/ollama.ts'

if(!process.argv.includes('--live')) throw Error('Run explicitly with --live for local inference.')
const provider=ollama()
const generate=provider.generate
provider.generate=async o=>{
  assert.equal(o.model,'qwen3:4b')
  const result=await generate(o)
  console.log(o.schema.required,result.usage,result.text)
  return result
}
const app=await createApp(provider,true,':memory:')
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  page.setDefaultTimeout(8000)
  await page.addInitScript(()=>globalThis.localStorage.setItem('startup-copilot.local-ai',JSON.stringify({model:'qwen3:4b',mode:'Balanced',timeout:120})))
  await page.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url())
    if(url.origin!=='http://127.0.0.1:8787') return route.abort()
    const res=await app.inject({method:req.method(),url:url.pathname,headers:{...req.headers(),host:url.host},payload:req.postData()??undefined})
    if(res.statusCode>=400) console.log(url.pathname,res.body.slice(0,400))
    await route.fulfill({status:res.statusCode,contentType:res.headers['content-type'],body:res.rawPayload})
  })
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await page.goto('http://127.0.0.1:8787/startup-copilot/')
  await page.locator('.slab').first().click()
  await page.locator('#idea').fill('BiteRoute is a proposed food delivery business in Vijayawada partnering with local restaurants.')
  await click('Open workspace')
  await click('Creation Studio')
  await click('New Project')
  await page.getByPlaceholder(/Describe the audience/).fill('Design a BiteRoute food delivery website for Vijayawada with a bold headline, restaurant discovery, 30-minute delivery, 24/7 support, order tracking, a strong CTA and About section.')
  const started=Date.now()
  await click('Generate with Ollama')
  await page.locator('.lab [role=status],.lab [role=alert]').filter({hasText:/./}).filter({hasNotText:'Working'}).first().waitFor({timeout:135000})
  console.log('Elapsed',Date.now()-started)
  assert.equal(await page.locator('.lab [role=status]').textContent(),'Generated version saved')
  await click('Hero')
  const title=page.getByRole('textbox',{name:'Headline',exact:true})
  const before=await title.inputValue()
  await title.fill('Explore BiteRoute in Vijayawada')
  await click('Undo')
  assert.equal(await title.inputValue(),before)
  await click('Redo')
  await click('Save version')
  await click('Open editor')
  await click('Hero')
  assert.equal(await title.inputValue(),'Explore BiteRoute in Vijayawada')
  for(const [width,height,mode] of [[1366,680,'Desktop · 1200'],[820,1080,'Tablet · 768'],[375,812,'Phone · 375']]){
    await page.setViewportSize({width,height})
    await click(mode)
    await click('Full screen')
    const dialog=page.locator('dialog.preview-dialog')
    const frame=dialog.frameLocator('iframe')
    const explore=frame.locator('nav').getByRole('link',{name:'Explore',exact:true})
    await frame.locator('main#about[hidden]').waitFor({state:'attached'})
    // Wait for the iframe to settle after dialog focus and ResizeObserver layout.
    await explore.evaluate(el=>new Promise(resolve=>el.ownerDocument.defaultView.requestAnimationFrame(()=>
      el.ownerDocument.defaultView.requestAnimationFrame(()=>resolve(true)))))
    console.log('Explore',width,await explore.boundingBox())
    await explore.click()
    await frame.locator('#offer').waitFor()
    assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await click('Close preview')
    assert.ok(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1))
    console.log('Verified',width)
  }
  const download=page.waitForEvent('download')
  await click('Export source ZIP')
  assert.equal((await download).suggestedFilename(),'venture-source.zip')
  console.log('BiteRoute passed')
} finally {await browser.close();await app.close()}
