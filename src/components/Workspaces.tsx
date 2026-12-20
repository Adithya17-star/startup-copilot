import {demo,draftPrefix} from '../lib/runtime'
import { useState, lazy, Suspense } from 'react'
import { ArrowRight, Plus, Sparkles } from 'lucide-react'
import { forms, overdue, sizing, twin, validateEntry } from '../lib/work'
import type { Entry, Kind, Values } from '../lib/work'
import {allocation} from '../lib/memory'
import { currency } from '../lib/finance'
import { review } from '../lib/review'
import type { Venture } from '../lib/ventures'
import type { Decision, Topic } from '../lib/knowledge'
import { keys, topics } from '../lib/knowledge'
import type { Space, Destination } from '../lib/studio'
import { request } from '../lib/useLocalAI'
import type { AI } from '../lib/useLocalAI'
import type { Roadmap } from '../types'
import {industries,starter} from '../lib/industries'
import {Recall} from './Recall'
const Creation=lazy(()=>import('./Creation'))
import { FinancialLab } from './FinancialLab'

type Props = {venture:Venture, ai:AI, space?:Space, open?:(id:Destination)=>void, locked:boolean,
  dirty:(flag:boolean)=>void, decide:(decision:Decision)=>Promise<void>,roadmap:Roadmap}
const labels:Record<Kind,string> = {source:'Source',assumption:'Assumption',competitor:'Competitor',segment:'Segment',size:'Market sizing',
  swot:'SWOT',price:'Price observation',creation:'Project',scenario:'Scenario',snapshot:'Snapshot',actual:'Actuals',task:'Task',
  chat:'Conversation',research:'Synthesis',resolution:'Review note'}
const tabs: Record<Space,Kind[]> = {
  create:['creation'],evidence:['source','assumption'],review:['resolution'],scenarios:['scenario'],
  research:['competitor','segment','size','swot','price','research'],chat:['chat'],twin:['actual','snapshot'],execution:['task'],
}
const descriptions:Record<Space,string> = {
  create:'Design a multi-page site or interactive prototype. Preview and export the editable source locally.',
  evidence:'Record observations, interviews and experiments. Compare supporting and contrary sources before approving changes.',
  review:'Inspect rule-based warnings across saved drafts, evidence, decisions, scenarios and execution. Findings require judgment.',
  scenarios:'Model unit economics using your assumptions. Duplicate a scenario to compare alternatives.',
  research:'Build a market view from your sources. Entries without a source are hypotheses. No external browsing or automatic fact verification.',
  chat:demo?'Explore recorded decisions or see a sample recommendation. No live model is connected.':'Ask your local model about this venture. Replies are suggestions. Only you can approve actions.',
  twin:'A live view of decisions, observed operations and open risks. Save snapshots to track changes over time.',
  execution:'Turn roadmap milestones into owned tasks. A prerequisite must be done before dependent work starts.',
}
type Editor = {kind:Kind, data:Values, record?:string,history:Entry[]}
function defaults(kind:Kind,v:Venture) {
  if (kind==='creation') return newDesign(v)
  const values:Values={}
  for(const [key,f] of Object.entries(forms[kind])) values[key]=f.choices?.[0] ?? ''
  if(kind==='scenario') Object.assign(values,{cash:allocation(v.knowledge)?.free.toString() ?? v.context.capital?.amount.toString() ?? '',months:'12',rate:'0',churn:'0',growth:'0',fee:'0'})
  return values
}

function newDesign(v:Venture):Values {
  const k = v.knowledge
  return {name:v.name.slice(0,120),layout:'Website',theme:'Paper',accent:'#efb879',order:'Intro first',
    headline:(k.offering.value || v.name).slice(0,160),description:k.objective.value || '',
    items:k.planned.value || '',about:'',cta:'Explore',contact:''}
}

