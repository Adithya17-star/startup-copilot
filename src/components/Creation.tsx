import {demo} from '../lib/runtime'
import { useState, useRef, useLayoutEffect, useEffect, useMemo } from 'react'
import DesignTools from './DesignTools'
import type {Settings} from '../lib/local'
import Composer from './Composer'
import { composition, type Page } from '../lib/composition'
import { Download, Undo2, Redo2 } from 'lucide-react'
import { packageSite, creationFiles } from '../lib/creation'
import { designLimit, forms, validateEntry } from '../lib/work'
import type { Entry, Values } from '../lib/work'

export default function Creation({brief,settings,draftKey,initial,history,save,cancel,disabled,generate,ready,proposed,approve,discard}:{
  proposed?:Values,approve:()=>void,discard:()=>void
  brief:string,settings?:Settings,draftKey:string,initial:Values,history:Entry[],save:(data:Values)=>void,cancel:()=>void,disabled:boolean,
  generate:(question:string,layout:string,preserve:Values,apply:(next:Values)=>void)=>void,ready:boolean
}) {
  const [steps,setSteps]=useState([initial])
  const [index,setIndex]=useState(0)
  const [width,setWidth]=useState(0)
  const [expanded,setExpanded]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const [full,setFull]=useState(false)
  const [immersive,setImmersive]=useState(false)
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function sync(){setImmersive(!!panel.current && document.fullscreenElement===panel.current.parentElement)}
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  async function toggleEditor() {
    try {
      if(immersive) await document.exitFullscreen()
      else {
        await panel.current?.parentElement?.requestFullscreen()
        setLayers(true)
      }
    } catch { setError('Full-screen editing is unavailable. Hide navigation to expand the canvas.') }
  }

  useLayoutEffect(()=>{
    if(!full) return
    const modal=dialog.current
    const dismiss=(event:MessageEvent)=>{
      const frame=modal?.querySelector('iframe')
      if(frame && event.source===frame.contentWindow && event.origin==='null' && event.data==='close-creation-preview') modal?.close()
    }
    window.addEventListener('message',dismiss)
    return ()=>window.removeEventListener('message',dismiss)
  },[full])
  const [focus,setFocus]=useState('Brand')
  const [question,setQuestion]=useState('')
  const [turns,setTurns]=useState<string[]>([])
  const remaining=designLimit-question.length
  const [error,setError]=useState('')
  const d=steps[index]
  const [comparison,compare]=useState<Entry>()
  const [recovery,setRecovery]=useState<Values|undefined>(()=>{
    try {
      const draft=JSON.parse(localStorage.getItem(draftKey)??'null')
      if(!draft||Object.keys(draft).some(k=>!(k in forms.creation))||Object.values(draft).some(v=>typeof v!=='string')) return
      composition(draft.components)
      if(Object.keys(initial).every(k=>draft[k]===initial[k]) && draft.components===initial.components) return
      if(Object.keys(forms.creation).every(k=>k==='components'||typeof draft[k]==='string')) return draft
    } catch { return }
  })
  const [autosave,setAutosave]=useState('')
  useEffect(()=>{
    if(recovery||steps.length===1) return
    const timer=setTimeout(()=>{
      try{
        localStorage.setItem(draftKey,JSON.stringify(d))
        setAutosave('Draft saved in this browser')
      }catch{setAutosave('Local storage unavailable. Save a version.')}
    },500)
    return ()=>clearTimeout(timer)
  },[draftKey,d,recovery,steps.length])
  const [layers,setLayers]=useState(false)
  const [page,setPage]=useState<Page>('home')
  const [selected,select]=useState('')
  const [instructions,remember]=useState<string[]>([])
  const [candidate,preview]=useState<ReturnType<typeof composition>>()
  const project=useMemo(()=>composition(d.components),[d.components])
  function selectBlock(id:string,title?:string,swap?:string,resize?:number) {
    const block=project.blocks.find(b=>b.id===id)
    if(block) {
      setPage(block.page);select(id)
      if(block.locked)return
      const target=project.blocks.find(b=>b.id===swap)
      if(target && !target.locked && target.page===block.page && target.parent===block.parent && target.position===block.position)
        update({...d,components:JSON.stringify({...project,blocks:project.blocks.map(b=>b===target?block:b===block?target:b)})})
      if(typeof resize==='number' && Number.isInteger(resize) && resize>=30 && resize<=100)
        update({...d,components:JSON.stringify({...project,blocks:project.blocks.map(b=>b===block?{...b,width:resize}:b)})})
      if(typeof title==='string' && title.length<=100 && title!==block.title)
        update({...d,components:JSON.stringify({...project,blocks:project.blocks.map(b=>b===block?{...b,title}:b)})})
    }
  }
  const copyKeys=['name','headline','description','cta','items','about']
  const [replace,setReplace]=useState<Record<string,boolean>>({})
  const canReplace=(key:string)=>replace[key] ?? (!history.length && !initial.about && d[key]===initial[key])
  const preserve=Object.fromEntries(Object.entries(d).filter(([key,value])=>
    key!=='layout' && (!copyKeys.includes(key) || (!!value.trim() && !canReplace(key)))))
  function update(next:Values) {
    if(disabled) return
    try { composition(next.components) }
    catch { setError('Check nesting (four levels), block count and image size (850 KB encoded).');return }
    preview(undefined)
    setAutosave('Saving browser draft…')
    const updated=[...steps.slice(0,index+1),next].slice(next.components?.length>50000?-25:-100)
    setSteps(updated);setIndex(updated.length-1);setError('')
  }
  async function finish(download=false) {
    try {
      const valid=validateEntry('creation',d,[],'')
      if (!download) return save(valid)
      const a=document.createElement('a')
      a.href=URL.createObjectURL(await packageSite(creationFiles(valid)))
      a.download='venture-source.zip'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    } catch (e) { setError((e as Error).message) }
  }
  const controls=<div className="tools-row">{[0,375,768,1200].map((n,i)=><button key={n} className="minor" aria-pressed={width===n} onClick={()=>setWidth(n)}>{['Fit','Phone · 375','Tablet · 768','Desktop · 1200'][i]}</button>)}</div>
  const groups:Record<string,string[]>={Brand:['name','layout','theme','accent','order'],Hero:['headline','description','cta'],Offerings:['items'],About:['about'],Contact:['contact']}
  if(proposed) return <div ref={panel} className="lab-panel glass">
    <h2>Review generated copy</h2>
    <p>Only the changes below will replace your draft. Approval saves a new version with your current design. Review expires in 15 minutes.</p>
    {copyKeys.every(key=>d[key]===proposed[key]) && <p>No copy changes proposed.</p>}
    {copyKeys.filter(key=>d[key]!==proposed[key]).map(key=><section key={key}>
      <h3>{forms.creation[key].label}</h3>
      <div className="readings"><div><small>Current</small><p>{d[key] || 'Empty'}</p></div>
        <div><small>Proposed</small><p>{proposed[key]}</p></div></div>
    </section>)}
    <div className="tools-row"><button className="minor" disabled={disabled} onClick={discard}>Discard draft</button>
      <button className="primary" disabled={disabled} onClick={approve}>Approve and save version</button></div>
    <Preview data={proposed} width={width}/>
  </div>
  return <div ref={panel} className="lab-panel glass">
    <p>Build a four-page site or an interactive prototype. Public copy is exported exactly as edited. Keep personal data out.</p>
    <div className="tools-row">
      <button className="minor" disabled={disabled} onClick={cancel}>Close editor</button>
      <button className="minor" disabled={disabled || !index} onClick={()=>{preview(undefined);setIndex(index-1)}}><Undo2/>Undo</button>
      <button className="minor" disabled={disabled || index===steps.length-1} onClick={()=>{preview(undefined);setIndex(index+1)}}><Redo2/>Redo</button>
      <button className="primary" disabled={disabled} onClick={()=>finish()}>Save version</button>
      <button className="minor" aria-expanded={layers} onClick={()=>{preview(undefined);setLayers(!layers)}}>{layers?'Close layers':'Edit layers'}</button>
      {typeof document!=='undefined' && document.fullscreenEnabled &&
        <button className="minor" onClick={toggleEditor}>{immersive?'Exit expanded editor':'Expand editor'}</button>}
      <button className="minor" onClick={()=>finish(true)}><Download/>Export source ZIP</button>
      {immersive && <small role="status">{candidate?'Previewing proposal':autosave||'Ready'}</small>}
    </div>
    {recovery?<div className="tools-row"><p>Earlier browser draft available. Review before replacing the editor.</p>
      <button className="minor" disabled={disabled} onClick={()=>{update(recovery);setRecovery(undefined)}}>Recover draft</button>
      <button className="minor" disabled={disabled} onClick={()=>{localStorage.removeItem(draftKey);setRecovery(undefined)}}>Discard recovery</button>
    </div>:<small>{autosave}</small>}
    {history.length>0 && <details><summary>Compare revisions</summary>
      <select aria-label="Compare with version" value={comparison?.version??''} onChange={e=>compare(history.find(h=>h.version===+e.target.value))}>
        <option value="">Choose revision</option>{history.map(h=><option key={h.version} value={h.version}>v{h.version}</option>)}</select>
      {comparison && Object.keys(forms.creation).filter(k=>comparison.data[k]!==d[k]).map(k=><p key={k}>{forms.creation[k].label} · {k==='components'?'Layout or assets changed':(comparison.data[k]||'Empty')+' → '+(d[k]||'Empty')}</p>)}
    </details>}
    {error && <p role="alert">{error}</p>}
    {history.length>0 && <label>Version history · select to load into editor<select disabled={disabled} value="" onChange={e=>{
      const old=history.find(s=>s.version===+e.target.value)
      if(old) { setReplace({});update({components:'',...old.data}) }
    }}><option value="">Choose version…</option>{history.map(s=><option key={s.version} value={s.version}>v{s.version} · {new Date(s.at).toLocaleString()} · {s.model || 'Founder'}</option>)}</select></label>}
    <details className="base-settings" open={!layers}>
    <summary>Brand &amp; base content</summary>
    <div className="tools-row">{Object.keys(groups).map(group=><button key={group} className="minor" aria-pressed={focus===group} onClick={()=>setFocus(group)}>{group}</button>)}</div>
    <div className="lab-fields">{groups[focus].map(key=>{
      const f=forms.creation[key]
      const control={disabled,value:d[key],onChange:(e:{target:{value:string}})=>update({...d,[key]:e.target.value})}
      return <label key={key}>{f.label}{f.choices?<select {...control}>{f.choices.map(v=><option key={v}>{v}</option>)}</select>:
        f.type==='textarea'?<textarea {...control} rows={3}/>:<input type={key==='accent'?'color':'text'} {...control}/>}</label>
    })}</div>
    </details>
    <div className="tools-row">{controls}<button className="minor" onClick={()=>{setFull(true);dialog.current?.showModal()}}>Full screen</button></div>
    <div className={layers?'compose-grid':'canvas-only'}>
      {layers && <Composer tools={<DesignTools brief={brief} history={instructions} remember={remember} key={index} project={project} settings={settings} disabled={disabled}
        change={next=>update({...d,components:JSON.stringify(next)})} preview={preview}/>} project={project} disabled={disabled} page={page} selectPage={setPage} selected={selected}
        select={select} change={next=>update({...d,components:JSON.stringify(next)})}/>}
      <Preview data={candidate?{...d,components:JSON.stringify(candidate)}:d} width={width} editing={layers?page:undefined} selected={selected} select={selectBlock}/>
    </div>
    <dialog ref={dialog} aria-label="Full screen website preview" className="preview-dialog" onClose={()=>setFull(false)}>
      <div className="tools-row"><button className="minor" onClick={()=>dialog.current?.close()}>Close preview</button>{controls}</div>
      {full && <Preview data={d} width={width}/>}
    </dialog>
    {turns.length>0 && <details><summary>Recent edit requests</summary>{turns.map((turn,i)=><p key={i}>{turn}</p>)}</details>}
    <label>Generate a new version from a design brief<textarea rows={expanded?14:4} value={question} disabled={disabled}
      aria-invalid={remaining<0} aria-describedby="brief-count" onChange={e=>setQuestion(e.target.value)} placeholder="Describe the audience, message and features…"/></label>
    <div className="tools-row"><button className="minor" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Collapse':'Expand'} brief</button>
      <small id="brief-count" aria-live="polite">{question.length} / {designLimit}{remaining<0 && ' · Remove '+(-remaining)+' characters to generate.'}</small></div>
    <fieldset className="copy-options" disabled={disabled}>
      <legend>{demo?'Allow sample copy to replace':'Allow AI to replace'}</legend>
      {copyKeys.map(key=><label key={key}><input type="checkbox" checked={!d[key].trim() || canReplace(key)}
        disabled={!d[key].trim()} onChange={e=>setReplace({...replace,[key]:e.target.checked})}/>{forms.creation[key].label}</label>)}
    </fieldset>
    <p>Blank fields will be filled. Design and contact stay unchanged. {history.length?'Review suggestions before saving.':'Generation saves the first version.'}</p>
    <button className="primary" disabled={remaining<0 || disabled || !ready || !question.trim() || copyKeys.every(k=>k in preserve)}
      onClick={()=>{
        const fields=copyKeys.filter(k=>!(k in preserve))
        const context=JSON.stringify({prior:turns.slice(-2).map(t=>t.slice(0,180)),
          edit:fields,current:Object.fromEntries(fields.map(k=>[k,d[k]?.slice(0,180)]))})
        const brief=history.length && context.length+question.length+1<=designLimit?question+'\n'+context:question
        generate(brief,d.layout,preserve,next=>{setTurns([...turns,question].slice(-5));setReplace({});update(next)})
      }}>{demo?'Generate sample copy':'Generate with Ollama'}</button>
  </div>
}

