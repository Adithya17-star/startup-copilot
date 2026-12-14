import { useState } from 'react'
import { budgetLabel, businessContext, fieldNames, labels } from '../lib/context'
import type { Context, Details } from '../lib/context'
import { domainNames } from '../lib/domains'

interface Props {
  context: Context
  disabled: boolean
  onApply?: (next: Context) => Promise<void>
  onDirty?: (dirty:boolean) => void
}

export default function BusinessBrief({ context, disabled, onApply, onDirty }: Props) {
  const [draft, setDraft] = useState(context.fields)
  const [message, setMessage] = useState('')
  function update(changes: Partial<Details>) {
    const next = { ...draft, ...changes }
    setDraft(next)
    onDirty?.(next.domain !== context.fields.domain || fieldNames.some(k => next[k] !== context.fields[k]))
    setMessage('Apply changes before generating.')
  }
  return <section className="brief">
    <div className="eyebrow">{context.fields.domain} · Capital {budgetLabel(context)} · {context.fields.deadline || 'No deadline'}</div>
    <p>Founder input</p><blockquote>{context.original}</blockquote>
    <p>Review the extracted details. Blank fields remain unknown. The planning domain is a suggestion.</p>
    <fieldset disabled={disabled}>
      <legend>Founder-provided details and corrections</legend>
      <div className="brief-fields">
        <label>Planning domain
          <select value={draft.domain} onChange={e => update({ domain: e.target.value as Details['domain'] })}>
            {domainNames.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        {fieldNames.map(k => <label key={k}>{labels[k]}
          <input maxLength={160} value={draft[k]} placeholder="Unknown" onChange={e => update({ [k]: e.target.value })}/>
        </label>)}
      </div>
      <button className="primary" onClick={async () => {
        try {
          await onApply?.(businessContext(context.original, draft))
          onDirty?.(false)
          setMessage('Saved. Review earlier AI results before reuse.')
        } catch (e) { setMessage(e instanceof Error ? e.message : 'Check your changes.') }
      }}>Apply brief</button>
      <span role="status"> {message}</span>
    </fieldset>
    <p><strong>Assumptions to test</strong> · {context.assumptions.join(' · ') || 'None stated'}</p>
    <p><strong>Unknown</strong> · {context.unknowns.join(' · ')}</p>
    <p><strong>Pilot suggestion</strong> · {context.guidance.pilot}</p>
    <p><strong>Validate before committing</strong> · {context.validation.join(' ')}</p>
  </section>
}
