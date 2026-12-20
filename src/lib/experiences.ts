import {photo} from './directions.ts'
import type {Composition} from './composition.ts'
import type {Values} from './work.ts'

// The renderer receives escaped public text. Behavior is selected by trusted preset ID only.
const demos:Record<number,string[]>={0:['Kitchens','Basket'],2:['Lookbook','Shopping bag'],4:['Specialties','My appointment'],6:['Workspace','Plans'],8:['Destinations','My itinerary']}
export function navigation(i:number) {
  const links=demos[i]??[]
  return links.map((label,n)=>`<button data-jump="${n?'review':'experience'}">${label}</button>`).join('')
}

export function experience(p:Composition,d:Values,items:string[],offer:string) {
  const i=p.industry
  const hasMenu=i===0&&p.blocks.some(b=>b.page==='home'&&b.kind==='Food pilot')
  const badge=`<small>${d.name} &nbsp; / &nbsp; ${hasMenu?'Vijayawada · Fictional kitchens':'Interactive concept'}</small>`
  const headline=`<h1>${d.headline}</h1>`
  const action=i!==undefined && demos[i]&&(i!==0||hasMenu)?`<button class="lead" data-jump="experience">${d.cta}</button>`:`<a class="action" href="${offer}">${d.cta}</a>`
  const art=photo(i??6,'',true)
  const intro=`<div class="copy">${badge}${headline}<p>${d.description}</p>${action}</div>`
  const list=items.map((item,n)=>`<a href="${offer}"><small>0${n+1}</small> ${item} ↗</a>`).join('')
  const hero=`<div class="opening">${intro}${art}</div>`
  const strips=`<div class="directory">${list}</div>`
  let opening=hero
  switch(p.direction){
    case 'Marketplace':
      opening=`<div class="discover">${badge}${headline}${i===0?'<label>Delivery area <select id="area"><option>Benz Circle</option><option>Governorpet</option><option>Patamata</option></select></label>':''}${action}</div>`
      break
    case 'Editorial':
      opening=`<div class="spread">${i===2?photo(24,'Terracotta linen jacket',true):art}<div>${intro}</div>${i===2?photo(22,'Linen collection',true):strips}</div>`
      break
    case 'Dashboard': opening=`<div class="dashintro">${badge}${headline}${action}</div>`;break
    case 'Expedition': case 'Showcase': opening=`<div class="panorama">${art}${intro}</div>`;break
    case 'Appointments': opening=`<div class="clinic">${intro}${art}</div>`;break
    case 'Studio': opening=`<div class="professional">${intro}${strips}${art}</div>`;break
    case 'Bento': opening=`<div class="tiles">${intro}${art}${list}</div>`;break
    case 'Portfolio': opening=`<div class="portfolio">${headline}${art}<div>${badge}<p>${d.description}</p>${action}</div></div>`;break
    case 'Collection': opening=`<div class="collection">${art}<div>${intro}${strips}</div></div>`;break
  }
  if(i===0) return opening+'<div id="experience"></div>'
  const demo=i===2?fashion(items):i===4?clinic():i===6?software():i===8?travel():''
  if(demo) return opening+'<div id="experience">'+demo+'</div>'
  return opening+(['Showcase','Portfolio','Dashboard','Marketplace','Appointments','Expedition'].includes(p.direction??'')?strips:'')
}

function fashion(items:string[]){
  return `<div class="shopbar"><h2>01 / Lookbook</h2><button id="wishes">Saved (0)</button><button id="review">Bag (0)</button></div>
  <div class="looks">${items.map((name,n)=>`<article>${photo([24,22,23][n]??2,name)}<h3><button class="piece-link" data-piece="${n}">${name} ↗</button></h3><p>₹${[4200,2800,3400][n]??3200} · Sample price</p>
  <button data-product="${n}">Quick view</button> <button data-heart aria-pressed="false">Save</button></article>`).join('')}</div>
  <dialog id="drawer" aria-label="Collection details"><button data-close>Close ×</button>
  <div id="garment"><div id="look"></div><div class="gallery"><button id="previous">← Previous</button><button id="next">Next →</button></div><button id="angle">Change view</button><h2 id="piece"></h2><p>Relaxed cut · Linen collection</p>
  <label>Size <select id="fit"><option>XS</option><option>S</option><option>M</option><option>L</option><option>XL</option></select></label>
  <label>Colour <select id="shade"><option>Natural</option><option>Clay</option><option>Ink</option></select></label>
  <button id="buy">Add to bag</button></div>
  <div id="bag"><h2>Shopping bag</h2><div id="lines"></div><button id="pay">Simulate checkout</button><p role="status" id="receipt"></p></div></dialog>`
}

