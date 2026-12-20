import {demo} from '../lib/runtime'
import { useState } from 'react'
import { ArrowRight, Lightbulb } from 'lucide-react'

interface Props {
  onLaunch: (idea: string) => void
  initialIdea: string
  error: string
  onDraft?: (value: string) => void
  replacing?: boolean
  busy?: boolean
}

export default function Hero({ onLaunch, initialIdea, error, onDraft, replacing, busy }: Props) {
  const [text, setText] = useState(initialIdea)
  function change(value: string) { setText(value); onDraft?.(value) }
  function submit() { if (text.trim() && !busy) onLaunch(text.trim()) }
  return <form className="idea-form" onSubmit={e => { e.preventDefault(); submit() }}>
    <div className="eyebrow"><Lightbulb/> Venture setup</div>
    <h2 id="dialog-title">{replacing ? 'Edit your idea' : 'Start with an idea'}</h2>
    <label htmlFor="idea">What would you like to build?</label>
    <textarea id="idea" autoFocus rows={5} value={text} maxLength={2000}
      placeholder="Describe your offering, customers, location, capital and timeline…"
      onChange={e => change(e.target.value)} onKeyDown={e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit() }
      }} />
    <div className="spread"><span>Ctrl / ⌘ + Enter</span><span>{text.length} / 2000</span></div>
    {!replacing && <div className="examples">
      {['Food delivery', 'Design studio', 'SaaS for clinics'].map((label,i) =>
        <button type="button" key={label} onClick={() => change([
          'I want to start a food delivery business in Vijayawada with ₹2 lakh, but I have no business experience. I want to partner with local restaurants and launch a profitable business within six months.',
          'I want to open a design studio in Pune for local shops with ₹1 lakh within three months.',
          'I want to build a SaaS for clinics in Hyderabad within six months.',
        ][i])}>{label}</button>)}
    </div>}
    <p className="muted">{replacing ? 'Changing your idea creates a separate saved venture. Apply brief edits in Business brief.' :
      demo?'Public demo · Use fictional details. Saves stay in this browser. AI responses are samples.':'Start with a local worksheet. Model generation is optional. Ventures are saved on this device.'}</p>
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={!text.trim() || busy}>{busy ? 'Preparing…' : replacing ? 'Open updated idea' : 'Open workspace'} <ArrowRight/></button>
  </form>
}
