import {useRef,useState} from 'react'
import {relations,type BrainNode,type Graph} from '../lib/brain'
import {Minus,Plus,Scan,Focus} from 'lucide-react'

type Props={graph:Graph,node:BrainNode,select:(id:string)=>void}
const label=(s:string)=>s.length>21?s.slice(0,20)+'…':s
const human=(s:string)=>s.replace(/_/g,' ').toLowerCase()
export default function BrainMap({graph:g,node,select}:Props){
  const [search,find]=useState('')
  const [entity,filter]=useState('')
  const [relation,relate]=useState('')
  const [depth,expand]=useState(1)
  const [focus,isolate]=useState(false)
  const [offset,shift]=useState(0)
  const [view,move]=useState({x:0,y:0,z:1})
  const drag=useRef<{x:number,y:number}>()
  const all=[...g.nodes.values()]
  const links=g.related(node.id).filter(e=>!relation||relation===e.type)
  const direct=links.map(e=>g.other(node.id,e))
  const second=depth>1?direct.filter(n=>n.kind!=='Venture').flatMap(n=>g.related(n.id).map(e=>g.other(n.id,e))):[]
  const pool=focus||relation?direct:search||entity?all:[...direct,...second]
  const visible=[...new Set(pool)].filter(n=>n!==node&&(!entity||entity===n.kind)&&
    (!search||(n.label+' '+n.value+' '+n.kind).toLowerCase().includes(search.toLowerCase())))
  const priority=(n:BrainNode)=>links.some(e=>e.type==='CONTRADICTS'&&g.other(node.id,e)===n)?5:
    n.kind==='Historical revision'?0:n.kind==='Workspace'?1:n.value?3:2
  visible.sort((a,b)=>priority(b)-priority(a))
  const current=visible.slice(offset,offset+8)
  const reset=()=>move({x:0,y:0,z:1})
  function choose(id:string){select(id);shift(0);find('');filter('');relate('');reset()}
  const zoom=(amount:number)=>move({...view,z:Math.min(2.6,Math.max(.6,view.z+amount))})
  const spots=[[340,54],[548,109],[568,228],[548,347],[340,402],[132,347],[112,228],[132,109]]
  const points=current.map((n,i)=>{
    const [x,y]=spots[Math.floor(i*8/current.length)]
    const edge=links.find(e=>g.other(node.id,e)===n)
    const conflict=edge&&['CONTRADICTS','INVALIDATES','BLOCKS'].includes(edge.type)
    return {n,x,y,edge,color:conflict?'#ff9282':edge?.type==='BELONGS_TO'?'#abafe0':'#6be4d4'}
  })
  return <>
    <div className="brain-filters">
      <label>Search entities<input type="search" value={search} onChange={e=>{find(e.target.value);shift(0)}}/></label>
      <label>Entity<select value={entity} onChange={e=>{filter(e.target.value);shift(0)}}><option value="">All types</option>
        {[...new Set(all.map(n=>n.kind))].sort().map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Relationship<select value={relation} onChange={e=>{relate(e.target.value);shift(0)}}><option value="">All links</option>
        {relations.map(k=><option value={k} key={k}>{human(k)}</option>)}</select></label>
    </div>
    <div className="brain-tools">
      <button aria-label="Zoom out" onClick={()=>zoom(-.2)}><Minus/></button>
      <button aria-label="Zoom in" onClick={()=>zoom(.2)}><Plus/></button>
      <button onClick={reset}><Scan/>Fit</button>
      <button aria-pressed={focus} onClick={()=>{isolate(!focus);shift(0)}}><Focus/>Focus</button>
      <button disabled={!!relation} onClick={()=>{isolate(false);expand(depth===1?2:1);shift(0)}}>{depth===1?'Expand related':'Direct links'}</button>
    </div>
    <svg className="brain-map" viewBox="0 0 680 456" tabIndex={0} aria-label="Knowledge graph. Arrow keys pan. Tab to select a node." role="group"
      onKeyDown={e=>{
        if(e.key.startsWith('Arrow')){
          e.preventDefault()
          move({...view,x:view.x+(e.key==='ArrowLeft'?-27:e.key==='ArrowRight'?27:0),y:view.y+(e.key==='ArrowUp'?-27:e.key==='ArrowDown'?27:0)})
        }
      }}
      onPointerDown={e=>{
        if((e.target as Element).closest('[role=button]'))return
        e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY}
      }}
      onPointerMove={e=>{
        if(!drag.current||!e.currentTarget.hasPointerCapture(e.pointerId))return
        const scale=680/e.currentTarget.clientWidth
        move({...view,x:view.x+(e.clientX-drag.current.x)*scale,y:view.y+(e.clientY-drag.current.y)*scale})
        drag.current={x:e.clientX,y:e.clientY}
      }} onPointerUp={()=>{drag.current=undefined}}>
      <defs><pattern id="brainDots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#b7cbea30"/></pattern></defs>
      <rect width="100%" height="100%" fill="url(#brainDots)"/>
      <g transform={'translate('+(340+view.x)+' '+(228+view.y)+') scale('+view.z+') translate(-340 -228)'}>
        <circle cx="340" cy="228" r="172" fill="none" stroke="#d8bb8a30" strokeDasharray="3 7"/>
        {points.map(({n,x,y,edge,color})=>{
          if(!edge)return null
          const t=edge.from===node.id ? .6 : .4
          return <g key={n.id} stroke={color}><line x1="340" y1="228" x2={x} y2={y} opacity=".65"/>
            <path d="M-5 -4L2 0L-5 4" fill="none" strokeWidth="2" transform={'translate('+(340+(x-340)*t)+' '+(228+(y-228)*t)+') rotate('+(Math.atan2(y-228,x-340)*180/Math.PI+(edge.from===node.id?0:180))+')'}/></g>
        })}
        <circle cx="340" cy="228" r="86" fill="#f8be5b0d" stroke="#f8be5b40"/>
        <circle cx="340" cy="228" r="73" fill="#302735" stroke="#ffcd85"/>
        <text x="340" y="219" fill="#ffcc83" textAnchor="middle" fontSize="12">{node.kind}</text>
        <text x="340" y="243" fill="white" textAnchor="middle" fontSize="13">{label(node.label).slice(0,18)}</text>
        {points.map(({n,x,y,edge,color})=><g key={n.id} role="button" tabIndex={0} aria-label={'Inspect '+n.label}
          transform={'translate('+x+' '+y+')'} onClick={()=>choose(n.id)}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(n.id)}}}>
          <title>{n.label+' · '+(edge?.why??'Search or expanded result')}</title>
          <rect x="-86" y="-31" width="172" height="62" rx="15" fill="#151f35" stroke={color}/>
          <text fill={color} y="-7" textAnchor="middle" fontSize="12">{edge?human(edge.type):n.kind}</text>
          <text fill="white" y="15" textAnchor="middle" fontSize="13">{label(n.label)}</text>
        </g>)}
      </g>
    </svg>
    <div className="brain-tools"><small aria-live="polite">{visible.length?offset+1:0}–{Math.min(offset+8,visible.length)} of {visible.length}</small>
      <button disabled={!offset} onClick={()=>shift(offset-8)}>Previous</button><button disabled={offset+8>=visible.length} onClick={()=>shift(offset+8)}>Next</button>
    </div>
    <details className="node-list"><summary>Equivalent list · {visible.length}</summary>
      {visible.map(n=><button key={n.id} onClick={()=>choose(n.id)}>{n.label} · {n.kind}</button>)}</details>
  </>
}
