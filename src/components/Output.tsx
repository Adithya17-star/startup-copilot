import { useState } from 'react'
import { businessContext, headline } from '../lib/context'
import { worksheet, landingPage } from '../lib/api'
import { conflicts } from '../lib/consistency'
import { ArrowLeft, ArrowRight, Cpu, FileText, History, Sparkles } from 'lucide-react'
import BusinessBrief from './BusinessBrief'
import type { Context } from '../lib/context'
import type { AI, ResultHandler } from '../lib/useLocalAI'
import { modules, ventureName } from '../lib/studio'
import type { Destination } from '../lib/studio'
import { sections } from '../lib/local'
import type { Section } from '../lib/local'
import type { Blueprint } from '../types'
import PitchPanel from './panels/PitchPanel'
import MarketPanel from './panels/MarketPanel'
import ProductPanel from './panels/ProductPanel'
import RoadmapPanel from './panels/RoadmapPanel'
import TechPanel from './panels/TechPanel'
import FinancePanel from './panels/FinancePanel'
import GTMPanel from './panels/GTMPanel'
import WebsitePanel from './panels/WebsitePanel'


interface OutputProps {
  blueprint: Blueprint
  idea: string
  onReset: () => void
  active?: Destination
  open?: (target: Destination) => void
  context?: Context
  onApply?: (context: Context) => void
  ai?: AI
  settings?: () => void
  activity?: () => void
}

export default function Output({ blueprint: initial, idea, onReset, active = 'pitch', open,
  context = businessContext(idea), onApply, ai, settings, activity }: OutputProps) {
  const [edited, setEdited] = useState(false)
  const [generated, setGenerated] = useState<Partial<Blueprint>>({})
  const [stale, setStale] = useState<Section[]>([])
  const [sources, setSources] = useState<Partial<Record<Section, string>>>({})
  const base = edited ? { ...worksheet(context), website: landingPage(headline(context)) } : initial
  const blueprint = { ...base, ...generated }
  const warnings = conflicts(generated)
  const brief = active === 'brief'
  const section = brief ? 'pitch' : active
  const report = ai?.reports[section]
  const onResult: ResultHandler = (key, result, model) => {
    setStale(previous => previous.filter(item => item !== key))
    setGenerated(previous => ({ ...previous, ...result }))
    setSources(previous => ({ ...previous, [key]: model }))
  }
  const next = sections[(sections.indexOf(section) + 1) % sections.length]

  function renderPanel() {
    switch (active) {
      case 'pitch':   return <PitchPanel data={blueprint.pitch} />
      case 'market':  return <MarketPanel data={blueprint.market} />
      case 'product': return <ProductPanel data={blueprint.product} />
      case 'roadmap': return <RoadmapPanel data={blueprint.roadmap} />
      case 'tech':    return <TechPanel data={blueprint.tech} />
      case 'finance': return <FinancePanel data={blueprint.finance} />
      case 'gtm':     return <GTMPanel data={blueprint.gtm} />
      case 'website': return <WebsitePanel html={blueprint.website} />
      default:        return null
    }
  }


  return <main className="desk">
    <aside className="rail glass">
      <button className="back" onClick={onReset}><ArrowLeft/> Back to Studio</button>
      <p className="eyebrow">Your venture</p>
      <strong className="venture-title">{ventureName(context)}</strong>
      <nav aria-label="Business sections">
        <button aria-current={brief ? 'page' : undefined} onClick={() => open?.('brief')}><FileText/>Business brief</button>
        {sections.map(id => {
          const { label, icon: Icon } = modules[id]
          return <button key={id} onClick={() => open?.(id)} aria-current={active === id ? 'page' : undefined}>
            <Icon/>{label}{sources[id] && <Sparkles aria-label={stale.includes(id) ? 'Earlier draft' : 'AI draft'}/>}
          </button>
        })}
      </nav>
      <button className="model" onClick={settings}><Cpu/>{ai?.models.length ? ai.settings.model : 'Local AI settings'}</button>
    </aside>
    <section className="document">
      <div className="spread">
        <span className="eyebrow">Founder workspace · 8 sections</span>
        <button className="minor" onClick={activity}><History/> Activity</button>
      </div>
      <h1 id="workspace-title" tabIndex={-1}>{brief ? 'Business brief' : modules[section].label}</h1>
      <div hidden={!brief} className="glass brief-page">
        <BusinessBrief context={context} disabled={!!ai?.busy} onApply={nextContext => {
          setEdited(true)
          setStale(Object.keys(generated) as Section[])
          onApply?.(nextContext)
        }}/>
      </div>
      {!brief && <>
        <p className="source">{stale.includes(section) && <strong>Earlier brief · regenerate before use. </strong>}
          {sources[section] ? 'AI draft · ' + sources[section] + ' · Verify assumptions before use.' : 'Local worksheet · Planning prompts and unverified assumptions.'}</p>
        {ai && <div className="runbar glass">
          <button className="primary" disabled={ai.busy || !ai.ready}
            onClick={() => ai.generate([section], context, onResult)}><Sparkles/>{sources[section] ? 'Regenerate' : 'Generate'} {modules[section].label}</button>
          <button className="minor" disabled={ai.busy || !ai.ready}
            onClick={() => ai.generate(sections, context, onResult)}>Generate all eight</button>
          <button className="configure" onClick={settings}><Cpu/>{ai.ready ? ai.settings.mode + ' · ' + ai.settings.timeout + 's' : 'Set up local AI'}</button>
          {!ai.ready && <p>{ai.status}</p>}
          {!ai.busy && ai.progress && <p role="status">{ai.progress}</p>}
          {report && <button className="report-link" onClick={activity}>{report.model} · {report.reason} · {(report.durationMs/1000).toFixed(2)}s</button>}
        </div>}
        {warnings.map(w => <p key={w} className="notice">{w}</p>)}
        {report?.warnings.map(w => <p key={w} className="notice">{w}</p>)}
        <div className="results" key={active}>{renderPanel()}</div>
      </>}
      <div className="spread foot">
        <button className="minor" onClick={onReset}><ArrowLeft/> Studio</button>
        <button className="minor" onClick={() => open?.(brief ? 'pitch' : next)}>Next · {brief ? 'Pitch' : modules[next].label}<ArrowRight/></button>
      </div>
    </section>
  </main>
}
