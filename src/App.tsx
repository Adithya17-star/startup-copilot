import {demo} from './lib/runtime'
import { useEffect, useRef, useState } from 'react'
import { Bell, Cpu, FileText, Search, X } from 'lucide-react'
import Hero from './components/Hero'
import Studio from './components/Studio'
import VentureManager from './components/VentureManager'
import type { Summary, Management } from './lib/ventures'
import Output from './components/Output'
import Loading from './components/Loading'
import LocalAI, { Diagnostics } from './components/LocalAI'
import { worksheet, landingPage } from './lib/api'
import { headline } from './lib/context'
import { useVentures } from './lib/useVentures'
import { useLocalAI } from './lib/useLocalAI'
import { command, lifecycle, modules, spaces, spaceKeys, isSpace } from './lib/studio'
import type { Destination } from './lib/studio'
import { sections } from './lib/local'


type Modal = 'idea'|'find'|'settings'|'activity'|'ventures'

export default function App() {
  const [view, setView] = useState<Destination|null>(null)
  const [modal, setModal] = useState<Modal|null>(null)
  const [destination, setDestination] = useState<Destination>('pitch')
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [creating,setCreating] = useState(false)
  const [dirty,setDirty] = useState(false)
  const storage = useVentures(modal === 'find' || modal === 'ventures')
  const { venture, saving: preparing } = storage
  const ai = useLocalAI(venture,storage.accept)
  const dialog = useRef<HTMLDialogElement>(null)
  const home = view === null
  const section = !view || view === 'brief' || view === 'knowledge' || isSpace(view) ? 'pitch' : view
  const phase = home ? 'Studio' : view && isSpace(view) ? spaces[view].phase : modules[section].phase

  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true }
    window.addEventListener('beforeunload',warn)
    return () => window.removeEventListener('beforeunload',warn)
  }, [dirty])
  function canLeave() {
    return !dirty || window.confirm('Discard unsaved venture edits? Cancel to return and save them.')
  }
  function library() { setError(''); setModal('ventures') }
  async function manage(item: Summary, change: Management) {
    if (ai.busy || preparing) return false
    const leaving = item.id === venture?.id && (change.action === 'archive' || change.action === 'delete')
    if (leaving && !canLeave()) return false
    setError('')
    try {
      await storage.manage(item,change)
      if (leaving) {
        setDirty(false)
        setView(null)
        setDraft('')
        ai.resetReports()
      }
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update venture.')
      return false
    }
  }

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
  function edit(target: Destination = 'pitch', input?: string, fresh = false) {
    if (preparing) return
    if (ai.busy) { setModal('activity'); return }
    if (input !== undefined) setDraft(input)
    else if (creating) setDraft(venture?.context.original ?? '')
    setCreating(fresh)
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
    if (!creating && venture?.context.original === idea) { show(destination); return }
    if (!canLeave()) return
    try {
      await storage.select({idea})
      setDirty(false)
      setCreating(false)
      setDraft(idea)
      ai.resetReports()
      show(destination)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open the worksheet.')
      setModal('idea')
    }
  }
  async function reopen(id: string) {
    if (ai.busy || preparing || !canLeave()) return
    setError('')
    try {
      const saved = await storage.select({id})
      setDirty(false)
      setCreating(false)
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
    { id: 'knowledge' as const, label: 'Business Knowledge', icon: FileText },
    ...sections.map(id => ({ id, ...modules[id] })),
    ...spaceKeys.map(id => ({ id, ...spaces[id] })),
  ].filter(d => d.label.toLowerCase().includes(query.trim().toLowerCase()) || command(query) === d.id)

  return <div className={home ? 'shell studio' : 'shell workspace'}>
    <header className="top">
      <button className="brand" id="brand" onClick={() => show(null)} aria-label="Startup Copilot home">
        <svg viewBox="0 0 70 58" aria-hidden="true">
          <defs><linearGradient id="sail" x1="0" x2="1" y1="1" y2="0"><stop stopColor="#579bd6"/><stop offset="1" stopColor="#e1efff"/></linearGradient></defs>
          <path fill="url(#sail)" d="M2 56 12 46C53 37 62 17 33 3 77 12 91 43 2 56ZM13 41 33 4 26 38Z"/>
        </svg>
        <span>Startup Copilot<small>{demo?'Public Demo':'AI Founder Studio'}</small></span>
      </button>
      <nav aria-label="Lifecycle">{lifecycle.map(({ label, icon: Icon, target }) =>
        <button key={label} aria-current={phase === label ? 'page' : undefined}
          onClick={() => open(target)}><Icon/>{label}</button>)}</nav>
      <div className="tools">
        <button aria-label="Find a section or reopen a saved venture" title="Sections and saved ventures (Ctrl+K)" onClick={find}><Search/></button>
        <button aria-label="Generation activity" title="Generation activity" className={ai.busy ? 'live' : ''}
          onClick={() => setModal('activity')}><Bell/></button>
        <button aria-label={demo?'Public demo settings':'Local AI settings'} title={demo?'About and reset demo':'Local AI settings'} onClick={() => setModal('settings')}><Cpu/></button>
      </div>
    </header>
    {storage.error && !modal && <div className="running glass" role="alert">{storage.error}</div>}
    {ai.busy && <Loading text={ai.progress} onCancel={ai.writing ? undefined : ai.cancel}/>}
    <div hidden={!home}><Studio name={venture?.name} manage={library} context={venture?.context} open={open} edit={() => edit()} submit={submit}/></div>
    {venture && <div hidden={home}>
      <Output key={storage.selection} venture={venture} saving={preparing} idea={venture.context.original}
        blueprint={{ ...worksheet(venture.context, venture.knowledge), website: landingPage(headline(venture.context), 'Concept in development · not yet available', ['We are exploring this offering.', 'Review the concept and share feedback before launch.']) }}
        onReset={() => show(null)} active={view ?? 'pitch'} open={open}
        onApply={storage.apply} decide={storage.decide} onDirty={setDirty} ai={ai}
        settings={() => setModal('settings')} activity={() => setModal('activity')} />
    </div>}
    <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={() => setModal(null)}
      onClick={e => { if (e.target === dialog.current) setModal(null) }}>
      <div className="sheet glass">
        <button className="close" aria-label="Close" onClick={() => setModal(null)}><X/></button>
        {modal === 'ventures' && <VentureManager items={storage.list} active={venture?.id} busy={ai.busy}
          loading={storage.loading} saving={preparing} error={error || storage.error} open={reopen}
          create={() => edit('pitch','',true)} change={manage}/>}
        {modal === 'idea' && <Hero initialIdea={creating ? draft : draft || venture?.context.original || ''} onDraft={setDraft} error={error} onLaunch={launch}
          replacing={!!venture && !creating} busy={preparing}/>}
        {modal === 'settings' && (demo?<section className="finder">
          <h2 id="dialog-title">Public Demo</h2>
          <p>Use fictional details. Your ventures and drafts stay in this browser. Clearing site data removes them.</p>
          <p>Planning, suggested copy and Cofounder samples use browser rules. Full Local Mode adds Ollama and a private database.</p>
          <button onClick={library}>Open sample and saved ventures</button>
          <button disabled={ai.busy||preparing||dirty} onClick={async()=>{
            if(!window.confirm('Delete every demo venture and draft in this browser and restore the two samples?'))return
            try{await (await import('./demo/storage')).reset();window.location.reload()}
            catch{setError('Could not reset the demo. Check browser storage.')}
          }}>Reset demo data</button>
          {dirty&&<p>Save or discard edits before resetting.</p>}
          {error&&<p role="alert">{error}</p>}
        </section>:<LocalAI ai={ai} active={section}/>)}
        {modal === 'activity' && <Diagnostics ai={ai}/>}
        {modal === 'find' && <section className="finder">
          <h2 id="dialog-title">Find a section</h2>
          <input type="search" aria-label="Search sections" placeholder="Search your workspace" value={query}
            onChange={e => setQuery(e.target.value)} onKeyDown={e => {
              if (e.key === 'Enter' && destinations.length) open(destinations[0].id)
            }}/>
          {(error || storage.error) && <p role="alert">{error || storage.error}</p>}
          <h3>Saved ventures</h3>
          <button onClick={library}>Manage ventures</button>
          {storage.list.filter(item => !item.archivedAt && item.name.toLowerCase().includes(query.trim().toLowerCase())).map(item =>
            <button key={item.id} disabled={ai.busy || preparing} onClick={() => reopen(item.id)}>
              <FileText/>{item.name} · {new Date(item.updatedAt).toLocaleString()}</button>)}
          <h3>Workspace sections</h3>
          {destinations.map(({id, label,icon: Icon}) => <button key={id} onClick={() => open(id)}><Icon/>{label}</button>)}
          {!destinations.length && <p>No matching sections. Try “Finance” or “Pitch”.</p>}
          <p className="muted">Open a workspace by name or draft an idea. Research uses sources you provide. Publishing and external actions are unavailable.</p>
        </section>}
      </div>
    </dialog>
  </div>
}
