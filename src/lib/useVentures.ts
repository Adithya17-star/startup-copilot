import {demo,draftPrefix} from './runtime'
import { useEffect, useState } from 'react'
import type { Context } from './context'
import type { Decision } from './knowledge'
import type { Management, Venture, Summary } from './ventures'
import { request } from './useLocalAI'

const activeKey = demo?'startup-copilot.pages.active':'startup-copilot.active'
const loadError = demo?'Could not open this venture. Enable browser storage and reload.':'Could not open the saved venture. Check the local server and reopen from Find a section.'
const saveError = demo?'Save not confirmed. Check browser storage and reload.':'Save not confirmed. Check the local server and database before retrying.'

export function useVentures(finding: boolean) {
  const [venture, setVenture] = useState<Venture>()
  const [list, setList] = useState<Summary[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(true)
  const [selection, setSelection] = useState(0)
  const [loading,setLoading] = useState(false)
  const [refresh,setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function restore() {
      try {
        const id = localStorage.getItem(activeKey)
        if (id && /^[a-f0-9-]{36}$/.test(id)) {
          const saved = await request('ventures/' + id, controller.signal)
          if (!controller.signal.aborted) {
            if (saved.archivedAt) localStorage.removeItem(activeKey)
            else setVenture(saved)
          }
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          if (e instanceof Error && e.message === 'missing_venture') localStorage.removeItem(activeKey)
          else setError(loadError)
        }
      } finally {
        if (!controller.signal.aborted) setSaving(false)
      }
    }
    void restore()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!finding) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    setLoading(true)
    setError('')
    async function loadList() {
      try {
        const items: Summary[] = await request('ventures',controller.signal)
        if (controller.signal.aborted) return
        setList(items)
        if (items.some(item => item.lastStatus === 'running')) timer = setTimeout(loadList,2000)
      } catch {
        if (!controller.signal.aborted) setError(demo?loadError:'Saved ventures unavailable. Check the local server.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadList()
    return () => { clearTimeout(timer); controller.abort() }
  }, [finding,refresh])

  // A browser reload may race the server recording a cancellation.
  useEffect(() => {
    if (!venture || !Object.values(venture.activity).some(a => a.status === 'running')) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const saved = await request('ventures/' + venture.id,controller.signal)
        if (!controller.signal.aborted) setVenture(previous => previous === venture ? saved : previous)
      } catch {
        if (!controller.signal.aborted) setError(loadError)
      }
    }, 2000)
    return () => { clearTimeout(timer); controller.abort() }
  }, [venture])

  async function select(choice: {idea:string} | {id:string}) {
    setSaving(true)
    setError('')
    try {
      const saved: Venture = 'id' in choice ? await request('ventures/' + choice.id)
        : await request('ventures',undefined,choice)
      if (saved.archivedAt) throw Error('archived_venture')
      setVenture(saved)
      setSelection(value => value + 1)
      try { localStorage.setItem(activeKey,saved.id) }
      catch { setError('Saved locally. Browser storage unavailable, so reopen using Find a section.') }
      return saved
    } catch {
      throw Error('id' in choice ? loadError : saveError)
    } finally { setSaving(false) }
  }

  async function apply(context: Context) {
    if (!venture || saving) throw Error('Wait for the current save to finish.')
    setSaving(true)
    try {
      const saved = await request('ventures/' + venture.id + '/brief', undefined,
        { revision:venture.revision, fields:context.fields })
      setVenture(saved)
      setError('')
    } catch (e) {
      throw Error(e instanceof Error && e.message === 'stale_context'
        ? 'Another window changed this venture. Copy your edits and reopen it from Find a section.' : saveError)
    } finally { setSaving(false) }
  }

  async function decide(change:Decision) {
    if (!venture || saving) throw Error('Wait for the current save to finish.')
    setSaving(true)
    try {
      const saved = await request('ventures/' + venture.id + '/knowledge',undefined,
        {revision:venture.revision,...change})
      setVenture(saved)
      setError('')
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      if (code === 'invalid_knowledge') throw Error('Check the value. Use an INR amount for capital and a duration for the deadline.')
      if (code === 'stale_context' || code === 'stale_proposal')
        throw Error('Knowledge changed. Copy your edits and reopen this venture to review the latest decisions.')
      throw Error(saveError)
    } finally { setSaving(false) }
  }

  function accept(saved: Venture) {
    setVenture(previous => previous?.id === saved.id && previous.revision === saved.revision ? saved : previous)
  }
  async function manage(item: Summary, change: Management) {
    setSaving(true)
    try {
      const {venture:saved}: {venture: Venture|null} = await request('ventures/' + item.id + '/manage',
        undefined,{...change,updatedAt:item.updatedAt})
      if (!saved && change.action==='delete') {
        try {
          for(const key of Object.keys(localStorage)) if(key.startsWith(draftPrefix+item.id+':')) localStorage.removeItem(key)
        } catch { /* Storage may be disabled. */ }
      }
      if (venture?.id === item.id) {
        if (!saved || saved.archivedAt) {
          setVenture(undefined)
          try { if (localStorage.getItem(activeKey) === item.id) localStorage.removeItem(activeKey) }
          catch { /* Restoration also checks archive state. */ }
        } else {
          setVenture(previous => previous && {...previous,name:saved.name,updatedAt:saved.updatedAt})
        }
      }
    } catch (e) {
      if (e instanceof Error && e.message === 'busy') throw Error('Wait for generation to finish.')
      throw Error(demo?saveError:'Change not confirmed. Check the updated list and local server.')
    } finally {
      setSaving(false)
      setRefresh(n => n+1)
    }
  }
  return { venture, list, loading, saving, error, select, apply, accept, selection, manage, decide }
}