function clinic(){
  return `<div class="booking"><div><small>Choose a specialty</small><h2>Find your care team</h2>
  ${['Family medicine','Dermatology','Physiotherapy'].map((s,n)=>`<button data-specialty aria-pressed="${n===0}"><b>${s}</b><br>Dr. ${['R. Sen','T. Dev','A. Iyer'][n]} · Fictional provider</button>`).join('')}</div>
  <div id="review"><small>Appointment simulator</small><h2>Choose a visit</h2>
  <label>Visit type <select id="visit"><option>First consultation</option><option>Follow-up</option></select></label>
  <label>Appointment date <input type="date" id="day" required></label>
  <fieldset><legend>Demo availability</legend>${['09:00','11:30','15:00'].map(t=>`<button data-time aria-pressed="false">${t}</button>`).join('')}</fieldset>
  <button id="checkVisit">Review appointment</button><p role="status" id="visitNote"></p>
  <button hidden id="confirmVisit">Confirm simulation</button><p>No patient data collected. No real appointment.</p></div></div>`
}

function software(){
  return `<div class="workspace"><div class="switches"><b>◈ &nbsp; Studio / Demo</b>
  ${['Overview','Workflows','Integrations','Pricing'].map((v,i)=>`<button data-tab aria-pressed="${i===0}">${v}</button>`).join('')}</div>
  <div class="screen"><small>Sample data · Product launch</small>
  <div data-screen><h2>Team activity</h2><div class="metrics"><div><strong>24</strong>Sample tasks</div><div><strong id="done">16</strong>Completed</div><div><strong id="rate">67%</strong>Progress</div></div>
  <div class="chart" aria-label="Illustrative weekly activity">${[32,48,22,61,49,74,88].map((h,n)=>`<div><span>${h}</span><i style="height:${h}px"></i>${'MTWTFSS'[n]}</div>`).join('')}</div>
  <button id="startFlow">Start onboarding</button></div>
  <div data-screen hidden><h2>Launch checklist</h2><p>Complete three onboarding tasks in this sample workspace.</p>
  ${['Choose project template','Enable review workflow','Preview launch report'].map(label=>`<label><input type="checkbox" data-task> ${label}</label>`).join('')}
  <progress max="3" value="0"></progress><p id="flowNote" role="status"></p></div>
  <div data-screen hidden><h2>Integration directory</h2><p>Try a simulated connection</p>${['Calendar','Files','Team chat'].map(v=>`<button data-connect aria-pressed="false">${v}</button>`).join('')}</div>
  <div data-screen id="review" hidden><h2>Compare sample plans</h2><p>Solo · ₹0 / month · One project</p><p>Team · ₹900 / month · Shared projects and automations</p></div></div></div>`
}

function travel(){
  return `<div class="planner"><label>Find your escape <input type="search" id="destination" placeholder="Island, coast or lagoon"></label>
  <label>Departure <input type="date" required id="depart"></label><label>Travelers <select id="people"><option>1</option><option>2</option><option>3</option><option>4</option></select></label></div>
  <h2>Build your own route</h2><div class="looks">${['Island retreat','Lagoon cruise','Coastal hike'].map((v,n)=>`<article>${photo([27,25,26][n],v)}<h3>${n+1} · ${v}</h3><p>Day trip · ₹${[3400,1800,1200][n]} per person</p><button data-trip aria-pressed="false">Add day</button></article>`).join('')}</div>
  <div id="review"><div class="route-map" role="group" aria-label="Illustrative route map. Toggle a day">
  <svg viewBox="0 0 360 165" aria-hidden="true" preserveAspectRatio="none"><rect width="360" height="165" fill="#569597"/>
  <path fill="#e6dec5" d="M0 0H124L82 38 122 88 59 94 14 150 0 132ZM356 0H213L253 31 314 50 251 93 214 73 173 116 229 165H360V0Z"/>
  <path fill="#cad4b2" d="M118 144L71 133 111 110 145 114ZM157 55L137 41 154 19 180 43Z"/>
  <path stroke="white" stroke-dasharray="4 4" stroke-width="2" fill="none" d="M102 124Q95 57 174 68T281 98"/></svg>
  ${['Island retreat','Lagoon cruise','Coastal hike'].map((v,n)=>`<button data-pin aria-label="Toggle ${v}" aria-pressed="false">${n+1}</button>`).join('')}</div>
  <small>Illustrative map · Select a stop</small><h2>Itinerary</h2><ol id="route"></ol><p id="cost" role="status"></p><button id="reserveTrip">Simulate booking</button><p id="tripNote" role="status"></p></div>`
}
