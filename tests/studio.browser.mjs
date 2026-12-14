import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createApp } from '../server/app.ts'

test('Production founder studio', {timeout: 100000}, async t => {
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
    await click('Manage ventures')
    await page.getByText(/Last run · Product · running/).waitFor()
    assert.ok(await button('Open').isDisabled())
    assert.ok(await button('Archive').isDisabled())
    requests[0]()
    await button('Cancel generation').waitFor({state:'hidden'})
    await page.getByText(/Last run · Product · completed/).waitFor()
    assert.ok(await button('Open').isEnabled())
    await click('Close')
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
    assert.equal(await links.count(),10)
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
  await t.test('Manage, search, switch and protect unsaved edits on mobile', async () => {
    await page.setViewportSize({width:390,height:844})
    await click('Startup Copilot home')
    await click('Manage ventures')
    await click('New venture')
    await page.locator('#idea').fill('Community language classes in Mumbai')
    await click('Open workspace')
    await sections.waitFor()
    await click('Startup Copilot home')
    await click('Manage ventures')
    const current = page.getByRole('article').filter({hasText:'Current'})
    await current.getByRole('button',{name:'Rename'}).click()
    await page.getByLabel('Venture name').fill('Mumbai Languages')
    await click('Save name')
    await page.getByText('Venture renamed.').waitFor()
    await page.reload()
    await page.getByText('Mumbai Languages',{exact:true}).first().waitFor()
    await click('Business brief')
    const field = page.getByPlaceholder('Unknown').first()
    await field.fill('Keep this draft')
    await click('Startup Copilot home')
    await click('Manage ventures')
    const search = page.getByLabel('Search ventures')
    await search.fill('draft name')
    const dismissed = page.waitForEvent('dialog').then(d => d.dismiss())
    await click('Open')
    await dismissed
    await click('Close')
    await click('Business brief')
    assert.equal(await field.inputValue(),'Keep this draft')
    await click('Apply brief')
    await page.getByText(/Saved\. Review/).waitFor()
    await click('Startup Copilot home')
    await click('Manage ventures')
    await search.fill('draft name')
    await click('Open')
    await sections.waitFor()
    await click('Build')
    await page.getByRole('heading',{name:/Preorder form.*MVP/}).waitFor()
  })
  await t.test('Archive, restore, cancel deletion and explicitly confirm permanent deletion', async () => {
    await click('Startup Copilot home')
    await click('Manage ventures')
    await page.getByLabel('Search ventures').fill('Mumbai')
    await click('Archive')
    await page.getByText('Moved to archive.').waitFor()
    await click('Archived')
    await click('Restore')
    await page.getByText('Returned to active ventures.').waitFor()
    await click('Active')
    await click('Open')
    await sections.waitFor()
    await click('Startup Copilot home')
    await click('Manage ventures')
    await page.getByLabel('Search ventures').fill('Mumbai')
    await click('Archive')
    await page.getByText('Moved to archive.').waitFor()
    await click('Archived')
    await click('Delete')
    assert.ok(await button('Permanently delete').isDisabled())
    await click('Cancel')
    await click('Delete')
    await page.getByLabel('Type DELETE to confirm').fill('DELETE')
    await click('Permanently delete')
    await page.getByText('Venture permanently deleted.').waitFor()
    await page.reload()
    await click('Manage ventures')
    await page.getByRole('article',{name:'Draft name'}).waitFor()
    await click('Archived')
    await page.getByText('No archived ventures.').waitFor()
    assert.deepEqual(errors,[])
  })
})
