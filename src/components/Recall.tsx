import {demo} from '../lib/runtime'
import {useState,useEffect,useRef} from 'react'
import {request} from '../lib/useLocalAI'
import type {Venture} from '../lib/ventures'
import type {Edit} from '../lib/memory'
import type {Settings} from '../lib/local'
import {topics} from '../lib/knowledge'

const prompts=['Why did I choose my current business model?','What changed since my previous revision?','Which assumptions have insufficient evidence?','What decisions are blocking my launch?','What should I investigate before investing?','Which previous recommendations were rejected?']
export function Recall({v,question,setQuestion}:{v:Venture,question:string,setQuestion:(text:string)=>void}){
  const [result,show]=useState<{type:string,text:string,reference:string}[]>([])
  const [key,setKey]=useState('')
  const [message,status]=useState('')
  const active=useRef(0)
  const token=[v.id,v.revision,v.workspace.version,v.memory?.version,question].join(':')
  async function find(){
    const id=++active.current
    setKey(token);show([]);status('Looking up records…')
    try{
      const data=await request('ventures/'+v.id+'/recall',undefined,{revision:v.revision,question})
      if(active.current!==id)return
      show(data.records);status('From saved records · no inference')
    }catch{if(active.current===id)status('Could not read this revision. Reopen the venture and retry.')}
  }
  return <div className="recall">
    <label>Business memory<select value={prompts.includes(question)?question:''} onChange={e=>setQuestion(e.target.value)}>
      <option value="">Choose a question or type above</option>{prompts.map(p=><option key={p}>{p}</option>)}</select></label>
    <button className="minor" disabled={!question.trim()} onClick={find}>Check business memory</button>
    {token===key&&<><p role="status">{message}</p>{result.map((r,i)=><article key={i}><b>{r.type}</b><p>{r.text}</p><small>{r.reference}</small></article>)}</>}
  </div>
}
type Extracted=Edit&{kind:string}
export function InterviewExtract({v,answer,settings,preview}:{v:Venture,answer:string,settings?:Settings,preview:(edits:Edit[])=>void}){
  const [rows,update]=useState<Extracted[]>([])
  const [message,status]=useState('')
  const [busy,pending]=useState(false)
  const [selected,select]=useState<string[]>([])
  const [requestId,start]=useState(0)
  useEffect(()=>{
    if(!requestId||!settings)return
    const ctrl=new AbortController()
    pending(true);status('Reading your statement locally…');update([]);select([])
    request('ventures/'+v.id+'/recall',ctrl.signal,{question:answer,settings,revision:v.revision}).then(data=>{
      if(!ctrl.signal.aborted){update(data.items);status('AI suggestions · compare each quote with your statement. Uncertainty stays open.')}
    }).catch(()=>{if(!ctrl.signal.aborted)status('No valid extraction. Preview impact still works without AI.')})
      .finally(()=>{if(!ctrl.signal.aborted)pending(false)})
    return ()=>ctrl.abort()
  },[requestId,settings,answer,v.id,v.revision])
  const chosen=rows.filter(row=>selected.includes(row.key))
  const edits=chosen.map(({key,value,kind})=>kind==='statement'||kind==='contradiction'?{key,value}:
    {key:kind==='assumption'?'assumptions' as const:'questions' as const,value:answer.trim().replace(/\s+/g,' ')})
  const conflict=new Set(edits.map(e=>e.key)).size!==edits.length||edits.some(e=>e.value.length>160)
  return <div>
    {settings?<button disabled={busy||!answer.trim()} onClick={()=>start(requestId+1)}>Extract with local AI</button>:<small>{demo?'Public Demo uses the manual interview and rule-based preview.':'Manual review is available. Connect a local model for optional extraction.'}</small>}
    <small role="status">{message}</small>
    {rows.map(r=><label className="tick" key={r.key}><input type="checkbox" checked={selected.includes(r.key)} onChange={e=>select(e.target.checked?[...selected,r.key]:selected.filter(k=>k!==r.key))}/>
      {topics[r.key]} · {r.kind} · “{r.value}”
      {v.knowledge[r.key].value&&v.knowledge[r.key].value!==r.value?' · Current answer differs':''}</label>)}
    {conflict&&<small>Choose one item per field and keep uncertain statements under 161 characters.</small>}
    {rows.length>0&&<button disabled={!edits.length||conflict} onClick={()=>preview(edits)}>Review selected suggestions</button>}
  </div>
}
