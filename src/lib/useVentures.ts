import { useEffect, useState } from 'react'
import type { Context } from './context'
import type { Venture, Summary } from './ventures'
import { request } from './useLocalAI'

const activeKey = 'startup-copilot.active'
const loadError = 'Could not open the saved venture. Check the local server and reopen from Find a section.'
const saveError = 'Save not confirmed. Check the local server and database before retrying.'

export function useVentures(finding: boolean) {
  const [venture, setVenture] = useState<Venture>()
  const [list, setList] = useState<Summary[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(true)
  const [selection, setSelection] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function restore() {
      try {
        const id = localStorage.getItem(activeKey)
        if (id && /^[a-f0-9-]{36}$/.test(id)) {
          const saved = await request('ventures/' + id, controller.signal)
          if (!controller.signal.aborted) setVenture(saved)
        }
      } catch {
        if (!controller.signal.aborted) setError(loadError)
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
    request('ventures', controller.signal).then(setList).catch(() => {
      if (!controller.signal.aborted) setError('Saved ventures unavailable. Check the local server.')
    })
    return () => controller.abort()
  }, [finding])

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

  function accept(saved: Venture) {
    setVenture(previous => previous?.id === saved.id && previous.revision === saved.revision ? saved : previous)
  }
  return { venture, list, saving, error, select, apply, accept, selection }
}
