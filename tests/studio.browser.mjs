import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createApp } from '../server/app.ts'

test('Production founder studio', {timeout: 60000}, async t => {
  const requests = []
  const app = await createApp({
    health: async () => true,
    models: async () => [{ name:'mock-local' }],
    capabilities: async () => ({ structured:true, streaming:false, thinking:false }),
    generate({signal}) {
      return new Promise((resolve,reject) => {
        requests.push(() => resolve({ usage:{outputTokens:65}, text:JSON.stringify({ suggestions:[{
          feature:'Preorder form', benefit:'Plan delivery time', revenueStream:'Delivery fee',
          pricingExperiment:'Test willingness to pay', kpi:'Reorders',
        }] }) }))
        signal.addEventListener('abort', () => reject(new Error('cancelled')), { once:true })
      })
    },
  }, true)
  t.after(() => app.close())
  const url = 'http://127.0.0.1:8787'
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const button = name => page.getByRole('button',{name,exact:true})
  const click = name => button(name).click()
  const sections = page.getByRole('navigation',{name:'Business sections'})
  const sizes = [[390,844],[820,1180],[1440,900]]
  // Keep the mock in process so tests never contact an existing local server.
  await page.route('http://127.0.0.1:8787/**',async route=>{
    const req=route.request()
    const res=await app.inject({method:req.method(),url:new URL(req.url()).pathname,
      headers:{...req.headers(),host:'127.0.0.1:8787'},payload:req.postData()??undefined})
    await route.fulfill({status:res.statusCode,contentType:res.headers['content-type'],body:res.rawPayload})
  })
  await page.goto(url+'/startup-copilot/')
  await t.test('Five distinct actions fit phone, tablet and desktop', async () => {
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      const actions = page.locator('.slab')
      assert.equal(await actions.count(),5)
      let y = -1
      for (const action of await actions.all()) {
        await action.click({trial:true})
        const box = await action.boundingBox()
        assert.ok(box.y > y && box.x >= 0 && box.x + box.width <= width)
        y = box.y + box.height/2
      }
    }
  })
  await t.test('Desktop command stays inside short browser viewports', async () => {
    for (const [width,height] of [[1366,620],[1536,720],[1920,900],[1440,900]]) {
      await page.setViewportSize({width,height})
      const bar = await page.locator('.command').boundingBox()
      const stack = await page.locator('.stack').boundingBox()
      assert.ok(bar.y + bar.height <= height - 8 && bar.y > stack.y + stack.height)
    }
  })
  await t.test('New idea and section navigation preserve unsaved brief edits', async () => {
    await page.locator('.slab').first().click()
    await click('Food delivery')
    await click('Open workspace')
    await sections.waitFor()
    await click('Business brief')
    const field = page.getByPlaceholder('Unknown').first()
    await field.fill('Draft name')
    await click('Back to Studio')
    await click('Business brief')
    assert.equal(await field.inputValue(),'Draft name')
    await click('Build')
  })
  await t.test('Generation survives Studio navigation and cancellation keeps the previous result', async () => {
    await click('Generate Product')
    await t.waitFor(() => requests.length === 1,{timeout:3000})
    await click('Back to Studio')
    assert.ok(await button('Cancel generation').isVisible())
    requests[0]()
    await button('Cancel generation').waitFor({state:'hidden'})
    await click('Build')
    const result = page.getByRole('heading',{name:/Preorder form.*MVP/})
    await result.waitFor()
    await click('Regenerate Product')
    await t.waitFor(() => requests.length === 2,{timeout:3000})
    await click('Cancel generation')
    await button('Cancel generation').waitFor({state:'hidden'})
    assert.ok(await result.isVisible())
  })
  await t.test('Command routing, all eight modules, preview isolation and export', async () => {
    await click('Back to Studio')
    const input = page.getByLabel('Founder command')
    await input.fill('open financials')
    await input.press('Enter')
    await page.getByRole('heading',{name:'Financials',exact:true}).waitFor()
    await page.keyboard.press('Control+k')
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    const links = sections.getByRole('button')
    assert.equal(await links.count(),9)
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      for (const link of await links.all()) {
        await link.click()
        assert.equal(await link.getAttribute('aria-current'),'page')
        assert.ok(await page.locator('html').evaluate(el => el.scrollWidth) <= width,await link.innerText())
      }
    }
    assert.equal(await page.locator('iframe').getAttribute('sandbox'),'')
    const download = page.waitForEvent('download')
    await click('Download HTML')
    assert.match((await download).suggestedFilename(),/\.html$/)
    assert.deepEqual(errors,[])
  })
  await t.test('Refresh restores the active venture, applied brief and earlier successful draft', async () => {
    await click('Business brief')
    await page.route('**/api/ventures/*/brief', route => route.fulfill({
      status:503, json:{error:'storage_error'},
    }), {times:1})
    await click('Apply brief')
    await page.getByText(/Save not confirmed/).waitFor()
    assert.equal(await page.getByPlaceholder('Unknown').first().inputValue(),'Draft name')
    await click('Apply brief')
    await page.getByText(/Saved\. Review/).waitFor()
    await page.reload()
    await page.getByText('Draft name',{exact:true}).first().waitFor()
    await click('Build')
    await page.getByRole('heading',{name:/Preorder form.*MVP/}).waitFor()
    await page.getByText(/Earlier brief/).waitFor()
    await click('Back to Studio')
    await page.locator('.slab').first().click()
    await page.locator('#idea').fill('A ceramics workshop in Pune')
    await click('Open updated idea')
    await sections.waitFor()
    await click('Build')
    assert.ok(await button('Generate Product').isVisible())
    await page.keyboard.press('Control+k')
    await page.getByRole('button',{name:/Draft name ·/}).click()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    await click('Build')
    await page.getByRole('heading',{name:/Preorder form.*MVP/}).waitFor()
    assert.deepEqual(errors,[])
  })
})
