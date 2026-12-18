import { useState, useRef, useLayoutEffect } from 'react'
import { Download, Undo2, Redo2 } from 'lucide-react'
import { archive, creationFiles } from '../lib/creation'
import { designLimit, forms, validateEntry } from '../lib/work'
import type { Entry, Values } from '../lib/work'

export default function Creation({initial,history,save,cancel,disabled,generate,ready}:{
  initial:Values,history:Entry[],save:(data:Values)=>void,cancel:()=>void,disabled:boolean,
  generate:(question:string,layout:string,apply:(next:Values)=>void)=>void,ready:boolean
}) {
  const [steps,setSteps]=useState([initial])
  const [index,setIndex]=useState(0)
  const [width,setWidth]=useState(0)
  const [expanded,setExpanded]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const [full,setFull]=useState(false)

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
  const remaining=designLimit-question.length
  const [error,setError]=useState('')
  const d=steps[index]
  function update(next:Values) {
    if(disabled) return
    const updated=[...steps.slice(0,index+1),next].slice(-100)
    setSteps(updated);setIndex(updated.length-1);setError('')
  }
  function finish(download=false) {
    try {
      const valid=validateEntry('creation',d,[],'')
      if (!download) return save(valid)
      const a=document.createElement('a')
      a.href=URL.createObjectURL(archive(creationFiles(valid)))
      a.download='venture-source.zip'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    } catch (e) { setError((e as Error).message) }
  }
  const controls=<div className="tools-row">{[0,375,768,1200].map((n,i)=><button key={n} className="minor" aria-pressed={width===n} onClick={()=>setWidth(n)}>{['Fit','Phone · 375','Tablet · 768','Desktop · 1200'][i]}</button>)}</div>
  const groups:Record<string,string[]>={Brand:['name','layout','theme','accent','order'],Hero:['headline','description','cta'],Offerings:['items'],About:['about'],Contact:['contact']}
  return <div className="lab-panel glass">
    <p>Build a four-page site or an interactive prototype. Public copy is exported exactly as edited. Keep personal data out.</p>
    <div className="tools-row">
      <button className="minor" disabled={disabled} onClick={cancel}>Close editor</button>
      <button className="minor" disabled={disabled || !index} onClick={()=>setIndex(index-1)}><Undo2/>Undo</button>
      <button className="minor" disabled={disabled || index===steps.length-1} onClick={()=>setIndex(index+1)}><Redo2/>Redo</button>
      <button className="primary" disabled={disabled} onClick={()=>finish()}>Save version</button>
      <button className="minor" onClick={()=>finish(true)}><Download/>Export source ZIP</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {history.length>0 && <label>Version history · select to load into editor<select disabled={disabled} value="" onChange={e=>{
      const old=history.find(s=>s.version===+e.target.value)
      if(old) update(old.data)
    }}><option value="">Choose version…</option>{history.map(s=><option key={s.version} value={s.version}>v{s.version} · {new Date(s.at).toLocaleString()} · {s.model || 'Founder'}</option>)}</select></label>}
    <div className="tools-row">{Object.keys(groups).map(group=><button key={group} className="minor" aria-pressed={focus===group} onClick={()=>setFocus(group)}>{group}</button>)}</div>
    <div className="lab-fields">{groups[focus].map(key=>{
      const f=forms.creation[key]
      const control={disabled,value:d[key],onChange:(e:{target:{value:string}})=>update({...d,[key]:e.target.value})}
      return <label key={key}>{f.label}{f.choices?<select {...control}>{f.choices.map(v=><option key={v}>{v}</option>)}</select>:
        f.type==='textarea'?<textarea {...control} rows={3}/>:<input type={key==='accent'?'color':'text'} {...control}/>}</label>
    })}</div>
    <div className="tools-row">{controls}<button className="minor" onClick={()=>{setFull(true);dialog.current?.showModal()}}>Full screen</button></div>
    <Preview data={d} width={width}/>
    <dialog ref={dialog} aria-label="Full screen website preview" className="preview-dialog" onClose={()=>setFull(false)}>
      <div className="tools-row"><button className="minor" onClick={()=>dialog.current?.close()}>Close preview</button>{controls}</div>
      {full && <Preview data={d} width={width}/>}
    </dialog>
    <label>Generate a new version from a design brief<textarea rows={expanded?14:4} value={question} disabled={disabled}
      aria-invalid={remaining<0} aria-describedby="brief-count" onChange={e=>setQuestion(e.target.value)} placeholder="Describe the audience, message and features…"/></label>
    <div className="tools-row"><button className="minor" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Collapse':'Expand'} brief</button>
      <small id="brief-count" aria-live="polite">{question.length} / {designLimit}{remaining<0 && ' · Remove '+(-remaining)+' characters to generate.'}</small></div>
    <p>Generation uses saved knowledge and the selected experience. Save manual edits before generating. AI output becomes a separate version.</p>
    <button className="primary" disabled={remaining<0 || disabled || !ready || !question.trim()} onClick={()=>generate(question,d.layout,update)}>Generate with Ollama</button>
  </div>
}

function Preview({data,width}:{data:Values,width:number}) {
  const host=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({w:0,h:0})
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize({w:entry.contentRect.width,h:entry.contentRect.height}))
    observer.observe(host.current!)
    return ()=>observer.disconnect()
  },[])
  const scale=width ? Math.min(1,size.w/width) : 1
  return <div ref={host} className="preview-scroll">
    {size.w>0 && <iframe title="Creation preview" sandbox="allow-scripts" referrerPolicy="no-referrer"
      style={{width:width||size.w,height:Math.ceil(size.h/scale),transform:'scale('+scale+')',left:width?Math.max(0,(size.w-width)/2):0}}
      srcDoc={creationFiles(data,true)['index.html']}/>}
  </div>
}
