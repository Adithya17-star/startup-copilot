import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {creationFiles,packageSite} from '../src/lib/creation.ts'
import {starter} from '../src/lib/industries.ts'

export async function unpack(data){
  const files=creationFiles(data)
  const zip=await packageSite(files,path=>readFile('public/'+path))
  const buffer=Buffer.from(await zip.arrayBuffer()), entries=new Map()
  for(let i=0;buffer.readUInt32LE(i)===0x04034b50;){
    const start=i+30+buffer.readUInt16LE(i+26),end=start+buffer.readUInt32LE(i+18)
    entries.set('/'+buffer.toString('utf8',i+30,start),buffer.subarray(start,end))
    i=end
  }
  return entries
}

for(const mode of ['Extracted archive','Sandbox preview','Editor canvas'])test(mode+' journeys',async t=>{
  const exported=mode==='Extracted archive',editing=mode==='Editor canvas'
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  for(const i of [0,2,4,6,8])await t.test(starter(i).name,async sub=>{
    const data=starter(i),entries=await unpack(data)
    const host=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'})
    host.setDefaultTimeout(6500)
    const errors=[]
    host.on('pageerror',e=>errors.push(e.message))
    // Chrome can start eager srcdoc image requests before the iframe connects to the debugger.
    // Serve only the in-memory archive on an ephemeral loopback port.
    const server=createServer((req,res)=>{
      if(req.url==='/favicon.ico')return res.writeHead(204).end()
      const body=entries.get(req.url)
      if(!body){errors.push(req.url);return res.writeHead(404).end()}
      res.writeHead(200,{'Content-Type':req.url.endsWith('.webp')?'image/webp':'text/html; charset=utf-8'}).end(body)
    })
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
    sub.after(()=>server.close())
    const origin='http://127.0.0.1:'+server.address().port
    await host.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin===origin)return route.continue()
      errors.push(url.origin)
      return route.abort()
    })
    if(!exported)entries.set('/index.html',Buffer.from('<style>body{margin:0}iframe{width:100vw;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts"></iframe>'))
    await host.goto(origin+'/index.html')
    if(!exported)await host.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},creationFiles(data,true,editing?'home':undefined)['index.html'])
    const page=exported?host:host.frameLocator('iframe')
    await page.locator('#home').waitFor()
    const click=name=>page.getByRole('button',{name,exact:true}).first().click()
    const shot=async name=>{
      if(exported&&process.env.GENESIS_SHOTS)await host.screenshot({path:process.env.GENESIS_SHOTS+'/'+data.name+'-'+name+'.png'})
    }
    if(!editing)assert.equal(await page.locator('[data-edit],[contenteditable],.resize').count(),0)
    assert.equal(await page.locator('img:not([alt]),input:not(label input),select:not(label select)').count(),0)
    assert.equal(await page.getByRole('button',{name:'',exact:true}).count(),0)
    for(const width of [375,768,1440]){
      await host.setViewportSize({width,height:width===375?812:960})
      assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1),data.name+' overflow '+width)
      await page.locator('img').evaluateAll(els=>Promise.all(els.map(im=>{im.loading='eager';return im.decode()})))
      if(width!==768)await shot(width)
      if(i===0&&width===375){
        await click('Next kitchen')
        assert.ok(await page.locator('.kitchens').evaluate(el=>el.scrollLeft>0))
        await click('Previous kitchen')
        await click('Filters')
        await page.getByLabel('Vegetarian only').check()
        assert.equal(await page.locator('.dishes article:visible').count(),4)
        await page.getByLabel('Vegetarian only').uncheck()
        await click('Filters')
      }
    }
    if(i===0){
      const basket=await page.locator('[data-basket]').boundingBox()
      for(const button of await page.locator('[data-buy]').all()){
        const r=await button.boundingBox()
        assert.ok(basket.y+basket.height<=r.y||basket.x+basket.width<=r.x||r.x+r.width<=basket.x)
      }
    }
    await click(data.cta)
    if(i===0){
      await page.locator('[data-place]').first().click()
      await page.locator('[data-profile]').waitFor()
      await page.locator('[data-spice]').first().selectOption('Mild')
      await click('Add · ₹140.00')
      if(exported)await host.reload()
      await page.locator('[data-profile]').waitFor()
      assert.equal(await page.locator('.dishes article:visible').count(),2)
      assert.match(await page.locator('[data-basket]').textContent(),/Basket \(1\)/)
      await page.locator('[data-basket]').click()
      await click('Review message')
      await page.getByText(/WhatsApp draft.*Mild/).waitFor()
      await page.locator('[data-mode]').selectOption('App simulation')
      await click('Simulate checkout')
      for(let n=0;n<3;n++)await click('Advance simulation')
      await page.getByText('Simulation · Delivered').waitFor()
    }else if(i===2){
      await page.locator('[data-piece]').first().click()
      await page.locator('#drawer.detail[open]').waitFor()
      await click('Next →')
      await page.locator('#piece').getByText('Linen shirt').waitFor()
      await host.keyboard.press('Escape')
      await click('Save')
      await click('Quick view')
      await page.locator('#fit').selectOption('M')
      await page.locator('#shade').selectOption('Clay')
      await click('Add to bag')
      await page.getByText(/M \/ Clay/).waitFor()
      await click('Simulate checkout')
      await page.getByText(/Demo checkout complete/).waitFor()
    }else if(i===4){
      await page.locator('[data-specialty]').nth(1).click()
      await page.locator('#day').fill('2099-07-13')
      await click('11:30')
      await click('Review appointment')
      await click('Confirm simulation')
      await page.getByText(/Demo visit confirmed/).waitFor()
    }else if(i===6){
      await click('Start onboarding')
      for(const box of await page.locator('[data-task]').all())await box.check()
      await page.getByText(/Sample workspace ready/).waitFor()
    }else{
      await page.locator('#depart').fill('2099-08-01')
      await page.locator('#people').selectOption('2')
      await click('Toggle Island retreat')
      await click('Add day')
      await page.getByText(/₹10400/).waitFor()
      await click('Simulate booking')
      await page.getByText(/Simulated trip confirmed/).waitFor()
    }
    const confirmation=page.locator(['[data-note]','#receipt','#visitNote','#flowNote','#tripNote'][i/2])
    await confirmation.scrollIntoViewIfNeeded()
    await shot('complete')
    assert.deepEqual(errors,[])
    await host.close()
  })
})
