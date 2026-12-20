import { Cpu, RefreshCw } from 'lucide-react'
import { modes, sections } from '../lib/local'
import type { Section, Settings } from '../lib/local'
import { route } from '../lib/policy'
import type { AI } from '../lib/useLocalAI'

export default function LocalAI({ ai, active }: { ai: AI, active: Section }) {
  const { settings, setSettings, models, status, busy, ready, adaptive, setAdaptive } = ai
  return <section className="settings">
    <div className="eyebrow"><Cpu/> On this device</div>
    <h2 id="dialog-title">Local AI settings</h2>
    <div className="spread">
      <span role="status">{status}</span>
      <button className="minor" disabled={busy} onClick={ai.discover}><RefreshCw/> Test connection</button>
    </div>
    <fieldset disabled={busy}>
      <label>Active model
        <select disabled={!models.length} value={settings.model}
          onChange={e => setSettings({ ...settings, model: e.target.value })}>
          {settings.model&&!models.includes(settings.model)&&<option disabled value={settings.model}>{settings.model} · unavailable</option>}
          {!settings.model&&!models.length && <option value="">None available</option>}
          {models.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <div className="pair">
        <label>Intelligence mode
          <select value={settings.mode}
            onChange={e => setSettings({ ...settings, mode: e.target.value as Settings['mode'] })}>
            {Object.keys(modes).map(mode => <option key={mode}>{mode}</option>)}
          </select>
        </label>
        <label>Timeout (10–600 seconds)
          <input type="number" min="10" max="600" value={settings.timeout || ''}
            onChange={e => setSettings({ ...settings, timeout: Number(e.target.value) })}/>
        </label>
      </div>
      <label className="toggle"><input type="checkbox" checked={adaptive} onChange={e => setAdaptive(e.target.checked)}/>
        Adaptive routing · experimental</label>
    </fieldset>
    {models.length > 0 && !ready && <p role="alert">Choose a model and a timeout of 10–600 whole seconds.</p>}
    {adaptive && ready && <p>This section · {route([active], models, settings.model, true)} · All sections · {route(sections, models, settings.model, true)}</p>}
    <p className="muted">Up to {modes[settings.mode].items} suggestions per section and {modes[settings.mode].tokens[active]} output tokens for {active}. Preferences are stored in this browser. Only your local Ollama service receives prompts.</p>
  </section>
}

export function Diagnostics({ ai }: { ai: AI }) {
  return <section>
    <div className="eyebrow"><Cpu/> Venture activity</div>
    <h2 id="dialog-title">Generation activity</h2>
    <p role="status">{ai.progress || 'Latest available diagnostics for this venture.'}</p>
    {ai.busy && <button className="minor" onClick={ai.cancel}>Cancel generation</button>}
    {Object.values(ai.reports).map(d => d && <details key={d.section}>
      <summary>{d.section} · {d.model} · {(d.durationMs/1000).toFixed(2)} s · {d.reason}
        {d.warnings.length > 0 ? ' · Review suggested' : ''}</summary>
      <p>Budget per attempt · {d.tokenBudget} · Total tokens in / out · {d.inputTokens ?? 'unknown'} / {d.outputTokens ?? 'unknown'} · Repairs {d.repairs}</p>
      {d.attempts.map((a, i) => <p key={i}>Attempt {i + 1} · {a.outputTokens ?? 'unknown'} / {a.limit} output tokens</p>)}
      {d.failures.length > 0 && <p>Validation · {d.failures.join(' ')}</p>}
      {d.warnings.length > 0 && <p>{d.warnings.join(' ')}</p>}
    </details>)}
  </section>
}