export default function Workspaces({venture:v,ai,space,open,locked,dirty,decide,roadmap}:Props) {
  const [tab,setTab]=useState<Partial<Record<Space,Kind>>>({})
  const [editor,setEditor]=useState<Editor>()
  const [draft,setDraft]=useState<{token:string,data:Values,apply:(next:Values)=>void}>()
  const [approval,setApproval]=useState<Entry>()
  const [topic,setTopic]=useState<Topic>('needs')
  const [value,setValue]=useState('')
  const [questions,setQuestions]=useState({chat:'',research:''})
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [pending,setPending]=useState(false)
  const [filter,setFilter]=useState('')
  if (!space && !editor && !approval) return null
  space ??= 'create'
  const current=space
  const kind=tab[space] ?? tabs[space][0]
  const entries=v.workspace.entries
  const all=(k:Kind)=>entries.filter(e=>e.kind===k)
  const records=all(kind)
  const disabled=locked || pending || ai.busy
  const issues=review(v)
  const digital=twin(v,entries)
  const sources=all('source')
  const modelTool=kind==='chat'||kind==='research' ? kind : null
  function close() {
    setEditor(undefined);setApproval(undefined);setDraft(undefined);dirty(false);setError('')
  }
  async function action(fn:()=>Promise<unknown>,notice='Saved locally') {
    if(disabled) return
    setPending(true);setError('');setMessage('')
    try { await fn();setMessage(notice) }
    catch(e) {setError(e instanceof Error?e.message:'Action failed. Try again.')}
    finally {setPending(false)}
  }
  function edit(type:Kind,data:Values={},record?:string) {
    void action(async()=>{
      const history = record ? await request('ventures/'+v.id+'/work/'+record) : []
      setEditor({kind:type,data:{...defaults(type,v),...data},record,history})
      dirty(true)
    },'')
  }
  function save(type:Kind,data:Values,record?:string) {
    void action(async()=>{
      if(type!=='snapshot') validateEntry(type,data,entries,record || '')
      await ai.work({kind:type,data,record})
      if(type==='creation'){
        try{
          const key='creation:'+v.id+':'+(record?record+':'+entries.find(e=>e.id===record)?.version:'new')
          if(localStorage.getItem(key)===JSON.stringify(data)) localStorage.removeItem(key)
        }catch { /* Browser storage is optional. */ }
      }
      close()
    })
  }
  function approve(entry:Entry) {
    setApproval(entry);setValue(entry.data.finding.slice(0,160));setError('');dirty(true)
  }
  function recordCard(entry:Entry) {
    const d=entry.data
    const size=entry.kind==='size'?sizing(d):null
    return <article key={entry.id} className="glass lab-panel">
      <div className="eyebrow">{labels[entry.kind]} · v{entry.version} · {entry.model || 'Founder'} · {new Date(entry.at).toLocaleString()}</div>
      <h3>{d.name}</h3>
      {entry.revision!==v.revision && <small>Recorded at knowledge v{entry.revision} · current v{v.revision}</small>}
      {overdue(entry) && <p className="notice">{entry.kind==='task'?'Overdue':'Review due'}</p>}
      {entry.kind==='creation'?<p>{d.layout} · {d.theme} · {d.headline}</p>:
      <dl className="facts">{Object.entries(forms[entry.kind]).filter(([key])=>key!=='name' && d[key]).map(([key,f])=>
        <div key={key}><dt>{f.label}</dt><dd>{f.link ? entries.find(e=>e.id===d[key])?.data.name :
          key==='url'?<a href={d.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{d.url}</a>:
          key==='summary'?<Snapshot text={d.summary}/>:d[key]}</dd></div>)}</dl>}
      {size && <p>TAM {currency(size.tam)} · SAM {currency(size.sam)} · SOM {currency(size.som)} per year</p>}
      {'source' in d && !d.source && <small>Unsourced · verify assumptions</small>}
      <div className="tools-row">
        {!['snapshot','chat','research'].includes(entry.kind) &&
          <button className="minor" disabled={disabled} onClick={()=>edit(entry.kind,d,entry.id)}>{entry.kind==='creation'?'Open editor':'Edit'}</button>}
        {['creation','scenario'].includes(entry.kind) && <button className="minor" disabled={disabled} onClick={()=>edit(entry.kind,{...d,name:d.name+' copy'})}>Duplicate</button>}
        {entry.kind==='source' && <button className="minor" disabled={disabled || overdue(entry)} onClick={()=>approve(entry)}>Review for knowledge</button>}
        {['chat','research','assumption'].includes(entry.kind) &&
          <button className="minor" disabled={disabled} onClick={()=>edit('task',{name:(d.next||d.test).slice(0,500),milestone:d.name.slice(0,180),
            assumption:entry.kind==='assumption'?entry.id:''})}>Review as task</button>}
        {entry.kind==='task' && d.state!=='Done' &&
          <button className="minor" disabled={disabled} onClick={()=>edit('task',{...d,state:'Done'},entry.id)}>Record outcome</button>}
      </div>
    </article>
  }

  const status=<>{error && <p role="alert">{error}</p>}<span role="status">{pending?'Working…':message}</span></>
  if(approval) return <div className="lab lab-panel glass">
    <h2>Approve a knowledge change</h2><p>{approval.data.name} · {approval.data.finding}</p>
    <label>Decision topic<select value={topic} onChange={e=>setTopic(e.target.value as Topic)}>
      {keys.map(key=><option key={key} value={key}>{topics[key]}</option>)}</select></label>
    <p>Current · {v.knowledge[topic].value || 'Unknown'}</p>
    <label>Proposed value<input value={value} maxLength={160} onChange={e=>setValue(e.target.value)}/></label>
    <p>This changes the shared brief and records your approval with source v{approval.version}. Review prior drafts afterwards.</p>
    {status}<div className="tools-row"><button className="minor" disabled={disabled} onClick={close}>Cancel</button>
      <button className="primary" disabled={disabled || !value.trim()} onClick={()=>action(async()=>{
        await decide({action:'confirm',key:topic,value,sourceId:approval.id,sourceVersion:approval.version});close()
      },'Decision approved')}>Approve change</button></div>
  </div>
  if(editor) {
    const {kind:type,data,record,history}=editor
    const replace=(next:Values)=>setEditor({...editor,data:next})
    if(type==='creation') return <div className="lab">{!ai.ready && <p>{ai.status} · Manual editing and export remain available.</p>}
      <Suspense fallback={<p role="status">Loading design tools…</p>}><Creation brief={[v.knowledge.offering.value,v.knowledge.customers.value,v.knowledge.revenue.value,v.knowledge.objective.value,v.name].join(' ')} settings={!demo&&ai.ready?ai.settings:undefined} draftKey={draftPrefix+v.id+':'+(record?record+':'+history[0]?.version:'new')} initial={data} history={history} save={values=>save(type,values,record)} cancel={close} disabled={disabled}
        proposed={draft?.data} discard={()=>{setDraft(undefined);setError('');setMessage('Draft discarded')}}
        approve={()=>action(async()=>{
          if(!draft) return
          const result=await ai.work({approval:draft.token})
          if('token' in result) throw Error('Approval not confirmed.')
          draft.apply(result.data)
          setDraft(undefined)
          setEditor({kind:type,record:result.id,data:result.data,history:[result,...history]})
        },'Generated version saved')}
        generate={(question,layout,preserve,apply)=>action(async()=>{
          const result=await ai.work({tool:'creation',question,layout,record,preserve,review:record?true:undefined})
          if('token' in result) { setDraft({...result,apply});return }
          apply(result.data)
          setEditor({kind:type,record:result.id,data:result.data,history:[result,...history]})
        },record?'Review suggested changes':'Generated version saved')} ready={ai.ready}/></Suspense>{status}</div>
    return <form className="lab lab-panel glass" onSubmit={e=>{e.preventDefault();save(type,data,record)}}>
      <h2>{record?'Edit':'New'} {labels[type]}</h2>
      {type==='scenario' && <p>Use a sale for retail, a billable job for services, gross order value for commission and monthly price per active subscriber for subscriptions. Growth applies to new demand. Processing fees apply to earned revenue.</p>}
      {type==='source' && <p>Use interview aliases. Do not enter credentials or private identifiers. Source quality is your assessment.</p>}
      {type==='size' && <p>TAM is potential buyers × annual spend. SAM applies reach to TAM. SOM applies capture to SAM.</p>}
      {history.length>1 && <label>Load earlier version<select value="" onChange={e=>{const version=history.find(h=>h.version===+e.target.value);if(version)replace(version.data)}}>
        <option value="">Choose version…</option>{history.map(h=><option key={h.version} value={h.version}>v{h.version} · {new Date(h.at).toLocaleString()}</option>)}</select></label>}
      <div className="lab-fields">{Object.entries(forms[type]).map(([key,f])=>{
        if(key==='proposal' || type==='snapshot' && key==='summary' || key==='rate' && data.model!=='Commission' || key==='churn' && data.model!=='Subscription') return null
        const props={value:data[key]??'',required:!f.optional,disabled,onChange:(e:{target:{value:string}})=>replace({...data,[key]:e.target.value})}
        const label=key==='price' && data.model==='Commission'?'Gross order value (₹)':f.label
        return <label key={key}>{label}{f.optional?' (optional)':''}
          {f.link?<select {...props}><option value="">None</option>{all(f.link).filter(e=>e.id!==record).map(e=><option key={e.id} value={e.id}>{e.data.name}</option>)}</select>:
            f.choices?<select {...props}>{f.choices.map(s=><option key={s}>{s}</option>)}</select>:
            f.type==='textarea'?<textarea rows={3} maxLength={2500} {...props}/>:<input type={f.type||'text'} step={f.type==='number'?'any':undefined} {...props}/>}
        </label>
      })}</div>
      {status}<div className="tools-row"><button type="button" disabled={disabled} className="minor" onClick={close}>Cancel</button>
      <button disabled={disabled} className="primary">Save {labels[type]}</button></div>
    </form>
  }
  return <div className="lab">
    <p>{descriptions[space]}</p>
    {locked && <p role="alert">Save your current edits before working here.</p>}
    <div className="tools-row">
      {tabs[space].length>1 && tabs[space].map(k=><button className="minor" key={k} aria-pressed={kind===k} onClick={()=>{
        setTab({...tab,[current]:k});setMessage('');setError('');setFilter('')
      }}>{labels[k]}</button>)}
      {kind==='creation' && <label>New industry demo<select disabled={disabled} value="" onChange={e=>{if(e.target.value)edit('creation',starter(+e.target.value))}}>
        <option value="">Choose a fictional starter…</option>{industries.map(([name],i)=><option key={name} value={i}>{name}</option>)}
      </select></label>}
      {!modelTool && <button className="primary" disabled={disabled} onClick={()=>edit(kind)}><Plus/>New {labels[kind]}</button>}
    </div>
    {status}
    {(space==='scenarios'||space==='twin') && <FinancialLab entries={entries} simulate={space==='twin'}/>}
    {space==='twin' && <>
      <article className="glass lab-panel"><h2>Operating state · {v.name}</h2><Snapshot text={JSON.stringify(digital)}/>
        <div className="tools-row"><button className="minor" onClick={()=>open?.('scenarios')}>Edit scenarios</button>
          <button className="minor" onClick={()=>open?.('review')}>{issues.length} checks to review</button></div></article>
    </>}
    {space==='review' && <><p>{issues.length} automated findings · review notes do not suppress active conflicts.</p>
      {issues.map((issue,i)=><article key={i} className="glass lab-panel"><div className="eyebrow">{issue.level} · {issue.topic}</div>
        <h3>{issue.reason}</h3><p>{issue.action}</p><button className="minor" disabled={disabled} onClick={()=>edit('resolution',{topic:issue.topic,name:issue.reason})}>Record review</button>
      </article>)}</>}
    {space==='evidence' && <div className="readings">
      <div><small>Sources</small><strong>{sources.length}</strong></div><div><small>Review due</small><strong>{digital.dueReviews}</strong></div>
      <div><small>Open risks</small><strong>{digital.unresolved}</strong></div>
    </div>}
    {space==='research' && <Research records={records} kind={kind}/>}
    {modelTool && <article className="lab-panel glass">
      <p>{ai.ready ? ai.settings.model : ai.status} · {sources.filter(s=>!overdue(s)).slice(0,4).length} recent source notes available</p>
      {kind==='research' && <p>Uses the four latest unexpired observations. Add interview notes or primary sources under Evidence.</p>}
      <label>{kind==='chat'?'Ask the Cofounder':'Research question'}<textarea rows={3} maxLength={500} value={questions[modelTool]}
        onChange={e=>setQuestions({...questions,[modelTool]:e.target.value})}/></label>
      <button className="primary" disabled={disabled || !ai.ready || !questions[modelTool].trim() || kind==='research' && !sources.some(e=>!overdue(e))}
        onClick={()=>action(async()=>{await ai.work({tool:modelTool,question:questions[modelTool]});setQuestions({...questions,[modelTool]:''})},'Response saved')}>
        <Sparkles/>{demo?(kind==='chat'?'Show sample response':'Summarize observations'):kind==='chat'?'Send locally':'Synthesize sources'}</button>
      {modelTool==='chat'&&<Recall v={v} question={questions.chat} setQuestion={text=>setQuestions({...questions,chat:text})}/>}
      <p>AI suggestions need review. No actions run automatically.</p>
    </article>}
    {space==='execution' && <>
      <details className="lab-panel glass"><summary>Convert roadmap milestones</summary>{roadmap.phases.map(phase=>
        <div key={phase.phase}><h3>{phase.title}</h3>{phase.milestones.map((m,i)=><button key={i} className="minor" disabled={disabled}
          onClick={()=>edit('task',{name:m.slice(0,500),milestone:phase.title.slice(0,180),topic:'roadmap',owner:'Founder'})}>{m}<ArrowRight/></button>)}</div>)}</details>
      <div className="readings">{[...new Set(records.map(e=>e.data.milestone))].map(m=>{
        const tasks=records.filter(e=>e.data.milestone===m)
        return <div key={m}><small>{m}</small><strong>{tasks.filter(e=>e.data.state==='Done').length} / {tasks.length} complete</strong>
          <p>{tasks.filter(overdue).length} overdue</p></div>
      })}</div>
      <div className="kanban">{forms.task.state.choices?.map(stage=><section key={stage}><h3>{stage} · {records.filter(e=>e.data.state===stage).length}</h3>
        {records.filter(e=>e.data.state===stage).sort((a,b)=>a.data.due.localeCompare(b.data.due)).map(e=>
          <article key={e.id} className="glass"><small>{e.data.priority} · {e.data.due}{overdue(e)?' · overdue':''}</small>
            <h4>{e.data.name}</h4>{e.data.outcome && <p>{e.data.outcome}</p>}<p>{e.data.owner} · {e.data.milestone}</p>
            {e.data.dependency && <p>After {entries.find(r=>r.id===e.data.dependency)?.data.name}</p>}
            <button className="minor" disabled={disabled} onClick={()=>edit('task',e.data,e.id)}>Edit task</button>
            <select aria-label={'Move '+e.data.name} value={stage} disabled={disabled} onChange={event=>{
              const state=event.target.value
              if(['Blocked','Done'].includes(state)) edit('task',{...e.data,state,outcome:''},e.id)
              else save('task',{...e.data,state},e.id)
            }}>{forms.task.state.choices?.map(option=><option key={option}>{option}</option>)}</select></article>)}
      </section>)}</div>
    </>}
    {records.length>0 && space!=='execution' && <><label>Filter saved {labels[kind].toLowerCase()} records<input type="search" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
      {records.filter(e=>Object.values(e.data).join(' ').toLowerCase().includes(filter.toLowerCase())).map(recordCard)}</>}
    {!records.length && <p>No saved {labels[kind].toLowerCase()} records for this venture.</p>}
  </div>
}

function Snapshot({text}:{text:string}) {
  const data=JSON.parse(text) as Record<string,string|number|null>
  return <span className="readings">{Object.entries(data).map(([key,value])=><span key={key}>
    <small>{key}</small><strong>{value===null?'Unknown':typeof value==='number' && ['cash','revenue','capital','expenses'].includes(key)?currency(value):value}</strong>
  </span>)}</span>
}

function Research({records,kind}:{records:Entry[],kind:Kind}) {
  if (!records.length) return null
  if(kind==='price') return <section className="lab-panel glass"><h2>Observed price range</h2>
    {[...new Set(records.map(e=>e.data.unit))].map(unit=>{
      const prices=records.filter(e=>e.data.unit===unit).map(e=>+e.data.price).sort((a,b)=>a-b)
      const mid=Math.floor(prices.length/2)
      return <p key={unit}>{unit} · {currency(prices[0])} – {currency(prices[prices.length-1])} · median {currency((prices[mid]+prices[prices.length-1-mid])/2)} · {prices.length} observations</p>
    })}</section>
  if(kind==='swot') return <div className="readings">{forms.swot.category.choices?.map(q=><div key={q}>
    <small>{q}</small>{records.filter(e=>e.data.category===q).map(e=><p key={e.id}>{e.data.name}</p>)}</div>)}</div>
  if(kind==='competitor'||kind==='segment') return <div className="table-scroll glass"><table><thead><tr>{Object.values(forms[kind]).map(f=><th key={f.label}>{f.label}</th>)}</tr></thead>
    <tbody>{records.map(e=><tr key={e.id}>{Object.keys(forms[kind]).map(k=><td key={k}>{k==='source'?e.data.source?'Linked':'Hypothesis':e.data[k]}</td>)}</tr>)}</tbody></table></div>
  return null
}
