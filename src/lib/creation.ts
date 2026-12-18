import type { Values } from './work.ts'

function escapeText(s:string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
}
const behavior = `
const $ = id => document.getElementById(id)
const show = id => {
  document.querySelectorAll('main').forEach(el => {el.hidden = el.id !== (['offer','about','contact'].includes(id) ? id : 'home')})
}
if ($('home') && $('about')) {show('home'); document.querySelectorAll('a').forEach(a=>a.onclick=e=>{e.preventDefault();show(a.getAttribute('href').slice(1));window.scrollTo(0,0)})}
let count = 0
document.querySelectorAll('[data-add]').forEach(button => button.onclick = () => {
  const item = document.createElement('li')
  item.textContent = button.parentElement.querySelector('h2').textContent + ' '
  const remove = document.createElement('button')
  remove.textContent = 'Remove'
  remove.onclick = () => {item.remove(); $('count').textContent = String(--count)}
  item.append(remove); $('cart').append(item); $('count').textContent = String(++count)
})
document.querySelectorAll('[data-stage]').forEach(button => button.onclick = () => {
  button.textContent = button.textContent === 'Start' ? 'Finish' : button.textContent === 'Finish' ? 'Reset' : 'Start'
  button.previousElementSibling.textContent = button.textContent === 'Finish' ? 'In progress' : button.textContent === 'Reset' ? 'Complete' : 'Ready'
})
if ($('reserve')) $('reserve').onclick = () => {
  $('confirmation').textContent = $('date').value ? 'Preview only · ' + $('choice').value + ' on ' + $('date').value + '. Nothing was sent.' : 'Choose a date.'
}
`

