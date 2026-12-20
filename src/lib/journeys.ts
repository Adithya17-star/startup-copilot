// Static, reviewed browser behavior. No project or model text enters executable code.
const common=`
const all=s=>Array.from(document.querySelectorAll(s))
all('img').forEach(img=>{
  const report=()=>img.classList.add('decoded')
  if(img.complete)report();else img.addEventListener('load',report,{once:true})
})
const press=(button,state)=>button.setAttribute('aria-pressed',String(state))
const active=b=>b.getAttribute('aria-pressed')==='true'
const go=el=>{if(!el)return;el.scrollIntoView({block:'start'});el.tabIndex=-1;el.focus({preventScroll:true})}
const dateMin=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
all('[data-jump]').forEach(button=>button.onclick=()=>{
  if($('home').hidden) show('home')
  const review=button.dataset.jump==='review'
  if(review && $('drawer')) return $('review').click()
  if(review && $('startFlow')) all('[data-tab]')[3].click()
  if(review && document.querySelector('[data-basket]')) return document.querySelector('[data-basket]').click()
  go(review?$('review'):$('experience'))
})
`
const fashion=`
const products=all('[data-product]'),saved=all('[data-heart]'),bag=[]
let chosen=0,onlySaved=false
const cost=n=>[4200,2800,3400][n]||3200
const product=n=>products[n].parentElement
function filterLooks(){
  products.forEach((b,n)=>product(n).hidden=onlySaved&&!active(saved[n]))
  $('wishes').textContent=(onlySaved?'Show all':'Saved')+' ('+saved.filter(active).length+')'
}
saved.forEach(b=>b.onclick=()=>{press(b,!active(b));b.textContent=active(b)?'Saved ✓':'Save';filterLooks()})
$('wishes').onclick=()=>{onlySaved=!onlySaved;filterLooks()}
const modal=$('drawer')
modal.querySelector('[data-close]').onclick=()=>modal.close()
function openDrawer(cart){
  $('garment').hidden=cart
  $('bag').hidden=!cart
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function showPiece(n,full=false){
  modal.classList.toggle('detail',full)
  chosen=n
  $('piece').textContent=product(n).querySelector('h3').textContent
  const img=product(n).querySelector('img').cloneNode()
  img.loading='eager'
  $('look').replaceChildren(img)
  $('angle').onclick=()=>img.classList.toggle('zoom')
  $('angle').textContent='Toggle detail zoom'
  openDrawer(false)
}
function routePiece(){
  const match=location.hash.match(/^#piece-([0-9]+)$/)
  if(match&&products[+match[1]])showPiece(+match[1],true)
  else if(modal.open)modal.close()
}
function choose(n){
  if(location.protocol==='about:')showPiece(n,true)
  else location.hash='piece-'+n
}
addEventListener('hashchange',routePiece)
modal.onclose=()=>{if(location.hash.startsWith('#piece-'))location.hash='lookbook'}
products.forEach((b,n)=>b.onclick=()=>showPiece(n))
all('[data-piece]').forEach((b,n)=>b.onclick=()=>choose(n))
function browse(step){
  const n=(chosen+step+products.length)%products.length
  if(modal.classList.contains('detail'))choose(n);else showPiece(n)
}
$('next').onclick=()=>browse(1)
$('previous').onclick=()=>browse(-1)
routePiece()
function renderBag(){
  $('review').textContent='Bag ('+bag.length+')'
  $('lines').replaceChildren()
  bag.forEach((entry,n)=>{
    const row=document.createElement('p'),remove=document.createElement('button')
    row.textContent=entry.label+' · ₹'+entry.price+' '
    remove.textContent='Remove'
    remove.onclick=()=>{bag.splice(n,1);renderBag()}
    row.append(remove);$('lines').append(row)
  })
  $('pay').disabled=!bag.length
  $('receipt').textContent='Subtotal · ₹'+bag.reduce((sum,row)=>sum+row.price,0)
}
$('review').onclick=()=>{renderBag();openDrawer(true)}
$('buy').onclick=()=>{
  bag.push({label:[$('piece').textContent,$('fit').value,$('shade').value].join(' / '),price:cost(chosen)})
  $('review').click()
}
$('pay').onclick=()=>{
  bag.length=0;renderBag()
  $('receipt').textContent='Demo checkout complete. No payment taken.'
}
`
const booking=`
const specialties=all('[data-specialty]'),times=all('[data-time]'),booked=new Set()
const key=b=>[specialties.findIndex(active),$('day').value,b.textContent].join('/')
$('day').min=dateMin
function resetVisit(){
  $('confirmVisit').hidden=true
  $('visitNote').textContent=''
  times.forEach(b=>{b.disabled=booked.has(key(b));press(b,false)})
}
specialties.forEach(b=>b.onclick=()=>{specialties.forEach(v=>press(v,b===v));resetVisit()})
times.forEach(b=>b.onclick=()=>{resetVisit();press(b,true)})
$('day').oninput=$('visit').onchange=resetVisit
$('checkVisit').onclick=()=>{
  const slot=times.find(active)
  if(!$('day').reportValidity())return
  $('visitNote').textContent=slot?[specialties.find(active).innerText,$('visit').value,$('day').value,slot.textContent].join(' · '):'Select a time.'
  $('confirmVisit').hidden=!slot
}
$('confirmVisit').onclick=()=>{
  const summary=$('visitNote').textContent
  booked.add(key(times.find(active)));resetVisit()
  $('visitNote').textContent='Demo visit confirmed · '+summary
}
`
const dashboard=`
const tabs=all('[data-tab]'),screens=all('[data-screen]'),tasks=all('[data-task]')
tabs.forEach((b,i)=>b.onclick=()=>tabs.forEach((el,n)=>{press(el,n===i);screens[n].hidden=n!==i}))
$('startFlow').onclick=()=>{tabs[1].click();tasks[0].focus()}
tasks.forEach(b=>b.onchange=()=>{
  const n=tasks.filter(t=>t.checked).length
  document.querySelector('progress').value=n
  $('done').textContent=16+n
  $('rate').textContent=Math.round((16+n)/24*100)+'%'
  $('flowNote').textContent=n===3?'Sample workspace ready · 3 of 3 complete':n+' of 3 complete'
})
all('[data-connect]').forEach(b=>b.onclick=()=>{press(b,!active(b));b.textContent=b.textContent.split(' ·')[0]+(active(b)?' · Connected':'')})
`
const itinerary=`
const trips=all('[data-trip]'),pins=all('[data-pin]'),days=[]
pins.forEach((b,n)=>b.onclick=()=>trips[n].click())
$('depart').min=dateMin
$('destination').oninput=()=>trips.forEach(b=>b.parentElement.hidden=!b.parentElement.querySelector('h3').textContent.toLowerCase().includes($('destination').value.toLowerCase()))
function quote(){
  $('route').replaceChildren()
  days.forEach(i=>{
    const row=document.createElement('li'),remove=document.createElement('button')
    row.textContent=trips[i].parentElement.querySelector('h3').textContent.split(' · ').at(-1)+' '
    remove.textContent='Remove';remove.onclick=()=>trips[i].click()
    row.append(remove);$('route').append(row)
  })
  $('cost').textContent='Demo estimate · ₹'+days.reduce((s,n)=>s+[3400,1800,1200][n],0)*Number($('people').value)+' for '+$('people').value+' traveler(s)'
  $('reserveTrip').disabled=!days.length
  $('tripNote').textContent=''
}
trips.forEach((b,n)=>b.onclick=()=>{
  if(active(b))days.splice(days.indexOf(n),1);else days.push(n)
  press(b,!active(b));press(pins[n],active(b));b.textContent=active(b)?'Remove day':'Add day';quote()
})
$('people').onchange=$('depart').oninput=quote
$('reserveTrip').onclick=()=>{
  if($('depart').reportValidity())$('tripNote').textContent='Simulated trip confirmed · '+$('depart').value+' · No reservation sent.'
  else go($('depart'))
}
quote()
`
export function journey(i?:number){
  return common+(i===2?fashion:i===4?booking:i===6?dashboard:i===8?itinerary:'')
}
