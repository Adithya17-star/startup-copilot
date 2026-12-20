import {demo} from '../lib/runtime'
import { useState } from 'react'
import { ArrowRight, Briefcase, ChevronDown, Clock3, Coins, MapPin, Rocket, Sparkles, Wand2 } from 'lucide-react'
import type { Context } from '../lib/context'
import { budgetLabel } from '../lib/context'
import { actions, shortcuts } from '../lib/studio'
import type { Destination } from '../lib/studio'

interface Props {
  name?: string
  manage: () => void
  context?: Context
  open: (target: Destination) => void
  edit: () => void
  submit: (value: string) => void
}

export function Venture({ context: c, open, name, manage }: Pick<Props,'context'|'open'|'name'|'manage'>) {
  const facts = [
    { icon: Coins, label: 'Capital', value: c?.capital ? budgetLabel(c) : '' },
    { icon: Clock3, label: 'Horizon', value: c?.fields.deadline },
    { icon: Briefcase, label: 'Experience', value: c?.fields.experience?.replace(/^no (business )?experience$/i, 'None') },
    { icon: MapPin, label: 'Location', value: c?.fields.location },
    { icon: Rocket, label: 'Stage', value: c ? 'Planning' : 'No idea yet' },
  ]
  return <aside className="venture glass" aria-label="Your venture">
    <button className="venture-name" onClick={manage} aria-label="Manage ventures">
      <span className="thumbnail"/><span><strong>{demo&&!name?'Try a sample venture':'Manage ventures'}</strong>
        <span title={name}>{name || (demo?'BiteRoute · Forma':'New or saved ideas')}</span></span><ChevronDown/>
    </button>
    <dl>{facts.map(({icon: Icon, label, value}) => <div key={label}>
      <dt><Icon/>{label}</dt><dd title={value || 'Not provided'}>{label === 'Stage' ? <span className="stage">{value}</span> : value || '—'}</dd>
    </div>)}</dl>
    <section className="quick">
      <h2><Wand2/>Quick Actions</h2>
      <div>{shortcuts.map(({ label, target, icon: Icon }) =>
        <button key={target} onClick={() => open(target)}><Icon/>{label}</button>)}</div>
    </section>
  </aside>
}

export default function Studio({context, open, edit, submit, name, manage}: Props) {
  const [query, setQuery] = useState('')
  return <main className="home" aria-label="Founder Studio">
    <div className="intro">
      <div className="journey">{['Idea','Plan','Build','Launch','Scale'].map((s,i) =>
        <span key={s}>{i > 0 && <ArrowRight/>}{s}</span>)}</div>
      <h1>Turn your<br/>idea into a<br/><em>real business.</em></h1>
      <svg className="brush" viewBox="0 0 206 22" aria-hidden="true">
        <defs><linearGradient id="brush"><stop stopColor="#ffb74c"/><stop offset=".54" stopColor="#ffa476"/><stop offset="1" stopColor="#d098f7" stopOpacity=".18"/></linearGradient></defs>
        <path d="M4 14 Q92 -4 204 7 Q159 6 142 7 Q177 7 200 11 Q119 3 9 20 Q2 21 4 14" fill="url(#brush)"/>
      </svg>
      {demo?<p>Explore a sample or start your own idea.<br/> Browser saves · Simulated AI</p>:<p>An AI-powered founder studio that helps you<br className="wide-break"/> plan, build and launch with clarity.</p>}
    </div>
    <div className="stack" aria-label="Founder actions">
      {actions.map(({ name, copy, icon: Icon, target }) => <button key={name}
        className="slab" onClick={() => target ? open(target) : edit()}>
        <Icon className="symbol" aria-hidden="true"/>
        <span><strong>{!target && context ? 'Edit Your Idea' : name}</strong><small>{copy}</small></span>
        <span className="go"><ArrowRight/></span>
      </button>)}
    </div>
    <Venture context={context} open={open} name={name} manage={manage}/>
    <form className="command glass" onSubmit={e => { e.preventDefault(); submit(query); setQuery('') }}>
      <Sparkles aria-hidden="true"/>
      <input aria-label="Founder command" autoComplete="off" maxLength={2000} value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder={context ? 'Open a section or enter a new idea…' : 'What do you want to work on today?'}/>
      <button aria-label="Run command"><ArrowRight/></button>
    </form>
  </main>
}
