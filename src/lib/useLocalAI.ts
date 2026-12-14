import { useEffect, useRef, useState } from 'react'
import type { Venture } from './ventures'
import type { Diagnostic } from './local'
import { route } from './policy'
import { defaults, validSettings } from './local'
import type { Generation, Section } from './local'


const preferenceKey = 'startup-copilot.local-ai'
function preferences() {
  if (typeof window === 'undefined') return defaults
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null')
    if (validSettings(saved)) return saved
  } catch { /* Storage may be unavailable. */ }
  return defaults
}

export async function request(path: string, signal?: AbortSignal, body?: object) {
  const response = await fetch('/api/' + path, {
    signal, method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}



const messages: Record<string,string> = {
  storage_error: 'Save failed. Check local database access and free space.',
  stale_context: 'Brief changed. Reopen the venture before generating again.',
  missing_venture: 'Saved venture unavailable. Reopen a saved venture.',
  context_limit: 'The brief and output allowance exceed the model context. Shorten the brief.',
  truncated: 'Output cut short. Try fewer suggestions or another model.',
  offline: 'Start Ollama and test the connection.',
  missing_model: 'Model unavailable. Test the connection to refresh the list.',
  timeout: 'Timed out. Increase the timeout or try Quick.',
  unsupported: 'Select a local model that supports JSON schemas with thinking off. Previous content kept.',
  invalid_output: 'Incomplete or invalid output. Previous content kept.',
  busy: 'Another generation is running.',
}

export function useLocalAI(venture: Venture | undefined, onSaved: (saved: Venture) => void) {
  const [settings, setSettings] = useState(preferences)
  const [models, setModels] = useState<string[]>([])
  const [status, setStatus] = useState('Checking Ollama…')
  const [progress, setProgress] = useState('')
  const [busy, setBusy] = useState(false)
  const [adaptive, setAdaptive] = useState(false)
  const reports: Partial<Record<Section, Diagnostic>> = {}
  for (const [key, activity] of Object.entries(venture?.activity ?? {}))
    reports[key as Section] = activity?.diagnostic
  const current = useRef<{ controller: AbortController, id?: string } | null>(null)

  async function discover() {
    current.current?.controller.abort()
    const controller = new AbortController()
    current.current = { controller }
    setModels([])
    setStatus('Checking Ollama…')
    try {
      const { online } = await request('ai/health', controller.signal)
      if (!online) { setStatus('Ollama offline. Start it locally, then test again.'); return }
      const data = await request('models', controller.signal)
      const names = data.models.map((model: { name: string }) => model.name)
      setModels(names)
      setSettings(s => ({ ...s, model: names.includes(s.model) ? s.model : names[0] ?? '' }))
      setStatus(names.length ? 'Ollama connected' : 'Ollama connected. Install a local chat model separately, then retest.')
    } catch {
      if (!controller.signal.aborted) setStatus('Check the local API and Ollama. The worksheet remains available.')
    }
  }

  useEffect(() => {
    void discover()
    return () => current.current?.controller.abort()
  }, [])
  useEffect(() => {
    if (validSettings(settings) && models.includes(settings.model)) {
      try { localStorage.setItem(preferenceKey, JSON.stringify(settings)) } catch { /* Session only */ }
    }
  }, [settings, models])

  function cancel() {
    const job = current.current
    if (job?.id) void fetch('/api/generate/' + job.id, { method: 'DELETE' }).catch(() => {})
    job?.controller.abort()
  }

  async function generate(keys: readonly Section[]) {
    if (busy || !venture) return
    const controller = new AbortController()
    const model = route(keys, models, settings.model, adaptive)
    if (!model) return
    const start = performance.now()
    setBusy(true)
    let completed = 0
    const failures: string[] = []
    try {
      for (const key of keys) {
        const id = crypto.randomUUID()
        current.current = { controller, id }
        setProgress(model + ' · Generating ' + key + ' · ' + completed + ' completed of ' + keys.length)
        const data: Generation & {venture: Venture} = await request('generate/' + key, controller.signal, {
          id, ventureId: venture.id, revision: venture.revision, settings: { ...settings, model },
        })
        if (data.cancelled || controller.signal.aborted) break
        onSaved(data.venture)
        if (data.results[key]) {
          completed++
        } else {
          const code = data.errors[key] ?? 'invalid_output'
          failures.push(key + ' — ' + (messages[code] ?? 'No result.'))
          if (code !== 'invalid_output' && code !== 'truncated') break
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) failures.push(
        (error instanceof Error && messages[error.message]) || 'Could not confirm the save. Check the local API and reopen the venture.')
    } finally {
      setBusy(false)
      setProgress((controller.signal.aborted ? 'Cancelled. ' : '') +
        completed + ' of ' + keys.length + ' updated in ' + ((performance.now() - start) / 1000).toFixed(2) + ' s. ' + failures.join(' '))
    }
  }

  const ready = models.includes(settings.model) && validSettings(settings)
  function resetReports() {
    setProgress('')
  }
  return { settings, setSettings, models, status, busy, progress, reports, ready, adaptive, setAdaptive,
    generate, cancel, discover, resetReports }
}

export type AI = ReturnType<typeof useLocalAI>
