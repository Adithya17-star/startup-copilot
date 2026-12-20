import './brain.css'
import { lazy,Suspense,useState } from 'react'
import { money } from '../lib/context'
import { Check, Pencil, X } from 'lucide-react'
import { keys, relevant, topics, proposalReview, knowledgeQuestion, relatedProposals } from '../lib/knowledge'
import type { Decision, Topic } from '../lib/knowledge'
import { sections } from '../lib/local'
import { modules } from '../lib/studio'
import type { Venture } from '../lib/ventures'

const VentureBrain=lazy(()=>import('./VentureBrain'))
type Props = {
  settings?:import('../lib/local').Settings
  research?:(data:Record<string,string>)=>Promise<void>
  venture: Venture
  disabled: boolean
  onDirty: (dirty:boolean) => void
  save: (change:Decision) => Promise<void>
}
const states = { provided:'Founder provided', confirmed:'Founder confirmed', unknown:'Unknown' }
const origins = { idea:'Original idea', brief:'Business brief', founder:'Founder edit', suggestion:'AI proposal' }
const impact = (key:Topic) => sections.filter(section => relevant[section].includes(key))
  .map(section => modules[section].label).join(', ') || 'Founder reference only'

export default function BusinessKnowledge({settings,research,venture,disabled,onDirty,save}:Props) {
  const {knowledge,proposals,sources} = venture
  const [brain,showBrain]=useState(false)
  const [editing,setEditing] = useState<Topic>()
  const [value,setValue] = useState('')
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const pending = proposals.filter(p => p.status === 'pending').sort((a,b)=>a.key.localeCompare(b.key))
  const unresolved = keys.filter(key => knowledge[key].state === 'unknown')
  const affected = sections.filter(s => {
    const source = sources[s]
    if (!source) return false
    const version = source.knowledgeRevision
    return !version || relevant[s].some(key => knowledge[key].revision > version)
  })
  function close() {
    setEditing(undefined)
    onDirty(false)
    setValue('')
  }
  async function apply(change:Decision) {
    setMessage('Saving…')
    setError('')
    try {
      await save(change)
      close()
      setMessage('Saved · ' + (change.action === 'reject' ? 'Proposal rejected' : 'Knowledge updated'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.')
      setMessage('')
    }
  }
  function field(key:Topic) {
    const fact = knowledge[key]
    return <article key={key} aria-label={topics[key]} className="fact">
      <div className="spread"><strong>{topics[key]}</strong>
        <button className="minor" disabled={disabled || !!editing} aria-label={'Edit ' + topics[key]} onClick={() => {
          setEditing(key); setValue(fact.value); setError(''); setMessage(''); onDirty(true)
        }}><Pencil/>Edit</button></div>
      <small>{states[fact.state]} · {origins[fact.origin]} · v{fact.revision} · {new Date(fact.updatedAt).toLocaleDateString()}</small>
      {editing === key ? <>
        <label>{topics[key]}<input autoFocus value={value} maxLength={160} disabled={disabled}
          onChange={e => setValue(e.target.value)} placeholder="Leave empty to mark unknown"/></label>
        <p>Used by · {impact(key)}</p>
        <div className="library-actions">
          <button className="primary" disabled={disabled || !value.trim()} onClick={() => apply({action:'confirm',key,value})}>Confirm decision</button>
          <button className="minor" disabled={disabled} onClick={() => apply({action:'set',key,value})}>{value.trim() ? 'Save as provided' : 'Mark unknown'}</button>
          <button className="minor" disabled={disabled} onClick={close}>Cancel</button>
        </div>
        {error && <p role="alert">{error}</p>}
      </> : <p>{key === 'capital' && money(fact.value) ? '₹' + money(fact.value)!.amount.toLocaleString('en-IN') : fact.value || knowledgeQuestion(key,knowledge)}</p>}
    </article>
  }
  if(brain)return <section className="glass brief-page knowledge">
    <Suspense fallback={<p role="status">Opening Venture Brain…</p>}>
      <VentureBrain settings={settings} key={venture.id} v={venture} save={save} disabled={disabled} onDirty={onDirty} close={()=>showBrain(false)}/>
    </Suspense>
  </section>
  return <section className="brief glass brief-page knowledge">
    <button className="minor" disabled={!!editing} onClick={()=>showBrain(true)}>Open Venture Brain</button>
    <div className="eyebrow">Shared knowledge · Revision {venture.revision}</div>
    <p>Check details extracted from your idea. Confirming a plan records intent, not delivery. Only add capabilities you already offer to Existing capabilities.</p>
    {affected.length > 0 && <p className="notice">Review earlier results · {affected.map(s => modules[s].label).join(', ')}</p>}
    <span role="status">{message}</span>
    {!editing && error && <p role="alert">{error}</p>}
    <h2>AI proposals</h2>
    {!pending.length && <p>No proposals awaiting review. Unconfirmed suggestions stay out of generation.</p>}
    {pending.map(p => {
      const fact = knowledge[p.key]
      const assigned=venture.memory?.classification[p.id]
      const review = assigned?{kind:assigned,reason:'Founder flagged for validation. No business fact has changed.'}:proposalReview(p.key,p.value,knowledge)
      const outdated = !!fact.value || fact.revision > p.revision
      return <article className="fact" key={p.id} aria-label={'Proposal for ' + topics[p.key]}>
        <strong>{topics[p.key]}</strong>
        <p>{p.value}</p>
        <p>{review.kind} · {review.reason}</p>
        {pending.some(q=>q.id!==p.id && q.key===p.key && relatedProposals(p.value,q.value)) &&
          <p className="notice">Similar proposal nearby. Compare terms before choosing.</p>}
        {pending.some(q=>q.id!==p.id && q.key===p.key) && <details><summary>Compare competing proposals</summary>
          {pending.filter(q=>q.id!==p.id && q.key===p.key).map(q=><p key={q.id}>{q.value} · {modules[q.section].label} · v{q.revision}</p>)}
          <p>Different terms can represent separate segments or pricing strategies. No alternatives are merged.</p>
          {pending.filter(q=>q.id!==p.id&&q.key===p.key).map(q=><button className="minor" key={q.id} disabled={disabled||!!editing}
            onClick={()=>apply({action:'brain',op:'supersede',version:venture.memory?.version??0,work:venture.workspace.version,proposal:q.id,replacement:p.id})}>
            Supersede “{q.value}” with this suggestion</button>)}
        </details>}
        {review.kind!=='invalid'&&<details><summary>Reclassify for validation</summary>
          <p>Keep the original suggestion and model history. This disables direct confirmation.</p>
          {(['hypothesis','research'] as const).map(kind=><button className="minor" key={kind} disabled={!!editing||disabled||assigned===kind}
            onClick={()=>apply({action:'brain',op:'classify',proposal:p.id,kind,version:venture.memory?.version??0,work:venture.workspace.version})}>Mark as {kind}</button>)}
        </details>}
        {research && ['research','hypothesis'].includes(review.kind) && (venture.workspace.entries.some(e=>e.kind==='task'&&e.data.proposal===p.id)?
          <p>Linked to Execution Center · evidence still required</p>:
          <details><summary>Plan a research task</summary>
          <form onSubmit={async event=>{
            event.preventDefault()
            const fields=new FormData(event.currentTarget)
            try{
              await research({name:'Investigate: '+p.value,topic:p.section,owner:String(fields.get('owner')),milestone:'Validation',
                due:String(fields.get('due')),proposal:p.id,priority:'Medium',state:'Planned'})
              setMessage('Research task created')
            }catch{setError('Could not schedule research. Check the date and refresh before retrying.')}
          }}>
            <label>Research owner<input name="owner" required maxLength={160}/></label>
            <label>Research deadline<input type="date" name="due" required/></label>
            <button disabled={disabled||!!editing} className="minor">Approve research task</button>
          </form></details>)}
        {fact.value && <p>Current value · {fact.value}</p>}
        {review.kind==='invalid' && !knowledge.constraints.value && <button className="minor" disabled={disabled || !!editing}
          onClick={()=>{setEditing('constraints');setValue(p.value);onDirty(true)}}>Review as constraint</button>}
        <small>{modules[p.section].label} · {p.model} · v{p.revision} · {new Date(p.createdAt).toLocaleString()}</small>
        <p>{outdated ? 'This topic changed. Edit it directly to replace the current decision.' : 'Used by · ' + impact(p.key)}</p>
        <div className="library-actions">
          <button className="primary" disabled={disabled || !!editing || outdated || review.kind !== 'decision'} onClick={() => apply({action:'accept',proposalId:p.id})}><Check/>Confirm</button>
          <button className="minor" disabled={disabled || !!editing} onClick={() => apply({action:'reject',proposalId:p.id})}><X/>Reject</button>
        </div>
      </article>
    })}
    <h2>Founder information and decisions</h2>
    {keys.filter(key => knowledge[key].state !== 'unknown').map(field)}
    <h2>Unresolved questions · {unresolved.length}</h2>
    {unresolved.map(field)}
    <details><summary>Reviewed proposals</summary>
      {proposals.filter(p => p.status !== 'pending').map(p => <p key={p.id}>{topics[p.key]} · {p.value} · {venture.memory?.superseded[p.id]?'superseded':p.status} · {modules[p.section].label} · {p.model} · v{p.revision}</p>)}
    </details>
  </section>
}
