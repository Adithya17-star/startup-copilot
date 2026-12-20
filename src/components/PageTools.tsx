import {useState,useRef,useEffect} from 'react'
import {pageNames,type Block,type Composition} from '../lib/composition'

function cloneBlocks(rows:Block[],page:string) {
  const ids=new Map(rows.map(b=>[b.id,crypto.randomUUID()]))
  return rows.map(b=>({...b,page,id:ids.get(b.id)!,parent:b.parent?ids.get(b.parent):undefined}))
}

export function PageTools({project,page,change,go}:{project:Composition,page:string,change:(c:Composition)=>void,go:(p:string)=>void}){
  const [name,setName]=useState('')
  const pages={...project.pages}
  const [section,setSection]=useState('')
  const custom=!!pages[page]
  function reusable(){
    const root=project.blocks.find(b=>b.id===section)
    if(!root) return []
    const group=[root]
    for(const parent of group) group.push(...project.blocks.filter(b=>b.parent===parent.id))
    return group
  }
  const rows=project.blocks.filter(b=>b.page===page)
  function add(copy:boolean){
    const id='page'+crypto.randomUUID().replace(/-/g,'').slice(0,12)
    change({...project,pages:{...pages,[id]:name.trim()},blocks:copy?[...project.blocks,...cloneBlocks(rows,id)]:project.blocks})
    go(id);setName('')
  }
  return <details><summary>Manage navigation</summary>
    <label>Page name<input maxLength={48} value={name} onChange={e=>setName(e.target.value)}/></label>
    <div className="tools-row">
      <button className="minor" disabled={!name.trim()||Object.keys(pages).length>=8} onClick={()=>add(false)}>Create page</button>
      <button className="minor" disabled={!name.trim()||Object.keys(pages).length>=8||rows.length+project.blocks.length>20} onClick={()=>add(true)}>Copy layers to new page</button>
      {custom && <>
        <button className="minor" disabled={!name.trim()} onClick={()=>change({...project,pages:{...pages,[page]:name.trim()}})}>Rename page</button>
        <button className="minor" onClick={()=>change({...project,pages:{[page]:pages[page],...pages}})}>First custom link</button>
        <button className="minor" disabled={rows.some(b=>b.locked)} onClick={()=>{
          if(!window.confirm('Remove page and its blocks from this draft?')) return
          delete pages[page]
          change({...project,pages,blocks:project.blocks.filter(b=>b.page!==page)})
          go('home')
        }}>Remove page</button>
      </>}
    </div>
    <label>Reuse section<select value={section} onChange={e=>setSection(e.target.value)}>
      <option value="">Choose a section…</option>
      {project.blocks.filter(b=>!b.parent).map(b=><option key={b.id} value={b.id}>{pageNames[b.page]??pages[b.page]} · {b.title}</option>)}
    </select></label>
    <button className="minor" disabled={!reusable().length || reusable().length+project.blocks.length>20}
      onClick={()=>change({...project,blocks:[...project.blocks,...cloneBlocks(reusable(),page)]})}>Insert independent copy</button>
    </details>
}

async function optimize(file:File) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8000000) throw Error()
  const source=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,960/Math.max(source.width,source.height))
    canvas.width=Math.max(1,Math.round(source.width*scale))
    canvas.height=Math.max(1,Math.round(source.height*scale))
    canvas.getContext('2d')!.drawImage(source,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg',.78)
  }finally{source.close()}
}

export function BlockTools({block,layers,modify}:{block:Block,layers:Block[],modify:(patch:Partial<Block>)=>void}){
  const [error,setError]=useState('')
  const current=useRef(block)
  useEffect(()=>{current.current=block;return ()=>{current.current={...block}}},[block])
  const images=block.images??[]
  return <>
    <label>Container<select value={block.parent??''} onChange={e=>modify({parent:e.target.value||undefined})}>
      <option value="">Page</option>
      {layers.filter(b=>b.kind==='Grid'&&b!==block&&!b.locked).map(b=><option key={b.id} value={b.id}>{b.title}</option>)}
    </select></label>
    {block.kind==='Grid' && ['Desktop','Tablet','Mobile'].map((device,i)=>{
      const columns=[...(block.columns??[3,2,1])]
      return <label key={device}>{device} columns<select value={columns[i]} onChange={e=>{columns[i]=+e.target.value;modify({columns})}}>
        {[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
    })}
    {block.kind==='Gallery' && <>
      <label>Upload images<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={async e=>{
        const files=Array.from(e.target.files??[])
        if(files.length+images.length>6){setError('Use up to six images.');return}
        try{const added=await Promise.all(files.map(optimize));if(current.current!==block) return;modify({images:[...images,...added]});setError('')}
        catch{setError('Use JPEG, PNG or WebP up to 8 MB each.')}
      }}/></label>
      <label>Vertical crop<input type="range" min="0" max="100" step="25" value={block.crop??50} onChange={e=>modify({crop:+e.target.value})}/></label>
      {images.map((src,i)=><div key={i}><img width="80" alt={'Image '+(i+1)} src={src}/>
        <label>Replace image {i+1}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{
          const file=e.target.files?.[0]
          if(!file)return
          try{const replacement=await optimize(file);if(current.current!==block)return;modify({images:images.map((v,j)=>i===j?replacement:v)});setError('')}
          catch{setError('Choose a valid image up to 8 MB.')}
        }}/></label>
        <button className="minor" onClick={()=>modify({images:images.filter((_,j)=>i!==j)})}>Remove image {i+1}</button></div>)}
      {error&&<p role="alert">{error}</p>}
    </>}
  </>
}