export function creationFiles(data:Values,preview=false) {
  const d = Object.fromEntries(Object.entries(data).map(([key,value])=>[key,escapeText(value)]))
  const accent = /^#[a-f\d]{6}$/i.test(d.accent) ? d.accent : '#efb879'
  const paper = d.theme==='Paper'
  const bg = paper?'#f8f5eb':d.theme==='Forest'?'#082b25':'#0c1120'
  const fg = paper?'#22252c':'#f9f8ff'
  const style = `
*{box-sizing:border-box}body{margin:0;background:${bg};color:${fg};font:16px/1.6 system-ui;overflow-wrap:anywhere}
header,nav,section,article,footer{min-width:0;max-width:100%;display:flex;gap:1rem;align-items:center;flex-wrap:wrap}
header,main,footer{padding:1.6rem 6vw;max-width:1300px;margin:auto}header,footer{justify-content:space-between;border-bottom:1px solid #9293aa66}
a{color:inherit;text-decoration:none}nav a:hover{text-decoration:underline}
h1{font:500 clamp(2.5rem,7vw,6.5rem)/1 Georgia;letter-spacing:-.045em;max-width:18ch;margin:.55em 0}
h2,p{margin:.55em 0}p{max-width:62ch;white-space:pre-line}section{padding:3vw 0;align-items:stretch}
article{border:1px solid #9199aa77;border-radius:22px;flex:1 1 200px;display:block;padding:1.5rem;background:#909ebb11}
small{text-transform:uppercase;letter-spacing:.12em}button,.action,input,select{display:inline-block;border:0;padding:.85rem 1.25rem;border-radius:24px;font:inherit;max-width:100%;margin:.45rem 0}
button,.action{cursor:pointer;background:${accent};color:${ink(accent)};font-weight:650}
.feature{padding:5vw;border-radius:32px;background:radial-gradient(ellipse at 95% 10%,${accent}42,transparent 65%),#829acc10;margin:2rem 0}
header>*,article>*{min-width:0;max-width:100%} @media(max-width:480px){nav{gap:.75rem;font-size:14px}article{padding:1rem}h1{font-size:2.25rem}}
footer{font-size:.85rem;opacity:.8;border-top:1px solid #9293aa66}
`
  const pages = {home:'Home',offer:'Explore',about:'About',contact:'Contact'}
  const filename = (id:string) => id==='home'?'index.html':id+'.html'
  const href = (id:string) => preview?'#'+id:filename(id)
  const nav = Object.entries(pages).map(([id,title])=>'<a href="'+href(id)+'">'+title+'</a>').join('')
  const items = d.items.split('\n').filter(item=>item.trim())
  const cards = '<section>'+items.map((text,i)=>'<article><small>'+String(i+1).padStart(2,'0')+'</small><h2>'+text+'</h2>'+
    (d.layout==='Catalog'?'<button data-add>Add to selection</button>':d.layout==='Task board'?'<p>Ready</p><button data-stage>Start</button>':'')+'</article>').join('')+'</section>'
  const interact = d.layout==='Catalog'?'<h2>Selection · <span id="count">0</span></h2><ul id="cart"></ul>':
    d.layout==='Booking'?'<label>Choose a service <select id="choice">'+items.map(t=>'<option>'+t+'</option>').join('')+
      '</select></label> <label>Preferred date <input type="date" id="date"></label> <button id="reserve">Preview request</button><p id="confirmation" role="status"></p>':
    '<a class="action" href="'+href('contact')+'">Contact</a>'
  const intro = '<div class="feature"><small>'+d.name+' · Concept</small><h1>'+d.headline+'</h1><p>'+d.description+'</p><a class="action" href="'+href('offer')+'">'+d.cta+'</a></div>'
  const summary = '<section>'+items.map(i=>'<article>'+i+'</article>').join('')+'</section>'
  const content = {home:d.order==='Intro first'?intro+summary:summary+intro,offer:'<h1>Explore</h1>'+cards+interact,
    about:'<h1>About</h1><p>'+d.about+'</p>',contact:'<h1>Contact</h1><p>'+(d.contact || 'Contact details have not been published.')+'</p>'}
  const escapePreview=preview ? "window.addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage('close-creation-preview','*')})" : ''
  const files:Record<string,string>={}
  for (const id of Object.keys(pages)) {
    const body = Object.entries(content).filter(([key])=>preview || key===id).map(([key,markup])=>'<main id="'+key+'">'+markup+'</main>').join('')
    files[filename(id)] = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${d.name}</title><style>${style}</style></head><body><header><strong>${d.name}</strong><nav>${nav}</nav></header>${body}
<footer>Interactive concept · No live orders, payments or data submission</footer><script>${behavior}${escapePreview}</script></body></html>`
    if (preview) break
  }
  return files
}
function ink(hex:string) {
  const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'black':'white'
}

// Small, uncompressed ZIP with fixed ASCII project filenames.
export function archive(files:Record<string,string>) {
  const encode = new TextEncoder()
  const parts:Uint8Array[] = [], directory:Uint8Array[]=[]
  let offset=0
  const word = (x:number) => [x&255,(x>>>8)&255]
  const long = (x:number) => [...word(x),...word(x>>>16)]
  for (const [name,value] of Object.entries(files)) {
    if (!/^[a-z]+\.html$/.test(name)) throw Error('Unexpected filename')
    const bytes=encode.encode(value), path=encode.encode(name)
    let crc=-1
    for (const byte of bytes) {
      crc ^= byte
      for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
    }
    const meta=[...word(20),...word(0),...word(0),...word(0),...word(33),...long(~crc),...long(bytes.length),...long(bytes.length),...word(path.length),...word(0)]
    const head=Uint8Array.from([...long(0x04034b50),...meta,...path])
    parts.push(head,bytes)
    directory.push(Uint8Array.from([...long(0x02014b50),...word(20),...meta,...word(0),...word(0),...word(0),...long(0),...long(offset),...path]))
    offset+=head.length+bytes.length
  }
  const size=directory.reduce((sum,row)=>sum+row.length,0)
  const end=Uint8Array.from([...long(0x06054b50),...long(0),...word(directory.length),...word(directory.length),...long(size),...long(offset),...word(0)])
  return new Blob([...parts,...directory,end].map(p=>p.slice().buffer),{type:'application/zip'})
}
