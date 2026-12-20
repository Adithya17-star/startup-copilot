import {canvasScript} from './canvasScript.ts'
import {experience,navigation} from './experiences.ts'
import {experienceStyle} from './experienceStyle.ts'
import {journey} from './journeys.ts'
import { identity } from './industries.ts'
import type { Values } from './work.ts'
import { pilotScript, pilotStyle } from './foodPilot.ts'
import { composition, fonts, pageNames, blockScript, renderBlock, type Page } from './composition.ts'

function escapeText(s:string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
}
const behavior = `
const $ = id => document.getElementById(id)
const show = id => {
  document.querySelectorAll('main').forEach(el => {el.hidden = el.id !== ($(id)?.tagName==='MAIN' ? id : 'home')})
}
if ($('home') && $('about')) {show('home'); document.querySelectorAll('a').forEach(a=>a.onclick=e=>{e.preventDefault();show(a.getAttribute('href').slice(1));if(a.classList.contains('action')&&$('menu')) $('menu').scrollIntoView();else window.scrollTo(0,0)})}
let count = 0
document.querySelectorAll('[data-add]').forEach(button => button.onclick = () => {
  const item = document.createElement('li')
  const variant=button.parentElement.querySelector('select')
  item.textContent = button.parentElement.querySelector('h2').textContent + (variant?' · '+variant.value:'')+' '
  const remove = document.createElement('button')
  remove.textContent = 'Remove'
  remove.onclick = () => {item.remove(); $('count').textContent = String(--count)}
  item.append(remove); $('cart').append(item); $('count').textContent = String(++count)
})
document.querySelectorAll('[data-stage]').forEach(button => button.onclick = () => {
  button.textContent = button.textContent === 'Start' ? 'Finish' : button.textContent === 'Finish' ? 'Reset' : 'Start'
  button.previousElementSibling.textContent = button.textContent === 'Finish' ? 'In progress' : button.textContent === 'Reset' ? 'Complete' : 'Ready'
})
if ($('filterItems')) $('filterItems').oninput=()=>{
  document.querySelectorAll('[data-add]').forEach(b=>b.parentElement.hidden=!b.parentElement.querySelector('h2').textContent.toLowerCase().includes($('filterItems').value.toLowerCase()))
}
if ($('reserve')) $('reserve').onclick = () => {
  $('confirmation').textContent = $('date').value ? 'Preview only · ' + $('choice').value + ' on ' + $('date').value + ' at '+$('slot').value+'. Nothing was sent.' : 'Choose a date.'
}
`

