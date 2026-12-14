import { useState } from 'react'
import { money } from '../lib/context'
import { Check, Pencil, X } from 'lucide-react'
import { keys, relevant, topics, proposalReview, knowledgeQuestion } from '../lib/knowledge'
import type { Decision, Topic } from '../lib/knowledge'
import { sections } from '../lib/local'
import { modules } from '../lib/studio'
import type { Venture } from '../lib/ventures'

type Props = {
  venture: Venture
  disabled: boolean
  onDirty: (dirty:boolean) => void
  save: (change:Decision) => Promise<void>
}
const states = { provided:'Founder provided', confirmed:'Founder confirmed', unknown:'Unknown' }
const origins = { idea:'Original idea', brief:'Business brief', founder:'Founder edit', suggestion:'AI proposal' }
const impact = (key:Topic) => sections.filter(section => relevant[section].includes(key))
  .map(section => modules[section].label).join(', ') || 'Founder reference only'

export default function BusinessKnowledge({venture,disabled,onDirty,save}:Props) {
  const {knowledge,proposals,sources} = venture
  const [editing,setEditing] = useState<Topic>()
  const [value,setValue] = useState('')
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const pending = proposals.filter(p => p.status === 'pending')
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
  return <section className="brief glass brief-page knowledge">
    <div className="eyebrow">Shared knowledge · Revision {venture.revision}</div>
    <p>Check details extracted from your idea. Confirming a plan records intent, not delivery. Only add capabilities you already offer to Existing capabilities.</p>
    {affected.length > 0 && <p className="notice">Review earlier results · {affected.map(s => modules[s].label).join(', ')}</p>}
    <span role="status">{message}</span>
    {!editing && error && <p role="alert">{error}</p>}
    <h2>AI proposals</h2>
    {!pending.length && <p>No proposals awaiting review. Unconfirmed suggestions stay out of generation.</p>}
    {pending.map(p => {
      const fact = knowledge[p.key]
      const review = proposalReview(p.key,p.value,knowledge)
      const outdated = !!fact.value || fact.revision > p.revision
      return <article className="fact" key={p.id} aria-label={'Proposal for ' + topics[p.key]}>
        <strong>{topics[p.key]}</strong>
        <p>{p.value}</p>
        <p>{review.kind} · {review.reason}</p>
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
      {proposals.filter(p => p.status !== 'pending').map(p => <p key={p.id}>{topics[p.key]} · {p.value} · {p.status} · {modules[p.section].label}</p>)}
    </details>
  </section>
}
