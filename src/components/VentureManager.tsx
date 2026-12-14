import { useState } from 'react'
import { Archive, FolderOpen, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { modules } from '../lib/studio'
import type { Management, Summary } from '../lib/ventures'

type Props = {
  items: Summary[]
  active?: string
  busy: boolean
  saving: boolean
  loading: boolean
  error: string
  create: () => void
  open: (id:string) => void
  change: (item:Summary, action:Management) => Promise<boolean>
}

export default function VentureManager({items,active,busy,saving,loading,error,create,open,change}: Props) {
  const [archived,setArchived] = useState(false)
  const [query,setQuery] = useState('')
  const [edit,setEdit] = useState<{item:Summary, action:'rename'|'delete'}>()
  const [value,setValue] = useState('')
  const [notice,setNotice] = useState('')
  const visible = items.filter(v => !!v.archivedAt === archived &&
    v.name.toLowerCase().includes(query.trim().toLowerCase()))
  const disabled = saving || busy || loading

  async function submit(item:Summary, action:Management) {
    setNotice('')
    if (await change(item,action)) {
      setNotice({rename:'Venture renamed.',archive:'Moved to archive.',restore:'Returned to active ventures.',
        delete:'Venture permanently deleted.'}[action.action])
      setEdit(undefined)
    }
  }

  return <section className="library">
    <div className="eyebrow"><FolderOpen/> On this device</div>
    <h2 id="dialog-title">Your ventures</h2>
    {error && <p role="alert">{error}</p>}
    <div role="status">{saving ? 'Saving…' : busy ? 'Finish or cancel generation before managing ventures.'
      : loading ? 'Loading ventures…' : notice}</div>
    {edit ? <form onSubmit={e => {
      e.preventDefault()
      if (disabled) return
      if (edit.action === 'rename' && value.trim()) void submit(edit.item,{action:'rename',name:value.trim()})
      if (edit.action === 'delete' && value === 'DELETE') void submit(edit.item,{action:'delete',confirmId:edit.item.id})
    }}>
      <h3>{edit.item.name}</h3>
      {edit.action === 'delete' && <p>This permanently removes this venture, its brief history and every generated result. This cannot be undone.</p>}
      <label>{edit.action === 'delete' ? 'Type DELETE to confirm' : 'Venture name'}
        <input autoFocus required maxLength={100} value={value} onChange={e => setValue(e.target.value)}/>
      </label>
      <div className="library-actions">
        <button type="button" className="minor" disabled={saving} onClick={() => setEdit(undefined)}>Cancel</button>
        <button className="primary" disabled={disabled || (edit.action === 'delete' ? value !== 'DELETE' : !value.trim())}>
          {edit.action === 'delete' ? 'Permanently delete' : 'Save name'}</button>
      </div>
    </form> : <>
      <input type="search" aria-label="Search ventures" placeholder="Search ventures" value={query}
        onChange={e => setQuery(e.target.value)}/>
      <div className="library-actions">
        {['Active','Archived'].map((label,i) => <button key={label} className="minor" aria-pressed={archived === !!i}
          onClick={() => { setArchived(!!i); setNotice('') }}>{label}</button>)}
        <button className="primary" disabled={disabled} onClick={create}><Plus/>New venture</button>
      </div>
      {!loading && !error && !visible.length && <p>{query ? 'No matching ventures.' :
        archived ? 'No archived ventures.' : 'Create your first venture to save a business idea here.'}</p>}
      {visible.map(item => {
        const locked = disabled || item.lastStatus === 'running'
        return <article key={item.id} aria-label={item.name}>
          <h3>{item.name} {active === item.id && <small>Current</small>}</h3>
          <p>Modified {new Date(item.updatedAt).toLocaleString()}<br/>
            {item.lastSection ? 'Last run · ' + modules[item.lastSection].label + ' · ' + item.lastStatus +
              (item.lastRevision !== item.revision ? ' · earlier brief' : '') : 'No generation yet'}</p>
          <div className="library-actions">
            {archived ? <>
              <button disabled={locked} className="minor" onClick={() => submit(item,{action:'restore'})}><RotateCcw/>Restore</button>
              <button disabled={locked} className="minor danger" onClick={() => {
                setValue(''); setEdit({item,action:'delete'}); setNotice('')
              }}><Trash2/>Delete</button>
            </> : <>
              <button disabled={locked} className="minor" onClick={() => open(item.id)}><FolderOpen/>Open</button>
              <button disabled={locked} className="minor" onClick={() => {
                setValue(item.name); setEdit({item,action:'rename'}); setNotice('')
              }}><Pencil/>Rename</button>
              <button disabled={locked} className="minor" onClick={() => submit(item,{action:'archive'})}><Archive/>Archive</button>
            </>}
          </div>
        </article>
      })}
    </>}
  </section>
}