export function creationFiles(data:Values,preview=false,editing?:Page) {
  const project=composition(data.components)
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
  const pages:Record<string,string> = {...pageNames,...project.pages}
  const filename = (id:string) => id==='home'?'index.html':id+'.html'
  const href = (id:string) => preview?'#'+id:filename(id)
  const nav = Object.entries(pages).map(([id,title])=>'<a href="'+href(id)+'">'+escapeText(title)+'</a>').join('')
  const items = d.items.split('\n').filter(item=>item.trim())
  const variants=project.industry===2?['S','M','L','XL']:project.industry===3?['EU 39','EU 40','EU 41','EU 42']:project.industry===10?['500 g','1 kg','5 kg']:[]
  const picker=variants.length?'<label>Size <select>'+variants.map(v=>'<option>'+v+'</option>').join('')+'</select></label>':''
  const cards = (d.layout==='Catalog'?'<label>Find a product <input type="search" id="filterItems"></label>':'')+'<section>'+items.map((text,i)=>'<article><small>'+String(i+1).padStart(2,'0')+'</small><h2>'+text+'</h2>'+
    (d.layout==='Catalog'?picker+'<button data-add>Add to selection</button>':d.layout==='Task board'?'<p>Ready</p><button data-stage>Start</button>':'')+'</article>').join('')+'</section>'
  const interact = d.layout==='Catalog'?'<h2>Selection · <span id="count">0</span></h2><ul id="cart"></ul>':
    d.layout==='Booking'?'<label>Choose a service <select id="choice">'+items.map(t=>'<option>'+t+'</option>').join('')+
      '</select></label> <label>Preferred date <input type="date" id="date"></label> <label>Time <select id="slot"><option>10:00</option><option>14:00</option><option>16:00</option></select></label> <button id="reserve">Preview request</button><p id="confirmation" role="status"></p>':
    '<a class="action" href="'+href('contact')+'">Contact</a>'
  const intro = '<div class="feature"><div><small>'+d.name+' · Concept</small><h1>'+d.headline+'</h1><p>'+d.description+'</p><a class="action" href="'+(project.industry===0?(preview?'#home':'#menu'):href('offer'))+'">'+d.cta+'</a></div></div>'
  const summary = '<section>'+items.map(i=>'<article>'+i+'</article>').join('')+'</section>'
  const content:Record<string,string> = {home:d.order==='Intro first'?intro+summary:summary+intro,offer:'<h1>Explore</h1>'+cards+interact,
    about:'<h1>About</h1><p>'+d.about+'</p>',contact:'<h1>Contact</h1><p>'+(d.contact || 'Contact details have not been published.')+'</p>'}
  if(project.direction) content.home=experience(project,d,items,href('offer'))
  const escapePreview=preview ? "window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))parent.postMessage('close-creation-preview','*')});" : ''
  const food=project.blocks.some(block=>block.kind==='Food pilot')
  const extraStyle=`
${food?pilotStyle:''}
html{font-size:${project.scale??100}%}
h1,h2,summary{font-family:${fonts[project.font]}}
.block {display:block;padding:${project.spacing==='Compact'?'1rem':'clamp(1.5rem,4vw,4rem)'};margin:1rem 0;border-radius:20px}
.columns{display:grid;gap:1rem;grid-template-columns:repeat(var(--w),minmax(0,1fr))}
@media(max-width:960px){.columns{grid-template-columns:repeat(var(--m),minmax(0,1fr))}}
@media(max-width:560px){.columns{grid-template-columns:repeat(var(--s),minmax(0,1fr))}}
article[hidden]{display:none}.block.Center{text-align:center}.Center p{margin-inline:auto}.Center ol{list-style-position:inside;padding:0}
.Tint{background:${accent}19}.Outline{border:1px solid currentColor}
summary{cursor:pointer;font-size:1.4rem}li{padding:.5rem}
.block input{background:#fff;color:#141625;border:1px solid #676b77}
.block form label{display:block}.block input{width:min(100%,28rem)}
${editing?`
.block{position:relative}.block:hover,.block:focus-within{outline:2px dashed #b97a13}
[data-edit]{position:absolute;top:3px;right:3px;z-index:2;opacity:0;font-size:.8rem;padding:.4rem .7rem;background:#151a24;color:white;min-height:32px}
.block:hover>[data-edit],[data-edit]:focus-visible{opacity:1}
[contenteditable]:focus{outline:2px solid #b97a13}
.block.chosen{outline:3px solid #d79223;outline-offset:3px}
.resize{display:none;position:absolute;right:-9px;top:50%;width:18px;height:36px;border-radius:6px;background:#d79223;cursor:ew-resize;touch-action:none}
.chosen>.resize{display:block}
`:''}
`
  for(const page of Object.keys(pages) as Page[]){
    const blocks=project.blocks.filter(b=>b.page===page)
    function tree(parent?:string,position?:string):string {
      return blocks.filter(b=>b.parent===parent && (!position||b.position===position)).map(b=>{
        const html=renderBlock(b,escapeText,!!editing,!!project.direction)
        if(b.kind!=='Grid') return html
        const [wide,mid,small]=b.columns??[3,2,1]
        return html.slice(0,-10)+'<div class="columns" style="--w:'+wide+';--m:'+mid+';--s:'+small+'">'+tree(b.id)+'</div></section>'
      }).join('')
    }
    const render=(position:string)=>tree(undefined,position)
    content[page]=render('Before')+(content[page]??'<h1>'+escapeText(pages[page])+'</h1>')+(project.industry===0&&page==='home'?'<div id="menu"></div>':'')+render('After')
  }
  const files:Record<string,string>={}
  for (const id of Object.keys(pages)) {
    const body = Object.entries(content).filter(([key])=>preview || key===id).map(([key,markup])=>'<main id="'+key+'">'+markup+'</main>').join('')
    files[filename(id)] = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${d.name}</title><style>${style}${extraStyle}${project.direction?experienceStyle(project,d.theme):project.industry===undefined?'':identity(project.industry)}</style></head><body${project.drawer?' class="cart-drawer"':''}><header><strong>${d.name}</strong><nav>${project.direction&&(preview||id==='home')?navigation(project.industry??-1):''}${nav}</nav></header>${body}
<footer>Interactive concept · No live orders, payments or data submission</footer><script>${behavior}${editing?canvasScript:''}${blockScript}${food?pilotScript:''}${project.direction&&(preview||id==='home')?journey(project.industry):''}${escapePreview}${preview && editing && Object.prototype.hasOwnProperty.call(pages,editing)?'show('+JSON.stringify(editing)+')':''}</script></body></html>`
    if (preview) break
  }
  return files
}
function ink(hex:string) {
  const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'black':'white'
}

// Small, uncompressed ZIP with fixed ASCII project filenames.
export async function packageSite(files:Record<string,string>,read=async(path:string)=>{
  const response=await fetch(path)
  if(!response.ok || !response.headers.get('content-type')?.startsWith('image/webp')) throw Error('Missing artwork. Check your connection and retry the export.')
  return new Uint8Array(await response.arrayBuffer())
}){
  const paths=new Set(Object.values(files).join('\n').match(/studio\/(?:[0-9]|1[0-9]|2[0-7])s?\.webp/g)??[])
  const assets:Record<string,Uint8Array>={}
  for(const path of paths) assets[path]=await read(path)
  return archive({...files,...assets})
}
export function archive(files:Record<string,string|Uint8Array>) {
  const encode = new TextEncoder()
  const parts:Uint8Array[] = [], directory:Uint8Array[]=[]
  let offset=0
  const word = (x:number) => [x&255,(x>>>8)&255]
  const long = (x:number) => [...word(x),...word(x>>>16)]
  for (const [name,value] of Object.entries(files)) {
    if (!(typeof value==='string'?/^[a-z0-9]+\.html$/:/^studio\/\d{1,2}s?\.webp$/).test(name)) throw Error('Unexpected filename')
    const bytes=typeof value==='string'?encode.encode(value):value, path=encode.encode(name)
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