function Preview({data,width,editing,select,selected}:{data:Values,selected?:string,width:number,editing?:Page,select?:(id:string,title?:string,swap?:string,resize?:number)=>void}) {
  const host=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({w:0,h:0})
  useEffect(()=>{
    if(!editing || !select) return
    const receive=(event:MessageEvent)=>{
      if(event.origin==='null' && event.source===host.current?.querySelector('iframe')?.contentWindow &&
        typeof event.data?.editBlock==='string') select(event.data.editBlock,event.data.title,event.data.swap,event.data.resize)
    }
    window.addEventListener('message',receive)
    return ()=>window.removeEventListener('message',receive)
  },[editing,select])
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize({w:entry.contentRect.width,h:entry.contentRect.height}))
    observer.observe(host.current!)
    return ()=>observer.disconnect()
  },[])
  function sync(){if(editing)host.current?.querySelector('iframe')?.contentWindow?.postMessage({selected},'*')}
  useEffect(()=>{
    if(editing)host.current?.querySelector('iframe')?.contentWindow?.postMessage({selected},'*')
  },[editing,selected])
  const scale=width ? Math.min(1,size.w/width) : 1
  return <div ref={host} className="preview-scroll">
    {size.w>0 && <iframe title="Creation preview" sandbox="allow-scripts" referrerPolicy="no-referrer"
      style={{width:width||size.w,height:Math.ceil(size.h/scale),transform:'scale('+scale+')',left:width?Math.max(0,(size.w-width)/2):0}}
      onLoad={sync} srcDoc={creationFiles(data,true,editing)['index.html']}/>}
  </div>
}
