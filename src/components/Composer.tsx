import { useRef, useState } from 'react'
import { BlockTools, PageTools } from './PageTools'
import { pilotMenu } from '../lib/foodPilot'
import { blockTypes, fonts, pageNames, type Page, type Block, type Composition } from '../lib/composition'

type Props={
  tools:React.ReactNode,
  project:Composition, disabled:boolean, page:Page, selectPage:(page:Page)=>void,
  selected:string, select:(id:string)=>void, change:(project:Composition)=>void
}

export default function Composer({tools,project,disabled,page,selectPage,selected,select,change}:Props) {
  const [type,setType]=useState<Block['kind']>('Story')
  const drag=useRef('')
  const {blocks}=project
  const layers=blocks.filter(b=>b.page===page)
  const active=layers.find(b=>b.id===selected)
  function commit(next:Block[]) { change({...project,blocks:next}) }
  function modify(patch:Partial<Block>) {
    if(!active) return
    commit(blocks.map(b=>b===active?{...b,...patch}:b))
  }
  function add(source?:Block,kind=type) {
    const id=crypto.randomUUID()
    const next:Block=source?{...source,id,locked:false}:
      {kind,id,page,title:kind==='Food pilot'?'BiteRoute · Demo menu':kind,body:kind==='Food pilot'?pilotMenu:'',
        surface:'Outline',align:'Left',position:'After',locked:false}
    commit([...blocks,next])
    select(id)
  }
  function move(from:string,to:string) {
    const a=blocks.findIndex(b=>b.id===from),b=blocks.findIndex(b=>b.id===to)
    if(disabled || a<0 || b<0 || blocks[a].page!==page || blocks[b].page!==page ||
      blocks[a].parent!==blocks[b].parent || blocks[a].position!==blocks[b].position || blocks[a].locked || blocks[b].locked) return
    const next=blocks.slice()
    ;[next[a],next[b]]=[next[b],next[a]]
    commit(next)
  }
  function group(position:Block['position']) {
    function flatten(parent?:string):Block[]{return layers.filter(b=>b.parent===parent&&(parent||b.position===position)).flatMap(b=>[b,...flatten(b.id)])}
    const rows=flatten()
    return rows.map(block=><div key={block.id} className="layer" style={{marginLeft:block.parent?16:0}} draggable={!disabled && !block.locked}
      onDragStart={()=>{drag.current=block.id}} onDragEnd={()=>{drag.current=''}}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(drag.current,block.id)}}>
      <button className="minor" aria-pressed={selected===block.id} onClick={()=>select(block.id)}>
        {block.locked?'Locked · ':''}{block.title || block.kind}</button>
      {[-1,1].map(offset=>{
        const siblings=rows.filter(b=>b.parent===block.parent && b.position===block.position)
        const target=siblings[siblings.indexOf(block)+offset]
        return <button key={offset} className="minor" disabled={block.locked || !target || target.locked}
          aria-label={'Move '+block.title+(offset<0?' up':' down')} onClick={()=>move(block.id,target.id)}>{offset<0?'↑':'↓'}</button>
      })}
    </div>)
  }
  return <><fieldset disabled={disabled} className="composer">
    <legend>Pages &amp; layers</legend>
    <label>Page<select value={page} onChange={e=>{selectPage(e.target.value as Page);select('')}}>
      {Object.entries({...pageNames,...project.pages}).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <PageTools project={project} page={page} change={change} go={p=>{selectPage(p);select('')}}/>
    <label>Type scale<select value={project.scale??100} onChange={e=>change({...project,scale:+e.target.value})}>{[80,100,120].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>
    <div className="lab-fields">
      <label>Heading font<select value={project.font} onChange={e=>change({...project,font:e.target.value as Composition['font']})}>
        {Object.keys(fonts).map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Block spacing<select value={project.spacing} onChange={e=>change({...project,spacing:e.target.value as Composition['spacing']})}>
        <option>Relaxed</option><option>Compact</option></select></label>
    </div>
    <details><summary>Project assets</summary>
      <p>Select a gallery to manage its images or reuse one in the selected gallery.</p>
      <div className="tools-row">{blocks.flatMap(b=>(b.images??[]).map((src,n)=>
        <button className="minor" key={b.id+n} onClick={()=>{
          if(active?.kind==='Gallery' && active!==b && !active.locked && (active.images?.length??0)<6)
            modify({images:[...(active.images??[]),src]})
          else {selectPage(b.page);select(b.id)}
        }}><img width="56" alt={b.title+' image '+(n+1)} src={src}/></button>))}</div>
      <button className="minor" disabled={blocks.length>=20} onClick={()=>add(undefined,'Gallery')}>Add gallery</button>
    </details>
    {group('Before')}
    <small>{pageNames[page]??project.pages?.[page]} · Base content</small>
    {group('After')}
    <div className="tools-row">
      <label>Component<select value={type} onChange={e=>setType(e.target.value as Block['kind'])}>
        {blockTypes.map(k=><option key={k}>{k}</option>)}</select></label>
      <button className="minor" disabled={blocks.length>=20} onClick={()=>add()}>Add block</button>
    </div>
    </fieldset><fieldset className="composer properties" disabled={disabled}><legend>Properties</legend>
    {tools}
    {!active && <p>Select a layer to edit its content and appearance.</p>}
    {active && <>
      <div className="tools-row">
        <button className="minor" onClick={()=>modify({locked:!active.locked})}>{active.locked?'Unlock':'Lock'} block</button>
        <button className="minor" disabled={blocks.length>=20} onClick={()=>add(active)}>Copy block</button>
        <button className="minor" disabled={active.locked||blocks.some(b=>b.parent===active.id)} onClick={()=>commit(blocks.filter(b=>b!==active))}>Remove block</button>
      </div>
      <fieldset disabled={active.locked} className="inspector">
        <details><summary>Size, colour & effects</summary>
          {(['padding','radius','width'] as const).map(k=><label key={k}>{k} · {active[k]??'Auto'}
            <input type="range" min={k==='width'?30:0} max={k==='width'?100:80} value={active[k]??(k==='width'?100:20)} onChange={e=>modify({[k]:+e.target.value})}/></label>)}
          <label>Surface tint<input type="color" value={active.tint??'#d5aa75'} onChange={e=>modify({tint:e.target.value})}/></label>
          <label className="patch"><input type="checkbox" checked={!!active.shadow} onChange={e=>modify({shadow:e.target.checked})}/>Drop shadow</label>
        </details>
        <BlockTools key={active.id} block={active} layers={layers} modify={modify}/>
        <label>Block title<input maxLength={100} value={active.title} onChange={e=>modify({title:e.target.value})}/></label>
        {active.kind==='Food pilot' && <p>Demo only · Up to 12 rows. Kitchen | Cuisine | Dish | Veg or Non-veg | Price in ₹</p>}
        <label>{active.kind==='Steps'?'Steps · one per line':'Block text'}<textarea rows={active.kind==='Food pilot'?9:3} maxLength={700} value={active.body} onChange={e=>modify({body:e.target.value})}/></label>
        <div className="lab-fields">
          <label>Base content placement<select value={active.position} onChange={e=>modify({position:e.target.value as Block['position']})}>
            <option value="Before">Before base</option><option value="After">After base</option></select></label>
          <label>Surface<select value={active.surface} onChange={e=>modify({surface:e.target.value as Block['surface']})}>
            <option>Plain</option><option>Tint</option><option>Outline</option></select></label>
          <label>Alignment<select value={active.align} onChange={e=>modify({align:e.target.value as Block['align']})}>
            <option>Left</option><option>Center</option></select></label>
        </div>
      </fieldset>
    </>}
  </fieldset></>
}
