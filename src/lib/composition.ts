import {directions,type Direction} from './directions.ts'
import { menuMarkup } from './foodPilot.ts'
export const pageNames:Record<string,string>={home:'Home',offer:'Explore',about:'About',contact:'Contact'}
export type Page=string
export const fonts={Editorial:'Georgia,serif',Modern:'system-ui,sans-serif',Technical:'ui-monospace,monospace'}
export const blockTypes=['Story','FAQ','Steps','Enquiry','Food pilot','Grid','Gallery'] as const
export type Block={
  padding?:number, radius?:number, width?:number, tint?:string, shadow?:boolean,
  parent?:string, columns?:number[], images?:string[], crop?:number, id:string, page:Page, kind:typeof blockTypes[number], title:string, body:string,
  surface:'Plain'|'Tint'|'Outline', align:'Left'|'Center', locked:boolean, position:'Before'|'After'
}
export type Composition={direction?:Direction,drawer?:boolean,mobile?:boolean,pages?:Record<string,string>,industry?:number,scale?:number,version:1,font:keyof typeof fonts,spacing:'Compact'|'Relaxed',blocks:Block[]}
export function composition(raw?:string):Composition {
  if(!raw) return {version:1,font:'Editorial',spacing:'Relaxed',blocks:[]}
  const invalid=()=>{throw Error('Invalid page components. Load a supported project version.')}
  if(raw.length>850000) return invalid()
  let c:Composition
  try { c=JSON.parse(raw) } catch { return invalid() }
  if(!c || c.version!==1 || Object.keys(c).some(k=>!['direction','drawer','mobile','version','blocks','font','spacing','pages','industry','scale'].includes(k)) || typeof c.font!=='string' || !Object.prototype.hasOwnProperty.call(fonts,c.font)
    || !['Compact','Relaxed'].includes(c.spacing) || !Array.isArray(c.blocks) || c.blocks.length>20) return invalid()
  if(c.direction!==undefined && !directions.includes(c.direction)) return invalid()
  if([c.drawer,c.mobile].some(x=>x!==undefined&&typeof x!=='boolean')) return invalid()
  if(c.industry!==undefined && (!Number.isInteger(c.industry)||c.industry<0||c.industry>14)) return invalid()
  if(c.scale!==undefined && ![80,100,120].includes(c.scale)) return invalid()
  if(c.pages!==undefined && (!c.pages || typeof c.pages!=='object'||Array.isArray(c.pages)||Object.keys(c.pages).length>8 ||
    Object.entries(c.pages).some(([id,name])=>!/^page[a-f0-9]{12}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>48))) return invalid()
  const ids=new Set<string>()
  for(const b of c.blocks) {
    if(!b || Object.keys(b).some(k=>!['padding','radius','width','tint','shadow','id','page','kind','title','body','locked','position','align','surface','parent','columns','images','crop'].includes(k))
      || [b.padding,b.radius].some(n=>n!==undefined && (!Number.isInteger(n)||n<0||n>80))
      || (b.width!==undefined&&(!Number.isInteger(b.width)||b.width<30||b.width>100))
      || (b.tint!==undefined&&(typeof b.tint!=='string'||!/^#[0-9a-f]{6}$/i.test(b.tint)))
      || (b.shadow!==undefined&&typeof b.shadow!=='boolean')
      || (b.columns!==undefined && (!Array.isArray(b.columns)||b.columns.length!==3||b.columns.some(x=>![1,2,3,4].includes(x))))
      || (b.crop!==undefined && ![0,25,50,75,100].includes(b.crop))
      || (b.images!==undefined && (!Array.isArray(b.images)||b.images.length>6||b.images.some(x=>typeof x!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(x)))) || typeof b.id!=='string' || !/^[a-z0-9-]{1,48}$/i.test(b.id) || ids.has(b.id)
      || typeof b.page!=='string' || !Object.prototype.hasOwnProperty.call({...pageNames,...c.pages},b.page) || !blockTypes.includes(b.kind)
      || typeof b.title!=='string' || b.title.length>100 || typeof b.body!=='string' || b.body.length>700
      || !['Plain','Tint','Outline'].includes(b.surface) || !['Left','Center'].includes(b.align)
      || !['Before','After'].includes(b.position) || typeof b.locked!=='boolean') return invalid()
    ids.add(b.id)
  }
  for(const b of c.blocks){
    let node=b
    for(let depth=0;node.parent!==undefined;depth++){
      const parent=c.blocks.find(p=>p.id===node.parent)
      if(!parent||parent.kind!=='Grid'||parent.page!==b.page||depth>=4) return invalid()
      node=parent
    }
  }
  return c
}

export function renderBlock(b:Block,escape:(s:string)=>string,editing:boolean,modern=false) {
  const title=escape(b.title),body=escape(b.body)
  const select=editing?'<button type="button" draggable="'+(!b.locked)+'" data-edit="'+b.id+'">Edit '+escape(b.title || b.kind)+'</button>'+(b.locked?'':'<span class="resize" aria-hidden="true"></span>'):''
  const text='<h2'+(editing&&!b.locked?' contenteditable="plaintext-only" data-inline="'+b.id+'"':'')+'>'+title+'</h2>'
  const content=b.kind==='Food pilot'?text+menuMarkup(b.id,b.body,escape,modern):
    b.kind==='FAQ'?'<details><summary>'+title+'</summary><p>'+body+'</p></details>':
    b.kind==='Steps'?text+'<ol>'+body.split('\n').filter(Boolean).map(s=>'<li>'+s+'</li>').join('')+'</ol>':
    text+'<p>'+body+'</p>'+(b.kind==='Enquiry'?
      '<form autocomplete="off"><label>Email <input required type="email" maxlength="160"></label> <label>Message <input required pattern=".*\\S.*" maxlength="300"></label> <button type="button">Check enquiry</button><p role="status"></p></form>':'')
  const style=[b.padding!==undefined?'padding:'+b.padding+'px':'',b.radius!==undefined?'border-radius:'+b.radius+'px':'',
    b.width?'width:'+b.width+'%':'',b.tint?'background:'+b.tint+'26':'',b.shadow?'box-shadow:0 12px 32px #14233826':''].filter(Boolean).join(';')
  return '<section class="block '+b.surface+' '+b.align+'"'+(style?' style="'+style+'"':'')+'>'+select+content+(b.images??[]).map(src=>'<img alt="'+title+'" style="width:100%;aspect-ratio:1.6;object-fit:cover;object-position:center '+(b.crop??50)+'%" src="'+src+'">').join('')+'</section>'
}
export const blockScript=`
document.querySelectorAll('[data-inline]').forEach(el=>el.onblur=()=>parent.postMessage({editBlock:el.dataset.inline,title:el.innerText.slice(0,100)},'*'))
document.querySelectorAll('.block form').forEach(form=>{
  const status=form.querySelector('[role=status]')
  form.oninput=()=>{status.textContent=''}
  form.onsubmit=e=>e.preventDefault()
  form.querySelector('button').onclick=()=>{
    if(form.reportValidity()) status.textContent='Preview only · Valid enquiry. Nothing sent or saved.'
  }
})
document.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>{
  parent.postMessage({editBlock:button.dataset.edit},'*')
})
`
