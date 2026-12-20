import {useState,useMemo,useRef,useEffect} from 'react'
import {ArrowUpRight,Network,History,Compass,Layers,MessageCircle,AlertTriangle} from 'lucide-react'
import {projectGraph,type Graph,type BrainNode,trust} from '../lib/brain'
import {reviewQueue,impact} from '../lib/impact'
import {questions,allocation,rupees,extractAnswer,type BrainCommand,type Edit} from '../lib/memory'
import {topics,keys,knowledgeQuestion,proposalReview,type Topic,type Decision} from '../lib/knowledge'
import {review} from '../lib/review'
import {overdue} from '../lib/work'
import type {Venture} from '../lib/ventures'
import {TimeMachine,Journal,Explorer,Suggestions} from './TimeMachine'
import {InterviewExtract} from './Recall'
import type {Action} from '../lib/timeMachine'
import type {Settings} from '../lib/local'
import BrainMap from './BrainMap'

type Props={settings?:Settings,v:Venture,save:(d:Decision)=>Promise<void>,disabled:boolean,onDirty:(dirty:boolean)=>void,close:()=>void}
const tabs={Overview:Compass,Graph:Network,Evidence:Layers,Timeline:History,Interview:MessageCircle,'Risks & reviews':AlertTriangle,Memory:Layers,Alternatives:Network,Recommendations:Compass}
type Tab=keyof typeof tabs
const date=(s:string)=>new Date(s).toLocaleString()
const short=(s:string)=>s.length>100?s.slice(0,99)+'…':s
const linkName=(s:string)=>s.replace(/_/g,' ').toLowerCase()
type Payload<T>=T extends BrainCommand?Omit<T,'version'|'work'|'action'>:never
type Command=Payload<BrainCommand>
function Inspector({node:n,g,choose,edit}:{node:BrainNode,g:Graph,choose:(id:string)=>void,edit:(k:Topic)=>void}){
  const links=g.related(n.id)
  const affected=g.walk(n.id,'dependents')
  const evidence=links.filter(e=>['SUPPORTS','CONTRADICTS','VALIDATES','INVALIDATES'].includes(e.type))
  const others=links.filter(e=>!evidence.includes(e)&&e.type!=='BELONGS_TO')
  const render=(rows:typeof links)=>rows.map(e=><button className="brain-link" key={e.from+e.type+e.to} onClick={()=>choose(g.other(n.id,e).id)}>
    <strong>{e.from===n.id?'→':'←'} {g.other(n.id,e).label}</strong><small>{linkName(e.type)} · {e.why}</small></button>)
  return <aside className="brain-card brain-inspect" aria-label="Entity inspector">
    <div className="eyebrow">{n.kind}</div><h3>{n.label}</h3>
    <p>{n.value||'No answer recorded'}</p><p className="trust">{n.trust}</p>
    <small>{n.origin} · Revision {n.revision}{n.version?' · Record v'+n.version:''}<br/>{date(n.at)}</small>
    {n.topic&&n.id===g.id(n.topic)&&<button className="primary" onClick={()=>edit(n.topic!)}>Preview a change</button>}
    <h4>Evidence &amp; conflicts</h4>{evidence.length?render(evidence):<small>No direct evidence attached</small>}
    <h4>Dependent records · {affected.length}</h4>
    {affected.slice(0,6).map(({node,why})=><button className="brain-link" key={node.id} onClick={()=>choose(node.id)}>{node.label}<small>{why}</small></button>)}
    <details><summary>Connections &amp; decisions · {others.length}</summary>{render(others)}</details>
    <button onClick={()=>choose(g.id('root'))}>Return to venture</button>
  </aside>
}
function Timeline({v,g}:{v:Venture,g:Graph}){
  const events=v.memory?.events??[]
  const record=(id:string,version?:number)=>v.workspace.entries.some(e=>e.id===id&&e.version===version)
    ?g.nodes.get(g.id('work:'+id))?.label??'Unknown record':'Historical record'
  return <>
    <h3>Decision history</h3>
    <ol className="brain-time">{[...events].reverse().map(ev=>{
      const note=ev.note,p=v.proposals.find(x=>x.id===note?.proposal)
      return <li key={ev.revision} className="brain-card">
        <small>Revision {ev.revision} · {date(ev.at)}</small>
        <h3>{ev.revision===1?'Initial brief':note?.action&&!p?note.action:p?'Proposal · '+note?.action:ev.changes.map(c=>topics[c.key]).join(' · ')||'Brief reviewed'}</h3>
        {p&&<p>{p.value} · {p.model} · {p.section}</p>}
        {ev.changes.map(({key,from,to})=><p key={key}><b>{topics[key]}</b> · {from?.value||'Unknown'} → {to.value||'Unknown'}<br/>
          <small>{to.state==='confirmed'?'Founder approved':to.state} · {to.origin}{to.sourceId?' · '+record(to.sourceId,to.sourceVersion)+' v'+to.sourceVersion:''}</small></p>)}
        {note?.statement&&<blockquote>{note.statement}</blockquote>}
        <p>Reason · {note?.reason||'Not recorded'}</p>
        {note?.alternatives&&<p>Alternatives declined · {note.alternatives}</p>}
        {note?.assumption&&<p>Assumption · {record(note.assumption,note.assumptionVersion)} v{note.assumptionVersion} · Now {v.workspace.entries.find(e=>e.id===note.assumption)?.data.state}</p>}
        {!!note?.affected?.length&&<details><summary>Affected at approval · {note.affected.length}</summary>
          {note.affected.map(id=><p key={id}>{g.nodes.get(id)?.label??'Earlier record'}</p>)}</details>}
      </li>
    })}</ol></>
}
export default function VentureBrain({settings,v,save,disabled,onDirty,close}:Props){
  const previous=useRef<Graph>()
  const g=useMemo(()=>projectGraph(v,previous.current),[v])
  useEffect(()=>{previous.current=g},[g])
  const [tab,open]=useState<Tab>('Overview')
  const [selected,pick]=useState(g.id('root'))
  const [topic,ask]=useState<Topic>()
  const [answer,write]=useState('')
  const [edits,preview]=useState<Edit[]>([])
  const [message,notify]=useState('')
  const [source,attach]=useState('')
  const [assumption,test]=useState('')
  const [reason,explain]=useState('')
  const [alternatives,decline]=useState('')
  const node=g.nodes.get(selected)??g.nodes.get(g.id('root'))!
  const waiting=useMemo(()=>questions(v),[v])
  const queue=useMemo(()=>reviewQueue(v,g),[v,g])
  const risks=useMemo(()=>review(v),[v])
  const key=topic??waiting[0]?.key
  const fact=key&&v.knowledge[key]
  const amounts=allocation(v.knowledge,edits)
  const sources=v.workspace.entries.filter(e=>e.kind==='source')
  const assumptions=v.workspace.entries.filter(e=>e.kind==='assumption')
  const dirty=!!(answer||reason||edits.length||alternatives||source||assumption)
  function reset(){
    write('');preview([]);attach('');test('');explain('');decline('');onDirty(false);ask(undefined)
  }
  function change(text:string){write(text);preview([]);onDirty(!!(text||source||assumption||reason||alternatives))}
  function edit(k:Topic){ask(k);open('Interview');notify('')}
  function choose(id:string){pick(id);open('Graph');notify('')}
  async function run(command:Action){
    try{
      await save({...command,action:'brain',version:v.memory?.version??0,work:v.workspace.version})
      notify(command.op==='schedule'?'Activity approved · see Execution Center':command.op==='restore'||command.op==='promote'?'New knowledge revision saved':'Saved · baseline knowledge unchanged')
      return true
    }catch(e){notify(e instanceof Error?e.message:'Could not save');return false}
  }
  const tools={v,run,disabled}
  async function commit(command:Command){
    try{
      await save({...command,action:'brain',version:v.memory?.version??0,work:v.workspace.version})
      reset();notify(command.op==='verify'?'Observation checked for this source version':command.op==='skip'?'Question saved for later':command.op==='review'?'Review recorded · original content preserved':'Decision saved')
    }catch(e){notify(e instanceof Error?e.message:'Could not save')}
  }
  const conflict=edits.some(e=>v.knowledge[e.key].value&&v.knowledge[e.key].value!==e.value)
  const moneyKeys=edits.some(e=>['capital','financialLimits'].includes(e.key))
  const list=(nodes:BrainNode[])=>nodes.map(n=><button key={n.id} className="brain-link" onClick={()=>choose(n.id)}><b>{n.label} ↗</b><small>{short(n.value)||n.trust}</small></button>)
  return <section className="brain" aria-label="Venture Brain">
    <div className="brain-title"><div><div className="eyebrow">Venture Brain · Revision {v.revision}</div><h2>{v.name}</h2></div>
      <button disabled={dirty} onClick={close}>Knowledge list</button></div>
    <nav aria-label="Venture Brain views">{(Object.keys(tabs) as Tab[]).map(t=>{
      const Icon=tabs[t]
      return <button key={t} disabled={dirty&&tab!==t} aria-pressed={tab===t} onClick={()=>{open(t);notify('')}}><Icon/>{t}</button>
    })}</nav>
    <div role="status">{message}</div>
    {tab==='Overview'&&<>
      <div className="brain-stats">{([['Mapped entities',g.nodes.size,'Graph'],['Evidence',sources.length,'Evidence'],['Open questions',waiting.length,'Interview'],['Review queue',queue.length,'Risks & reviews']] as const).map(([title,n,t])=>
        <button key={title} onClick={()=>open(t)}><strong>{n}</strong>{title}<ArrowUpRight/></button>)}</div>
      <div className="brain-columns"><div className="brain-card constellation">
        <div className="eyebrow">Decision map · {g.edges.size} links</div><h3>Explore the connections</h3>
        <p>Follow a decision from its source to the work it informs.</p>
        <button className="primary" onClick={()=>choose(g.id('capital'))}><Network/>Explore dependencies</button>
        <div className="brain-orbit" aria-hidden="true">{[0,1,2,3,4,5].map(i=><i key={i} style={{transform:'rotate('+i*60+'deg)'}}/>)}</div>
      </div>
      <div className="brain-card"><div className="eyebrow">Next question</div>
        {waiting[0]?<><h3>{knowledgeQuestion(waiting[0].key,v.knowledge)}</h3><p>{waiting[0].why}</p>
          <button onClick={()=>edit(waiting[0].key)}>Start interview</button></>:<p>All topics have an answer.</p>}</div></div>
      <div className="brain-columns"><div className="brain-card"><h3>Business foundations</h3>
        {list(['offering','capital','free','revenue','customers','operations'].flatMap(k=>g.nodes.get(g.id(k))??[]))}</div>
        <div className="brain-card"><h3>Assumptions to test</h3>
          {assumptions.filter(e=>e.data.state!=='Supported').map(e=><button className="brain-link" key={e.id} onClick={()=>choose(g.id('work:'+e.id))}>{e.data.name}<small>{e.data.state} · {e.data.risk} impact</small></button>)}
          <h4>Latest decisions</h4>{list([...g.nodes.values()].filter(n=>n.kind==='Decision').reverse().slice(0,3))}
          <button onClick={()=>open('Timeline')}>View history</button>
        </div></div>
    </>}
    {tab==='Graph'&&<div className="brain-columns"><div><BrainMap graph={g} node={node} select={choose}/></div>
      <Inspector node={node} g={g} choose={choose} edit={edit}/></div>}
    {tab==='Evidence'&&<>
      <h3>Trace the evidence</h3><p>Quality reflects the founder’s assessment. An observation covers its sample only.</p>
      {!sources.length&&<p>Add an observation in Evidence to begin.</p>}
      {sources.map(e=><article className="brain-card" key={e.id}>
        <div className="eyebrow">{e.data.method} · {e.data.quality} · {e.data.date}{overdue(e)?' · Review overdue':''}</div>
        <h3>{e.data.name}</h3><p>{e.data.finding}</p><small>Limits · {e.data.limits||'Not recorded'}</small>
        {g.related(g.id('work:'+e.id)).filter(edge=>edge.type!=='BELONGS_TO').map(edge=>{
          const n=g.other(g.id('work:'+e.id),edge)
          return <button className={'brain-link '+(edge.type==='CONTRADICTS'?'warn':'')} key={edge.type+n.id} onClick={()=>choose(n.id)}>{linkName(edge.type)} → {n.label}</button>
        })}
        {v.memory?.verified[e.id+'@'+e.version]?<p className="trust">Founder-verified observation · {date(v.memory.verified[e.id+'@'+e.version])} · This sample only</p>:
          !overdue(e)&&e.data.limits&&['Direct observation','Replicated'].includes(e.data.quality)&&<details><summary>Verify this observation</summary>
            <p>Confirm that you checked the source, date, finding and limits. This does not establish market demand.</p>
            <button disabled={disabled} onClick={()=>commit({op:'verify',source:e.id})}>I checked this source version</button></details>}
        <button onClick={()=>{edit('customers');attach(e.id);onDirty(true)}}>Attach to a decision</button>
      </article>)}</>}
    {tab==='Timeline'&&<><TimeMachine {...tools}/><Timeline v={v} g={g}/></>}
    {tab==='Memory'&&<Journal {...tools}/>}
    {tab==='Alternatives'&&<Explorer {...tools} g={g}/>}
    {tab==='Recommendations'&&<Suggestions {...tools}/>}
    {tab==='Risks & reviews'&&<>
      <h3>Review queue · {queue.length}</h3>
      <p>Review each dependency. Approval acknowledges this version and preserves all saved work. Edit or regenerate separately in its workspace.</p>
      {queue.map(r=><article className="brain-card" key={r.stamp}><strong>{r.node.label}</strong>
        {r.reasons.map(s=><p key={s}>{s}</p>)}<button disabled={disabled} onClick={()=>commit({op:'review',stamp:r.stamp})}>Approve as current</button></article>)}
      <h3>Conflicts &amp; risks</h3>
      {[...g.edges.values()].filter(e=>['CONTRADICTS','INVALIDATES','BLOCKS'].includes(e.type)).map(e=><button className="brain-link warn" key={e.from+e.to+e.type} onClick={()=>choose(e.to)}>{g.nodes.get(e.from)?.label} {linkName(e.type)} {g.nodes.get(e.to)?.label}</button>)}
      {risks.map((r,i)=><article className="brain-card" key={i}><small>{r.level} · {r.topic}</small><p>{r.reason}</p><b>{r.action}</b></article>)}
    </>}
    {tab==='Interview'&&<div className="brain-card interview">
      <div className="eyebrow">{keys.length-waiting.length} of {keys.length} answered</div>
      <progress max={keys.length} value={keys.length-waiting.length}/>
      <label>Decision topic<select value={key??''} disabled={!!answer} onChange={e=>ask(e.target.value as Topic)}>
        {!key&&<option value="">Select a topic to revise</option>}
        {[...waiting.map(q=>q.key),...keys.filter(k=>v.knowledge[k].value)].map(k=><option key={k} value={k}>{topics[k]}{v.knowledge[k].value?' · answered':v.memory?.skips.includes(k)?' · later':''}</option>)}
      </select></label>
      {key&&fact&&<>
        <h3>{knowledgeQuestion(key,v.knowledge)}</h3>
        <p>{waiting.find(q=>q.key===key)?.why||trust(v,key)}</p>
        {fact.value&&<p>Current · {fact.value}</p>}
        {!edits.length?<><label>Founder statement<textarea rows={3} value={answer} maxLength={1200} onChange={e=>change(e.target.value)} placeholder="Use your own words or field names followed by a colon"/></label>
          <InterviewExtract key={answer} v={v} settings={settings} answer={answer} preview={preview}/>
          {key==='financialLimits'&&v.context.capital&&<button onClick={()=>change('I have '+rupees(v.context.capital!.amount)+' and want to keep ₹')}>Use recorded capital · {rupees(v.context.capital.amount)}</button>}
          {key==='geography'&&v.knowledge.location.value&&<button onClick={()=>change(v.knowledge.location.value)}>Use {v.knowledge.location.value}</button>}
          {v.proposals.filter(p=>p.key===key&&p.status==='pending'&&proposalReview(p.key,p.value,v.knowledge).kind==='decision').slice(0,2).map(p=><small key={p.id}>AI alternative · {p.value} · Review in the knowledge list</small>)}
          <div className="brain-tools">
            <button className="primary" disabled={!answer.trim()} onClick={()=>{notify('');preview(extractAnswer(key,answer))}}>Preview impact</button>
            {!fact.value&&<button disabled={disabled||dirty} onClick={()=>commit({op:'skip',key})}>Skip for later</button>}
          </div></>:<>
            <blockquote>{answer}</blockquote>
            {conflict&&<p className="warn">Conflicts with a saved value. Review the previous and proposed values before approval.</p>}
            {edits.map(e=><label key={e.key}>{topics[e.key]} · Previous {v.knowledge[e.key].value||'Unknown'}<input value={e.value} maxLength={160} onChange={ev=>preview(edits.map(x=>e===x?{...x,value:ev.target.value}:x))}/></label>)}
            {moneyKeys&&amounts&&<p className="trust">Potentially allocatable · {rupees(amounts.free)} = {rupees(amounts.total)} less {rupees(amounts.held)} reserved</p>}
            <h3>Dependency impact</h3><small>Preview only · no downstream edits</small>
            <div className="impact-list">{[...new Map(edits.flatMap(e=>impact(g,e.key).map(row=>[row.node.id,row] as const))).values()].map(r=>
              <div key={r.node.id}><b>{r.node.label}</b><small>{r.depth===1?'Direct':'Indirect'} · {r.why}</small></div>)}</div>
            <label>Reason for decision<input maxLength={500} value={reason} onChange={e=>explain(e.target.value)}/></label>
            <label>Alternatives declined<input maxLength={500} value={alternatives} onChange={e=>decline(e.target.value)}/></label>
            <label>Supporting observation<select value={source} onChange={e=>attach(e.target.value)}><option value="">None recorded</option>{sources.filter(e=>!overdue(e)).map(e=><option key={e.id} value={e.id}>{e.data.name}</option>)}</select></label>
            <label>Related assumption<select value={assumption} onChange={e=>test(e.target.value)}><option value="">None recorded</option>{assumptions.map(e=><option key={e.id} value={e.id}>{e.data.name}</option>)}</select></label>
            <p>Approval records intent. Customer demand remains unverified.</p>
            <div className="brain-tools"><button onClick={()=>preview([])}>Revise statement</button>
              <button className="primary" disabled={disabled||edits.length>8||edits.some(e=>!e.value.trim()||e.value.length>160)||(amounts?.free??0)<0}
                onClick={()=>commit({op:'confirm',reason,alternatives,statement:answer,source,assumption,edits})}>Approve decision</button></div>
          </>}
        {(dirty||topic)&&<button onClick={()=>{reset();notify('Preview cancelled · no changes saved')}}>Cancel changes</button>}
      </>}
    </div>}
  </section>
}
