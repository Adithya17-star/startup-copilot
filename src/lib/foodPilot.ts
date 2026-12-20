import {photo} from './directions.ts'
// Fictional fixtures are inserted only when the founder adds the menu component.
export const pilotMenu=`River Kitchen | Andhra | Tomato pappu rice | Veg | 140
River Kitchen | Andhra | Pepper chicken | Non-veg | 210
Tiffin Lane | South Indian | Pesarattu | Veg | 85
Tiffin Lane | South Indian | Ghee dosa | Veg | 95
Spice Yard | Biryani | Vegetable dum biryani | Veg | 180
Spice Yard | Biryani | Chicken biryani | Non-veg | 230`

export function dishes(body:string) {
  const rows=body.trim().split('\n')
  if(rows.length>12) return []
  const items=[]
  for(const line of rows) {
    const parts=line.split('|').map(v=>v.trim())
    if(parts.length!==5 || parts.some(v=>!v || v.length>60)) return []
    const [place,cuisine,name,diet,price]=parts
    if(!['Veg','Non-veg'].includes(diet) || !/^[1-9]\d{0,4}(\.\d{1,2})?$/.test(price)) return []
    items.push({place,cuisine,name,diet,paise:Math.round(Number(price)*100)})
  }
  return items
}

export function menuMarkup(id:string,body:string,esc:(s:string)=>string,modern=false) {
  const items=dishes(body)
  if(!items.length) return '<p>Finish the menu rows in the block editor to preview the cart.</p>'
  const options=[...new Set(items.map(i=>i.cuisine))].map(c=>'<option>'+esc(c)+'</option>').join('')
  const menu=dishes(pilotMenu)
  const picture=(name:string)=>{
    const index=menu.findIndex(row=>row.name===name)
    return index<0?'':photo(16+index,esc(name))
  }
  const places=[...new Set(items.map(row=>row.place))]
  const discovery=modern?`<div class="kitchen-nav" hidden><button aria-label="Previous kitchen" data-prev>←</button>Swipe kitchens<button aria-label="Next kitchen" data-next>→</button></div><div class="kitchens">${places.map((place,n)=>{
    const row=items.find(item=>item.place===place)!
    return '<button data-place="'+n+'">'+picture(row.name)+'<span>'+esc(place)+'<br>'+esc(row.cuisine)+'</span></button>'
  }).join('')}</div><div hidden data-profile><button data-back>← All kitchens</button><h2></h2><p>Demo restaurant menu · Manual dispatch</p></div>
  <button data-basket>Basket</button>`:''
  const cards=items.map(i=>`<article data-price="${i.paise}" data-veg="${i.diet==='Veg'}">
    ${modern?picture(i.name):''}<small>${esc(i.diet)} · <span>${esc(i.cuisine)}</span></small><h3>${esc(i.name)}</h3>
    <details><summary>${esc(i.place)}</summary><p>Fictional kitchen · ${esc(i.cuisine)} menu</p></details>
    ${modern?'<label>Spice <select data-spice><option>Regular</option><option>Mild</option><option>Hot</option></select></label>':''}
    <button type="button" data-buy>Add · ₹${(i.paise/100).toFixed(2)}</button></article>`).join('')
  return `<div class="pilot" data-pilot="${id}">
    <p>${modern?'Demo menus and prices · No messages or payments.':'Fictional Vijayawada pilot · All restaurants, dishes, prices and orders are demo data. No messages or payments.'}</p>
    <div class="filters"><label>Find a dish or kitchen<input type="search"></label>
    ${modern?'<button data-filters aria-expanded="false">Filters</button>':''}
    <label>Cuisine<select><option value="">All cuisines</option>${options}</select></label>
    <label>Max ₹<input type="number" min="0" step="1"></label>
    <label><input type="checkbox" data-veg-only> Vegetarian only</label></div>
    ${discovery}<div class="dishes">${cards}</div><p role="status" data-results></p>
    <aside>${modern?'<progress hidden max="4" value="0"></progress>':''}<h3>Your basket</h3><div data-lines></div>
    <label>Try coupon PILOT10 <input type="text" maxlength="12"></label>
    <p>Demo delivery ₹30 per basket. PILOT10 takes 10% off food.</p>
    <p data-total aria-live="polite"></p>
    <label>Order flow <select data-mode><option>WhatsApp pilot</option><option>App simulation</option></select></label>
    <button data-check>Review message</button> <button data-step hidden>Advance simulation</button>
    <p data-note role="status"></p></aside></div>`
}

