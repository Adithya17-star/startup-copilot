import { useEffect, useRef, useState } from 'react'
import BusinessBrief from './BusinessBrief'
import type { Context } from '../lib/context'
import type { Diagnostic } from '../lib/local'
import { route } from '../lib/policy'
import { defaults, modes, sections, validSettings } from '../lib/local'
import type { Generation, Section, Settings } from '../lib/local'
import type { Blueprint } from '../types'
import './local-ai.css'

const preferenceKey = 'startup-copilot.local-ai'
function preferences() {
  if (typeof window === 'undefined') return defaults
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null')
    if (validSettings(saved)) return saved
  } catch { /* Storage may be unavailable. */ }
  return defaults
}

async function request(path: string, signal: AbortSignal, body?: object) {
  const response = await fetch('/api/' + path, {
    signal, method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}

interface Props {
  context: Context
  onApply: (next: Context) => void
  idea: string
  active: Section
  generated: boolean
  onResult: (key: Section, result: Partial<Blueprint>, model: string) => void
}

const messages: Record<string,string> = {
  context_limit: 'The brief and output allowance exceed the model context. Shorten the brief.',
  truncated: 'Output cut short. Try fewer suggestions or another model.',
  offline: 'Start Ollama and test the connection.',
  missing_model: 'Model unavailable. Test the connection to refresh the list.',
  timeout: 'Timed out. Increase the timeout or try Quick.',
  unsupported: 'Select a local model that supports JSON schemas with thinking off. Previous content kept.',
  invalid_output: 'Incomplete or invalid output. Previous content kept.',
  busy: 'Another generation is running.',
}

export default function LocalAI({ context, onApply, idea, active, generated, onResult }: Props) {
  const [settings, setSettings] = useState(preferences)
  const [models, setModels] = useState<string[]>([])
  const [status, setStatus] = useState('Checking Ollama…')
  const [progress, setProgress] = useState('')
  const [busy, setBusy] = useState(false)
  const [adaptive, setAdaptive] = useState(false)
  const [reports, setReports] = useState<Partial<Record<Section, Diagnostic>>>({})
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
        const data: Generation = await request('generate/' + key, controller.signal, {
          id, idea, settings: { ...settings, model }, context: context.fields,
        })
        const report = data.diagnostics[key]
        if (report) setReports(previous => ({ ...previous, [key]: report }))
        if (data.cancelled || controller.signal.aborted) break
        if (data.results[key]) {
          onResult(key, data.results, model)
          completed++
        } else {
          const code = data.errors[key] ?? 'invalid_output'
          failures.push(key + ' — ' + (messages[code] ?? 'No result.'))
          if (code !== 'invalid_output' && code !== 'truncated') break
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) failures.push(
        (error instanceof Error && messages[error.message]) || 'Check the local API and retry.')
    } finally {
      setBusy(false)
      setProgress((controller.signal.aborted ? 'Cancelled. ' : '') +
        completed + ' of ' + keys.length + ' updated in ' + ((performance.now() - start) / 1000).toFixed(2) + ' s. ' + failures.join(' '))
    }
  }

  const ready = models.includes(settings.model) && validSettings(settings)
  return <section className="local-ai" aria-label="Local AI settings">
    <BusinessBrief context={context} disabled={busy} onApply={onApply} />
    <div className="ai-row">
      <strong>Local AI</strong>
      <span role="status">{status}</span>
      <button disabled={busy} onClick={discover}>Test connection</button>
    </div>
    <div className="ai-row">
      <label>Active model
        <select disabled={busy || !models.length} value={settings.model}
          onChange={e => setSettings({ ...settings, model: e.target.value })}>
          {!models.length && <option value="">None available</option>}
          {models.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label>Mode
        <select disabled={busy} value={settings.mode}
          onChange={e => setSettings({ ...settings, mode: e.target.value as Settings['mode'] })}>
          {Object.keys(modes).map(mode => <option key={mode}>{mode}</option>)}
        </select>
      </label>
      <label>Timeout per section (10–600 s)
        <input type="number" min="10" max="600" disabled={busy} value={settings.timeout || ''}
          onChange={e => setSettings({ ...settings, timeout: Number(e.target.value) })}/>
      </label>
    </div>
    <label className="routing"><input type="checkbox" checked={adaptive} disabled={busy}
      onChange={e => setAdaptive(e.target.checked)} /> Adaptive routing (experimental, one model per run)</label>
    {adaptive && ready && <p>This section · {route([active], models, settings.model, true)} · All sections · {route(sections, models, settings.model, true)}</p>}
    <p>Up to {modes[settings.mode].items} suggestions per section · {modes[settings.mode].tokens[active]} output tokens for {active}.
      Each prompt uses the applied brief. Review all suggestions.</p>
    <div className="ai-row">
      {busy ? <button onClick={cancel}>Cancel generation</button> : <>
        <button disabled={!ready} onClick={() => generate([active])}>
          {generated ? 'Regenerate' : 'Generate'} {active}
        </button>
        <button disabled={!ready} onClick={() => generate(sections)}>Generate all eight</button>
      </>}
      <span role="status">{progress}</span>
    </div>
    {Object.values(reports).map(d => d && <details key={d.section} className="brief">
      <summary>{d.section} · {d.model} · {(d.durationMs/1000).toFixed(2)} s · {d.reason}
        {d.warnings.length > 0 ? ' · Review suggested' : ''}</summary>
      <p>Budget per attempt · {d.tokenBudget} · Total tokens in / out · {d.inputTokens ?? 'unknown'} / {d.outputTokens ?? 'unknown'} · Repairs {d.repairs}</p>
      {d.attempts.map((a, i) => <p key={i}>Attempt {i + 1} · {a.outputTokens ?? 'unknown'} / {a.limit} output tokens</p>)}
      {d.failures.length > 0 && <p>Validation · {d.failures.join(' ')}</p>}
      {d.warnings.length > 0 && <p>{d.warnings.join(' ')}</p>}
    </details>)}
  </section>
}
