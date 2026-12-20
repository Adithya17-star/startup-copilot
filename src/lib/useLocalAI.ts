import {demo,sampleModel} from './runtime'
import { useEffect, useRef, useState } from 'react'
import type { Venture } from './ventures'
import type { Diagnostic } from './local'
import { route } from './policy'
import { defaults, validSettings } from './local'
import type { Generation, Section } from './local'
import type { Kind, Tool, Values } from './work'


const preferenceKey = 'startup-copilot.local-ai'
function preferences() {
  if(demo)return {...defaults,model:sampleModel}
  if (typeof window === 'undefined') return defaults
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null')
    if (validSettings(saved)) return saved
  } catch { /* Storage may be unavailable. */ }
  return defaults
}

class DesignFailure extends Error {}

export async function request(path: string, signal?: AbortSignal, body?: object) {
  if(demo)return (await import('../demo/browser')).browserRequest(path,signal,body)
  const response = await fetch('/api/' + path, {
    signal, method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok && data.error==='invalid_output' && typeof data.detail==='string') throw new DesignFailure(data.detail+' No new version saved.')
  if (!response.ok) throw new Error(data.error)
  return data
}



const messages: Record<string,string> = {
  stale_workspace: 'Workspace changed. Reopen the venture before saving.',
  invalid_work: 'Check record fields, linked sources and dependencies.',
  missing_draft: 'Review expired. Discard this preview and generate again.',
  storage_error: 'Save failed. Check local database access and free space.',
  stale_context: 'Brief changed. Reopen the venture before generating again.',
  missing_venture: 'Saved venture unavailable. Reopen a saved venture.',
  context_limit: 'The full brief, saved context and output exceed model capacity. Shorten the brief. No input was cut.',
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
  const [models, setModels] = useState<string[]>(demo?[sampleModel]:[])
  const [status, setStatus] = useState(demo?'Public demo · browser rules':'Checking Ollama…')
  const [progress, setProgress] = useState('')
  const [writing,setWriting]=useState(false)
  const [busy, setBusy] = useState(false)
  const [adaptive, setAdaptive] = useState(false)
  const reports: Partial<Record<Section, Diagnostic>> = {}
  for (const [key, activity] of Object.entries(venture?.activity ?? {}))
    reports[key as Section] = activity?.diagnostic
  const current = useRef<{ controller: AbortController, id?: string } | null>(null)

  async function discover() {
    if(demo)return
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
      const saved=preferences().model
      setSettings(s => ({ ...s, model: s.model || names[0] || '' }))
      setStatus(saved&&!names.includes(saved)?'Saved model '+saved+' is unavailable on local Ollama. Check the service model directory or choose another model.':
        names.length?'Ollama connected':'Ollama connected with no local models. Check the service model directory and retest.')
    } catch {
      if (!controller.signal.aborted) setStatus('Check the local API and Ollama. The worksheet remains available.')
    }
  }

  useEffect(() => {
    void discover()
    return () => current.current?.controller.abort()
  }, [])
  useEffect(() => {
    if (!demo && validSettings(settings) && models.includes(settings.model)) {
      try { localStorage.setItem(preferenceKey, JSON.stringify(settings)) } catch { /* Session only */ }
    }
  }, [settings, models])

  function cancel() {
    const job = current.current
    if (!demo && job?.id) void fetch('/api/generate/' + job.id, { method: 'DELETE' }).catch(() => {})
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

  async function work(input:{kind:Kind,data:Values,record?:string}|{approval:string}|
    {tool:Tool,question:string,record?:string,layout?:string,preserve?:Values,review?:true}) {
    if (!venture || busy) throw Error('Wait for the current action to complete.')
    const inference = 'tool' in input
    const controller = new AbortController()
    const id = crypto.randomUUID()
    const payload = {...input,revision:venture.revision,version:venture.workspace.version,
      ...(inference ? {id,settings} : {})}
    setBusy(true)
    setWriting(!inference)
    setProgress(inference ? demo?'Preparing a sample…':'Thinking locally · '+settings.model : 'Saving locally…')
    current.current = {controller,id:inference ? id : undefined}
    try {
      const endpoint=inference?'/assist':'approval' in input?'/approve-design':'/work'
      const saved:Venture|{token:string,data:Values}=await request('ventures/'+venture.id+endpoint,controller.signal,payload)
      if('token' in saved) {
        setProgress('')
        return saved
      }
      onSaved(saved)
      setProgress('')
      return saved.workspace.entries[0]
    } catch (e) {
      const message = controller.signal.aborted ? 'Cancelled. Reopen to verify the last saved version.' :
        e instanceof DesignFailure ? e.message : messages[e instanceof Error ? e.message : ''] || (demo?'Check browser storage and try again.':'Action not confirmed. Check the local server.')
      setProgress(message)
      throw Error(message)
    } finally { setWriting(false); setBusy(false); current.current=null }
  }

  const ready = demo || models.includes(settings.model) && validSettings(settings)
  function resetReports() {
    setProgress('')
  }
  return { settings, setSettings, models, status, busy, writing, progress, reports, ready, adaptive, setAdaptive,
    generate, cancel, discover, resetReports, work }
}

export type AI = ReturnType<typeof useLocalAI>
