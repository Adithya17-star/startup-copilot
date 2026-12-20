import {useEffect,useState} from 'react'
import {diff,latestNotes,explore,recommendations,type Action,type Memo,type Moment} from '../lib/timeMachine'
import {keys,topics,type Topic} from '../lib/knowledge'
import type {Graph} from '../lib/brain'
import type {Venture} from '../lib/ventures'
import type {Edit} from '../lib/memory'
import {overdue} from '../lib/work'
import {request} from '../lib/useLocalAI'

type Props={v:Venture,disabled:boolean,run:(c:Action)=>Promise<boolean>}
const date=(s:string)=>new Date(s).toLocaleString()
function useMoment(id:string,revision:number){
  const [state,show]=useState<Moment>()
  const [error,report]=useState('')
  useEffect(()=>{
    const ctrl=new AbortController()
    report('')
    request('ventures/'+id+'/moment/'+revision,ctrl.signal).then(value=>{if(!ctrl.signal.aborted)show(value)})
      .catch(()=>{if(!ctrl.signal.aborted)report('This snapshot could not be reconstructed.')})
    return ()=>ctrl.abort()
  },[id,revision])
  return {state:state?.owner===id&&state?.revision===revision?state:undefined,error}
}
const value=(s?:string)=>s||'Unknown'
export function TimeMachine({v,disabled,run}:Props){
  const events=v.memory?.events??[]
  const [from,setFrom]=useState(Math.max(1,v.revision-1)),[to,setTo]=useState(v.revision)
  const a=useMoment(v.id,from),b=useMoment(v.id,to)
  const [reason,explain]=useState(''),[chosen,select]=useState<Topic[]>([])
  function change(n:number,side:'from'|'to'){
    select([]);explain('')
    if(side==='from')setFrom(n);else setTo(n)
  }
  const left=a.state,right=b.state
  const rows=left&&right?diff(left,right):[]
  const set=(k:Topic)=>select(chosen.includes(k)?chosen.filter(x=>x!==k):[...chosen,k])
  return <div className="brain-card">
    <div className="eyebrow">Time Machine · Saved knowledge</div>
    <h3>Compare revisions</h3>
    <div className="rev-strip" aria-label="Timeline revisions">{events.map(e=><button key={e.revision} onClick={()=>change(e.revision,'from')} aria-pressed={from===e.revision}>
      <strong>v{e.revision}</strong><small>{e.changes.length} {e.changes.length===1?'change':'changes'}</small></button>)}</div>
    <div className="pairing">{(['from','to'] as const).map(side=><label key={side}>{side==='from'?'Earlier snapshot':'Comparison snapshot'}
      <select value={side==='from'?from:to} onChange={e=>change(+e.target.value,side)}>
        {events.map(e=><option key={e.revision} value={e.revision}>v{e.revision} · {date(e.at)}</option>)}</select></label>)}</div>
    {!left||!right?<p role="status">{a.error||b.error||'Reading the saved snapshots…'}</p>:<>
      <small>Read-only at the instant of each save. Work entered afterward, even under the same revision, is excluded. Earlier unsaved drafts, historical display names and unrecorded reasons cannot be recovered.</small>
      <div className="diff-list">{rows.map(({key,from:f,to:t,type})=><article key={key}>
        <div className="eyebrow">{type} · {topics[key]}</div>
        <div className="pairing"><p>v{from} · {value(f.value)}<small>{f.state}</small></p><p>v{to} · {value(t.value)}<small>{t.state}</small></p></div>
        <small>Reason for the second value · {events.find(e=>e.revision===t.revision)?.note?.reason||'Not recorded'}</small>
      </article>)}</div>
      {!rows.length&&<p>No differences in the saved fields.</p>}
      <div className="pairing">{[left,right].map((s,index)=><div key={index}>
        <h4>At revision {s.revision}</h4>
        <details><summary>Inspect saved knowledge</summary>{keys.map(k=><p key={k}>{topics[k]} · {value(s.facts[k].value)}<small>{s.facts[k].state} · {s.facts[k].origin}</small></p>)}</details>
        <details open><summary>Evidence and assumptions</summary>
          {!s.records.some(e=>['source','assumption'].includes(e.kind))&&<small>None recorded by this point.</small>}
          {s.records.filter(e=>['source','assumption'].includes(e.kind)).map(e=>{
            const refuted=v.memory?.refutations?.[e.id]
            return <article key={e.id}><b>{e.data.name}</b><small>Work v{e.version} · {e.data.method||e.data.state}</small>
              <p>{e.data.finding||e.data.test}</p><small>{e.data.limits}</small>
              {e.kind==='assumption'&&refuted&&refuted>e.version&&e.data.state!=='Refuted'&&<p className="warn">Later refuted · work v{refuted}</p>}</article>
          })}</details>
        <details><summary>Other work and generated sections</summary>
          {s.records.filter(e=>!['source','assumption'].includes(e.kind)).map(e=><p key={e.id}>{e.kind} · {e.data.name} · work v{e.version}</p>)}
          {s.sections.map(r=><p key={r.section}>{r.section} · result {r.resultRevision} · {r.model}</p>)}
          <small>Metadata only for generated sections. Websites, chats and drafts are outside this view.</small></details>
      </div>)}</div>
      {from<v.revision&&<details><summary>Restore selected decisions from v{from}</summary>
        <p>Choose values to copy into a new revision. Original evidence stays in its historical context. An unknown value clears the current answer.</p>
        {keys.filter(k=>left.facts[k].value!==v.knowledge[k].value).map(k=><label key={k} className="tick">
          <input type="checkbox" checked={chosen.includes(k)} onChange={()=>set(k)}/>{topics[k]} · {value(v.knowledge[k].value)} → {value(left.facts[k].value)}</label>)}
        <label>Restoration reason<input maxLength={500} value={reason} onChange={e=>explain(e.target.value)}/></label>
        <button className="primary" disabled={disabled||!chosen.length||!reason.trim()} onClick={async()=>{
          if(await run({op:'restore',selected:chosen,revisionFrom:from,reason,approved:true})){select([]);explain('');setTo(v.revision+1)}
        }}>Approve restoration</button></details>}
    </>}
  </div>
}

