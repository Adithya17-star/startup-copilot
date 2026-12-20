import {demo} from '../lib/runtime'
import {useEffect,useRef,useState} from 'react'
import {directions} from '../lib/directions'
import {localPlan,journeyPlan,applyPlan,type Change} from '../lib/designPatch'
import type {Composition} from '../lib/composition'
import type {Settings} from '../lib/local'
import {request} from '../lib/useLocalAI'

type Props={brief:string,history:string[],remember:(questions:string[])=>void,project:Composition,disabled:boolean,settings?:Settings,change:(next:Composition)=>void,preview:(next?:Composition)=>void}
export default function DesignTools({brief,history,remember,project,disabled,settings,change,preview}:Props){
  const [question,ask]=useState('')
  const [plan,setPlan]=useState<Change[]>([])
  const [off,exclude]=useState<number[]>([])
  const [busy,pending]=useState(false)
  const [message,notify]=useState('')
  const job=useRef<AbortController>()
  const prior=useRef(project)
  useEffect(()=>{
    if(prior.current!==project){
      job.current?.abort()
      prior.current=project
      setPlan([]);notify('')
    }
  },[project])
  const id=useRef(crypto.randomUUID())
  useEffect(()=>()=>job.current?.abort(),[])
  function suggest(changes:Change[],skip:number[]=[]){
    const selected=changes.filter((_,n)=>!skip.includes(n))
    try{
      const next=applyPlan(project,selected,id.current)
      preview(selected.length?next:undefined)
      exclude(skip);setPlan(changes)
      notify(!changes.length?'No supported changes found. Try a specific layout or font.':'Review the canvas before applying.')
    }catch(e){preview();setPlan([]);notify(e instanceof Error?e.message:'Invalid plan')}
  }
  async function generate(){
    const ctrl=new AbortController()
    job.current=ctrl;pending(true);notify('Planning locally…')
    try{
      const context=JSON.stringify({industry:project.industry,direction:project.direction,font:project.font,prior:history.slice(-2).map(s=>s.slice(0,140)),request:question})
      const result=await request('design-plan',ctrl.signal,{settings,question:context.slice(0,1500)})
      if(!ctrl.signal.aborted)suggest(result.changes)
    }catch{notify(ctrl.signal.aborted?'Cancelled':'No valid model response. Try local rules or retry.')}
    finally{pending(false)}
  }
  return <details className="design-tools">
    <summary>Design assistant</summary>
    <label>Design request<textarea rows={3} maxLength={700} placeholder="Keep colours and use an editorial layout" value={question} onChange={e=>ask(e.target.value)}/></label>
    <div className="tools-row">
      <button className="minor" disabled={disabled||busy||!question.trim()} onClick={()=>suggest(localPlan(question,project))}>Use local rules</button>
      {busy?<button className="minor" onClick={()=>job.current?.abort()}>Cancel plan</button>:
        !demo&&<button className="minor" disabled={!settings||disabled||!question.trim()} onClick={generate}>Ask local AI</button>}
    </div>
    {!settings && <small>{demo?'Use local rules in Public Demo.':'Select a connected model for AI plans.'}</small>}
    <label>Design direction<select value={project.direction??''} disabled={busy||disabled} onChange={e=>suggest([{key:'direction',value:e.target.value}])}>
      <option disabled value="">Existing layout</option>{directions.map(d=><option key={d}>{d}</option>)}</select></label>
    <button className="minor" disabled={busy||disabled} onClick={()=>suggest(journeyPlan(project,brief,question))}>Suggest for this journey</button>
    <p aria-live="polite">{message}</p>
    {plan.map(({key,value},n)=><label className="patch" key={key}>
      <input type="checkbox" checked={!off.includes(n)} onChange={e=>suggest(plan,e.target.checked?off.filter(i=>i!==n):[...off,n])}/>
      {key} → {value}</label>)}
    {plan.length>0 && <div className="tools-row"><button className="primary" disabled={disabled||busy||off.length===plan.length} onClick={()=>{
      const next=applyPlan(project,plan.filter((_,n)=>!off.includes(n)),id.current)
      change(next);preview();setPlan([]);notify('Applied to draft');id.current=crypto.randomUUID()
      if(question)remember([...history,question].slice(-4))
    }}>Apply selected</button><button className="minor" onClick={()=>{setPlan([]);preview();notify('Proposal discarded')}}>Reject plan</button></div>}
    {history.map((s,i)=><p key={i}>{s}</p>)}
  </details>
}