export const pilotStyle=`
.pilot .filters,.pilot .dishes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:1rem;align-items:end;margin:1.4rem 0}
.pilot .dishes{align-items:stretch}
.pilot label{display:block;min-width:0}
.pilot input:not([type=checkbox]),.pilot select{width:100%;display:block;padding:.6rem 1rem}
.pilot input[type=checkbox]{width:1.2rem;height:1.2rem}
.pilot article{background:linear-gradient(135deg,#ed874322,transparent);border-top:4px solid #df8248}
.pilot summary{font-size:1rem;text-decoration:underline}
.pilot aside{border-block:1px solid #ae9576;padding:1rem 0}
.pilot [data-lines] div{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap}
.pilot [data-lines] span{flex:1 1 12rem}
.pilot [data-total]{font-weight:bold}
.pilot button[hidden],.pilot article[hidden]{display:none}
.pilot button:disabled{cursor:default;opacity:.65}
`

// Only this reviewed script runs in both the sandbox and independent HTML.
export const pilotScript=`
document.querySelectorAll('[data-pilot]').forEach(root=>{
  const find=s=>root.querySelector(s)
  const cards=Array.from(root.querySelectorAll('[data-price]'))
  const spice=i=>cards[i].querySelector('[data-spice]')
  const name=i=>cards[i].querySelector('h3').textContent+(spice(i)?' / '+spice(i).value:'')
  const basket=find('[data-basket]'),progress=find('progress')
  let restaurant=''
  if(basket){
    const toggle=find('[data-filters]')
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
    const aside=find('aside')
    let drawer
    if(document.body.classList.contains('cart-drawer')){
      drawer=document.createElement('dialog')
      const close=document.createElement('button')
      close.textContent='Close basket';close.onclick=()=>drawer.close()
      drawer.append(close,aside);root.append(drawer)
    }
    basket.onclick=()=>drawer?drawer.showModal():aside.scrollIntoView()
    const kitchens=find('.kitchens'), profile=find('[data-profile]')
    const nav=find('.kitchen-nav')
    const media=matchMedia('(max-width:760px)')
    const syncNav=()=>{nav.hidden=!media.matches||!!restaurant}
    media.addEventListener('change',syncNav)
    syncNav()
    for(const [selector,step] of [['[data-prev]',-1],['[data-next]',1]]){
      find(selector).onclick=()=>kitchens.scrollBy({left:step*(kitchens.firstElementChild.offsetWidth+12)})
    }
    const places=Array.from(new Set(cards.map(c=>c.querySelector('summary').textContent)))
    const route=(hash=location.hash)=>{
      const id=hash.match(/^#kitchen-([0-9]+)$/)
      restaurant=id?places[+id[1]]||'':''
      profile.hidden=!restaurant;kitchens.hidden=!!restaurant;syncNav()
      profile.querySelector('h2').textContent=restaurant
      search.value=cuisine.value=max.value='';veg.checked=false
      filter()
      if(restaurant)profile.scrollIntoView({block:'center'})
    }
    function visit(hash){
      if(location.protocol==='about:')route('#'+hash)
      else location.hash=hash
    }
    kitchens.querySelectorAll('button').forEach((b,n)=>b.onclick=()=>visit('kitchen-'+n))
    find('[data-back]').onclick=()=>visit('kitchens')
    window.addEventListener('hashchange',()=>route())
    if(location.hash)queueMicrotask(route)
  }
  const money=n=>'₹'+(n/100).toFixed(2)
  const search=find('[type=search]'), cuisine=find('select'), max=find('[type=number]'), veg=find('[data-veg-only]')
  const coupon=find('[type=text]'), check=find('[data-check]'), mode=find('[data-mode]'), next=find('[data-step]'), note=find('[data-note]')
  function filter(){
    let shown=0
    cards.forEach(card=>{
      card.hidden=!!(restaurant&&card.querySelector('summary').textContent!==restaurant)||!card.textContent.toLowerCase().includes(search.value.trim().toLowerCase()) ||
        !!(cuisine.value && cuisine.value!==card.querySelector('span').textContent) ||
        (veg.checked && card.dataset.veg!=='true') || !!(max.value && +card.dataset.price>Math.round(+max.value*100))
      if(!card.hidden) shown++
    })
    find('[data-results]').textContent=shown?shown+' dishes shown':'No dishes match these filters.'
  }
  ;[search,cuisine,max,veg].forEach(el=>el.oninput=filter)
  filter()
  const key='pilot:v1:'+location.pathname+':'+root.dataset.pilot
  const signature=JSON.stringify(cards.map(c=>[c.textContent,c.dataset.price]))
  let qty=cards.map(()=>0)
  try {
    const saved=JSON.parse(localStorage.getItem(key))
    if(saved && saved.signature===signature && Array.isArray(saved.qty) && saved.qty.length===qty.length &&
      saved.qty.every(n=>Number.isInteger(n)&&n>=0&&n<=99)) {qty=saved.qty;qty.forEach((_,i)=>{if(spice(i)&&[0,1,2].includes(saved.heat?.[i]))spice(i).selectedIndex=saved.heat[i]})}
  } catch { /* Opaque sandbox and private browsing use memory only. */ }
  function change(i,delta) {
    qty[i]=Math.min(99,Math.max(0,qty[i]+delta))
    try {localStorage.setItem(key,JSON.stringify({signature,qty,heat:qty.map((_,j)=>spice(j)?.selectedIndex)}))} catch {}
    draw()
  }
  function draw(){
    const list=find('[data-lines]')
    list.replaceChildren()
    let subtotal=0
    qty.forEach((n,i)=>{
      if(spice(i))spice(i).disabled=!!n
      cards[i].querySelector('button').disabled=n===99
      if(!n) return
      const line=document.createElement('div'),label=document.createElement('span')
      const amount=n*Number(cards[i].dataset.price)
      subtotal+=amount
      label.textContent=name(i)+' × '+n+' · '+money(amount)
      line.append(label)
      ;[-1,1].forEach(delta=>{
        const button=document.createElement('button')
        button.textContent=delta<0?'−':'+'
        button.disabled=n===99&&delta>0
        button.setAttribute('aria-label',(delta<0?'Decrease ':'Increase ')+name(i))
        button.onclick=()=>change(i,delta)
        line.append(button)
      })
      list.append(line)
    })
    const code=coupon.value.trim().toUpperCase(), discount=code==='PILOT10'?Math.round(subtotal/10):0
    const fee=subtotal?3000:0, total=money(subtotal-discount+fee)
    find('[data-total]').textContent='Food '+money(subtotal)+' · Delivery '+money(fee)+' · Discount '+money(discount)+' · Total '+total+
      (code && code!=='PILOT10'?' · Unknown coupon':'')
    if(basket){
      basket.textContent='Basket ('+qty.reduce((a,b)=>a+b,0)+') · '+total
      const summary=document.querySelector('header [data-jump=review]')
      if(summary&&document.getElementById('area'))summary.textContent=basket.textContent
    }
    if(progress)progress.hidden=true
    const pilot=mode.selectedIndex===0
    check.textContent=pilot?'Review message':'Simulate checkout'
    check.disabled=!subtotal
    next.hidden=true
    note.textContent=''
    check.onclick=()=>{
      const items=qty.map((n,i)=>n?n+' × '+name(i)+' ('+cards[i].querySelector('summary').textContent+')':'').filter(Boolean).join(', ')
      note.textContent=pilot?'WhatsApp draft · '+(document.getElementById('area')?.value||'')+' · Please manually confirm availability and delivery for '+items+' · '+total+'. Nothing sent.':
        'Demo order confirmed · '+items+' · '+total+'. No payment taken.'
      if(progress){progress.hidden=pilot;progress.value=1}
      next.hidden=pilot
      const stages=['Preparing','Out for delivery','Delivered']
      next.onclick=()=>{if(progress)progress.value++;note.textContent='Simulation · '+stages.shift();next.hidden=!stages.length}
    }
  }
  cards.forEach((card,i)=>card.querySelector('button').onclick=()=>change(i,1))
  coupon.oninput=mode.onchange=draw
  draw()
})
`