export function Journal({v,disabled,run}:Props){
  const [id,edit]=useState(''),[category,kind]=useState<Memo['category']>('Preference'),[text,write]=useState(''),[source,link]=useState('')
  const verified=v.workspace.entries.filter(e=>e.kind==='source'&&!overdue(e)&&v.memory?.verified[e.id+'@'+e.version])
  function clear(){edit('');kind('Preference');write('');link('')}
  return <>
    <div className="brain-columns"><div className="brain-card">
      <div className="eyebrow">Founder memory</div><h3>{id?'Correct this entry':'What should we remember?'}</h3>
      <label>Memory type<select value={category} disabled={!!id} onChange={e=>{kind(e.target.value as Memo['category']);link('')}}>
        {['Preference','Lesson','Constraint','Question'].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Memory note<textarea rows={3} maxLength={500} value={text} onChange={e=>write(e.target.value)}/></label>
      {category==='Lesson'&&<label>Verified observation<select value={source} onChange={e=>link(e.target.value)}>
        <option value="">Verify an observation in Evidence first</option>{verified.map(e=><option key={e.id} value={e.id}>{e.data.name} · v{e.version}</option>)}</select></label>}
      <div className="brain-tools"><button className="primary" disabled={disabled||!text.trim()||category==='Lesson'&&!verified.some(e=>e.id===source)} onClick={async()=>{
        if(await run({op:'remember',category,id,text,source}))clear()
      }}>{id?'Save correction':'Save memory'}</button><button onClick={clear}>Clear</button></div>
      <small>Notes inform the Cofounder. Change an operational decision through Interview. Corrections retain earlier versions.</small>
    </div><div className="brain-card"><h3>Active memories</h3>
      {!latestNotes(v).length&&<p>No saved notes yet.</p>}
      {latestNotes(v).map(n=><article key={n.id}><small>{n.category} · {date(n.at)} {n.version?'· Source v'+n.version:''}</small>
        <p>{n.text}</p><div className="brain-tools">
          <button disabled={disabled} onClick={()=>{edit(n.id);kind(n.category);write(n.text);link(n.source)}}>Correct</button>
          <button disabled={disabled} onClick={async()=>{if(await run({op:'archive',id:n.id}))clear()}}>Archive</button></div>
      </article>)}</div></div>
    <div className="brain-card"><h3>Long-term records</h3>
      <details><summary>Corrections and archived memories</summary>{v.memory?.journal.map((n,i)=><p key={i}>{date(n.at)} · {n.archived?'Archived':n.category} · {n.text}</p>)}</details>
      <details><summary>Previous experiments</summary>{v.workspace.entries.filter(e=>e.kind==='source'&&e.data.method==='Experiment').map(e=><p key={e.id}>{e.data.name} · {e.data.finding} · v{e.version}</p>)}<small>See Timeline for earlier source versions.</small></details>
      <details><summary>Decisions, constraints and rejected alternatives</summary>
        {v.memory?.events.map(ev=><div key={ev.revision}>
          {ev.changes.filter(c=>c.to.state==='confirmed'||['constraints','financialLimits','questions'].includes(c.key)).map(c=><p key={c.key}>v{ev.revision} · {topics[c.key]} · {value(c.to.value)}<small>{ev.note?.reason||'No recorded reason'}</small></p>)}
          {ev.note?.alternatives&&<p>Rejected · {ev.note.alternatives}</p>}</div>)}
        {v.proposals.filter(p=>p.status==='rejected').map(p=><p key={p.id}>{p.value} · {p.model} · v{p.revision}</p>)}</details>
    </div>
  </>
}

export function Explorer({v,g,disabled,run}:Props&{g:Graph}){
  const [draft,update]=useState<Edit[]>([]),[title,name]=useState(''),[id,load]=useState('')
  const [chosen,select]=useState<Topic[]>([]),[reason,explain]=useState('')
  const saved=v.memory?.alternatives??[]
  const active=saved.find(a=>a.id===id)
  function reset(){update([]);select([]);explain('');load('');name('')}
  const edits=active?.edits??draft
  const subset=active&&chosen.length>0
  const report=explore(v,g,subset?edits.filter(e=>chosen.includes(e.key)):edits)
  const used=edits.map(e=>e.key)
  const choices=keys.filter(k=>!used.includes(k))
  const [field,setField]=useState<Topic>('capital')
  const next=choices.includes(field)?field:choices[0]
  return <>
    <div className="brain-card">
      <div className="eyebrow">Decision explorer · Current v{v.revision}</div>
      <h3>What if we changed the plan?</h3>
      <p>Hypothetical only. Baseline records stay unchanged until you approve selected values.</p>
      <label>Saved alternatives<select value={id} onChange={e=>{reset();load(e.target.value)}}>
        <option value="">New alternative</option>{saved.map(a=><option key={a.id} value={a.id}>{a.title} · v{a.base}</option>)}</select></label>
      {active&&active.base!==v.revision&&<p className="warn">The baseline changed since v{active.base}. Compare against current values before approving.</p>}
      {!active&&<div className="brain-tools">
        <label>Topic to change<select value={next} onChange={e=>setField(e.target.value as Topic)}>{choices.map(k=><option key={k} value={k}>{topics[k]}</option>)}</select></label>
        <button disabled={draft.length>=8} onClick={()=>update([...draft,{key:next,value:''}])}>Add change</button>
        {!draft.length&&<button onClick={()=>update(['capital','deadline','revenue'].map(k=>({key:k as Topic,value:''})))}>Compare funding, timing and revenue</button>}
      </div>}
      {edits.map((e,i)=><div key={e.key} className="pairing alternative">
        <div><small>Current · {topics[e.key]}</small><strong>{value(v.knowledge[e.key].value)}</strong></div>
        {active?<label className="tick"><input type="checkbox" disabled={v.knowledge[e.key].value===e.value} checked={chosen.includes(e.key)} onChange={event=>select(event.target.checked?[...chosen,e.key]:chosen.filter(k=>k!==e.key))}/>{e.value}</label>:
          <label>Alternative · {topics[e.key]}<input maxLength={160} value={e.value} onChange={event=>update(draft.map((x,j)=>i===j?{...x,value:event.target.value}:x))}/></label>}
        {!active&&<button aria-label={'Remove '+topics[e.key]} onClick={()=>update(draft.filter((_,n)=>n!==i))}>Remove</button>}
      </div>)}
      {edits.length>0&&<>
        {subset&&<small>Showing impacts for the {chosen.length} selected changes only.</small>}
        {report.error&&<p className="warn">{report.error}</p>}
        <div className="pairing">
          <div><h4>Potential conflicts</h4>{report.conflicts.map(c=><p className="warn" key={c}>{c}</p>)}{!report.conflicts.length&&<small>No conflict detected by these rules.</small>}</div>
          <div><h4>Suggested investigations</h4>{report.checks.map(c=><p key={c}>{c}</p>)}<small>Missing · {report.missing.join(', ')||'No additional gaps identified'}</small></div>
        </div>
        <details open><summary>Affected work · {report.effects.length}</summary>
          <div className="impact-list">{report.effects.map(r=><div key={r.node.id}><b>{r.node.label}</b><small>{r.depth===1?'Direct':'Indirect'} · {r.node.kind} · {r.why}</small></div>)}</div>
        </details>
        {!active?<><label>Alternative name<input value={title} maxLength={90} onChange={e=>name(e.target.value)}/></label>
          <div className="brain-tools"><button className="primary" disabled={disabled||!!report.error||!title.trim()} onClick={async()=>{
            if(await run({op:'alternate',title,edits}))reset()
          }}>Save alternative</button><button onClick={reset}>Discard draft</button></div></>:<>
          <label>Promotion reason<input value={reason} maxLength={500} onChange={e=>explain(e.target.value)}/></label>
          <small>Only checked changes will enter the next knowledge revision.</small>
          <div className="brain-tools"><button className="primary" disabled={disabled||!!report.error||!reason.trim()||!chosen.length} onClick={async()=>{
            if(await run({op:'promote',id,selected:chosen,reason,approved:true}))reset()
          }}>Approve selected changes</button>
          <button disabled={disabled} onClick={async()=>{if(window.confirm('Discard this saved alternative?')&&await run({op:'discard',id}))reset()}}>Discard alternative</button></div></>}
      </>}
    </div>
  </>
}

export function Suggestions({v,run,disabled}:Props){
  const items=recommendations(v)
  return <>
    <h3>Recommended next steps</h3>
    <p>Based on saved records. Nothing is assigned until you approve an activity.</p>
    {!items.length&&<p>No additional recommendations from current records.</p>}
    {items.map(s=><article key={s.id} className="brain-card">
      <div className="eyebrow">{s.topic} · {s.refs.join(' / ')}</div>
      <h3>{s.title}</h3><p>{s.why}</p>
      <div className="pairing"><div><b>Potential impact</b><p>{s.impact}</p><b>Prerequisite</b><p>{s.requires}</p></div>
        <div><b>Uncertainty</b><p>{s.uncertain}</p><b>Suggested action</b><p>{s.next}</p></div></div>
      <details><summary>Plan this activity</summary>
        <form onSubmit={async e=>{
          e.preventDefault()
          const form=new FormData(e.currentTarget)
          await run({op:'schedule',id:s.id,approved:true,mode:form.get('mode') as 'Research'|'Execution',due:String(form.get('due')),owner:String(form.get('owner'))})
        }}>
          <label>Activity type<select name="mode"><option>Research</option><option>Execution</option></select></label>
          <div className="pairing"><label>Activity owner<input name="owner" required maxLength={160}/></label><label>Due date<input name="due" required type="date"/></label></div>
          <button className="primary" disabled={disabled}>Approve activity in Execution Center</button>
        </form>
      </details>
    </article>)}
  </>
}
