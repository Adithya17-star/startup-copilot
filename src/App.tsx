import { useEffect, useRef, useState } from 'react'
import { Bell, Cpu, FileText, Search, X } from 'lucide-react'
import Hero from './components/Hero'
import Studio from './components/Studio'
import Output from './components/Output'
import Loading from './components/Loading'
import LocalAI, { Diagnostics } from './components/LocalAI'
import { worksheet, landingPage } from './lib/api'
import { headline } from './lib/context'
import { useVentures } from './lib/useVentures'
import { useLocalAI } from './lib/useLocalAI'
import { command, lifecycle, modules } from './lib/studio'
import type { Destination } from './lib/studio'
import { sections } from './lib/local'


type Modal = 'idea'|'find'|'settings'|'activity'

export default function App() {
  const [view, setView] = useState<Destination|null>(null)
  const [modal, setModal] = useState<Modal|null>(null)
  const [destination, setDestination] = useState<Destination>('pitch')
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const storage = useVentures(modal === 'find')
  const { venture, saving: preparing } = storage
  const ai = useLocalAI(venture,storage.accept)
  const dialog = useRef<HTMLDialogElement>(null)
  const home = view === null
  const section = !view || view === 'brief' ? 'pitch' : view
  const phase = home ? 'Studio' : modules[section].phase

  useEffect(() => {
    const el = dialog.current
    if (modal) {
      el?.showModal()
      el?.querySelector<HTMLElement>('textarea,input[type=search]')?.focus()
    } else el?.close()
  }, [modal])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setError('')
        setQuery('')
        setModal('find')
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])

  function show(target: Destination|null) {
    setModal(null)
    setView(target)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => document.getElementById(target ? 'workspace-title' : 'brand')?.focus({ preventScroll: true }))
  }
  function edit(target: Destination = 'pitch', input?: string) {
    if (preparing) return
    if (ai.busy) { setModal('activity'); return }
    if (input !== undefined) setDraft(input)
    setDestination(target)
    setError('')
    setModal('idea')
  }
  function open(target: Destination|null) {
    if (target && !venture) edit(target)
    else show(target)
  }
  async function launch(idea: string) {
    if (ai.busy || preparing) return
    if (venture?.context.original === idea) { show(destination); return }
    try {
      await storage.select({idea})
      setDraft(idea)
      ai.resetReports()
      show(destination)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open the worksheet.')
      setModal('idea')
    }
  }
  async function reopen(id: string) {
    if (ai.busy || preparing) return
    try {
      const saved = await storage.select({id})
      setDraft(saved.context.original)
      ai.resetReports()
      show('pitch')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to open venture.') }
  }
  function find() { setError(''); setQuery(''); setModal('find') }
  function submit(value: string) {
    const target = command(value)
    if (target) open(target)
    else if (!value.trim() || value.startsWith('/')) find()
    else edit('pitch', value)
  }
  const destinations = [
    { id: 'brief' as const, label: 'Business brief', icon: FileText },
    ...sections.map(id => ({ id, ...modules[id] })),
  ].filter(d => d.label.toLowerCase().includes(query.trim().toLowerCase()) || command(query) === d.id)

  return <div className={home ? 'shell studio' : 'shell workspace'}>
    <header className="top">
      <button className="brand" id="brand" onClick={() => show(null)} aria-label="Startup Copilot home">
        <svg viewBox="0 0 70 58" aria-hidden="true">
          <defs><linearGradient id="sail" x1="0" x2="1" y1="1" y2="0"><stop stopColor="#579bd6"/><stop offset="1" stopColor="#e1efff"/></linearGradient></defs>
          <path fill="url(#sail)" d="M2 56 12 46C53 37 62 17 33 3 77 12 91 43 2 56ZM13 41 33 4 26 38Z"/>
        </svg>
        <span>Startup Copilot<small>AI Founder Studio</small></span>
      </button>
      <nav aria-label="Lifecycle">{lifecycle.map(({ label, icon: Icon, target }) =>
        <button key={label} aria-current={phase === label ? 'page' : undefined}
          onClick={() => open(target)}><Icon/>{label}</button>)}</nav>
      <div className="tools">
        <button aria-label="Find a section or reopen a saved venture" title="Sections and saved ventures (Ctrl+K)" onClick={find}><Search/></button>
        <button aria-label="Generation activity" title="Generation activity" className={ai.busy ? 'live' : ''}
          onClick={() => setModal('activity')}><Bell/></button>
        <button aria-label="Local AI settings" title="Local AI settings" onClick={() => setModal('settings')}><Cpu/></button>
      </div>
    </header>
    {storage.error && !modal && <div className="running glass" role="alert">{storage.error}</div>}
    {ai.busy && <Loading text={ai.progress} onCancel={ai.cancel}/>}
    <div hidden={!home}><Studio context={venture?.context} open={open} edit={() => edit()} submit={submit}/></div>
    {venture && <div hidden={home}>
      <Output key={storage.selection} venture={venture} saving={preparing} idea={venture.context.original}
        blueprint={{ ...worksheet(venture.context), website: landingPage(headline(venture.context)) }}
        onReset={() => show(null)} active={view ?? 'pitch'} open={open}
        onApply={storage.apply} ai={ai}
        settings={() => setModal('settings')} activity={() => setModal('activity')} />
    </div>}
    <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={() => setModal(null)}
      onClick={e => { if (e.target === dialog.current) setModal(null) }}>
      <div className="sheet glass">
        <button className="close" aria-label="Close" onClick={() => setModal(null)}><X/></button>
        {modal === 'idea' && <Hero initialIdea={draft || venture?.context.original || ''} onDraft={setDraft} error={error} onLaunch={launch}
          replacing={!!venture} busy={preparing}/>}
        {modal === 'settings' && <LocalAI ai={ai} active={section}/>}
        {modal === 'activity' && <Diagnostics ai={ai}/>}
        {modal === 'find' && <section className="finder">
          <h2 id="dialog-title">Find a section</h2>
          <input type="search" aria-label="Search sections" placeholder="Search your workspace" value={query}
            onChange={e => setQuery(e.target.value)} onKeyDown={e => {
              if (e.key === 'Enter' && destinations.length) open(destinations[0].id)
            }}/>
          {(error || storage.error) && <p role="alert">{error || storage.error}</p>}
          <h3>Saved ventures</h3>
          {storage.list.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())).map(item =>
            <button key={item.id} disabled={ai.busy || preparing} onClick={() => reopen(item.id)}>
              <FileText/>{item.name} · {new Date(item.updatedAt).toLocaleString()}</button>)}
          <h3>Workspace sections</h3>
          {destinations.map(({id, label,icon: Icon}) => <button key={id} onClick={() => open(id)}><Icon/>{label}</button>)}
          {!destinations.length && <p>No matching sections. Try “Finance” or “Pitch”.</p>}
          <p className="muted">Use the Studio command bar to open a section by name or draft an idea. Publishing, live research and autonomous actions are unavailable.</p>
        </section>}
      </div>
    </dialog>
  </div>
}
