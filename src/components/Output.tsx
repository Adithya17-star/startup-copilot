import {demo} from '../lib/runtime'
import type { Venture } from '../lib/ventures'
import { useState } from 'react'
import type { Decision } from '../lib/knowledge'
import BusinessKnowledge from './BusinessKnowledge'
import { businessContext } from '../lib/context'

import { conflicts } from '../lib/consistency'
import { ArrowLeft, ArrowRight, BookOpen, Cpu, FileText, History, Sparkles } from 'lucide-react'
import BusinessBrief from './BusinessBrief'
import type { Context } from '../lib/context'
import type { AI } from '../lib/useLocalAI'
import Workspaces from './Workspaces'
import { spaces, spaceKeys, isSpace, modules, ventureName } from '../lib/studio'
import type { Destination } from '../lib/studio'
import { sections } from '../lib/local'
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
  venture?: Venture
  saving?: boolean
  onDirty?: (dirty:boolean) => void
  decide?: (change:Decision) => Promise<void>
  onApply?: (context: Context) => Promise<void>
  ai?: AI
  settings?: () => void
  activity?: () => void
}

export default function Output({ blueprint: initial, idea, onReset, active = 'pitch', open,
  venture, saving, onApply, onDirty, decide, ai, settings, activity }: OutputProps) {
  const [editing,setEditing] = useState<'brief'|'knowledge'|'workspace'|null>(null)
  const [briefKey,setBriefKey] = useState(0)
  const [collapsed,setCollapsed]=useState(false)
  function mark(kind:'brief'|'knowledge'|'workspace',dirty:boolean) {
    setEditing(dirty ? kind : null)
    onDirty?.(dirty)
  }
  const context = venture?.context ?? businessContext(idea)
  const generated = venture?.results ?? {}
  const sources = venture?.sources ?? {}
  const stale = sections.filter(key => sources[key] && sources[key]?.contextRevision !== venture?.revision)
  const warnings = conflicts(generated)
  const brief = active === 'brief'
  const knowledge = active === 'knowledge'
  const space = isSpace(active) ? active : undefined
  const section = brief || knowledge || isSpace(active) ? 'pitch' : active
  const report = ai?.reports[section]
  const activityStatus = venture?.activity[section]
  const [showRetained, setShowRetained] = useState(false)
  const groundedFallback = !ai?.busy && !!venture && (section === 'pitch' || section === 'website') && activityStatus?.status === 'failed' && !showRetained
  const blueprint = { ...initial, ...generated, ...(groundedFallback ? { [section]: initial[section] } : {}) }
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


  return <main className={collapsed?'desk focused':'desk'}>
    <aside className="rail glass" id="workspace-nav" hidden={collapsed}>
      <div className="rail-content">
      <button className="back" onClick={onReset}><ArrowLeft/> Back to Studio</button>
      <p className="eyebrow">Your venture</p>
      <strong className="venture-title">{venture?.name ?? ventureName(context)}</strong>
      <nav aria-label="Business sections">
        <button aria-current={brief ? 'page' : undefined} onClick={() => open?.('brief')}><FileText/>Business brief</button>
        <button aria-current={knowledge ? 'page' : undefined} onClick={() => open?.('knowledge')}><BookOpen/>Business Knowledge</button>
        {sections.map(id => {
          const { label, icon: Icon } = modules[id]
          return <button key={id} onClick={() => open?.(id)} aria-current={active === id ? 'page' : undefined}>
            <Icon/>{label}{sources[id] && <Sparkles aria-label={stale.includes(id) ? 'Earlier draft' : demo?'Sample draft':'AI draft'}/>}
          </button>
        })}
      </nav>
      {venture && <nav className="space-nav" aria-label="Founder workspaces">
        {spaceKeys.map(id => {
          const {icon:Icon,label}=spaces[id]
          return <button key={id} aria-current={active===id?'page':undefined} onClick={()=>open?.(id)}><Icon/>{label}</button>
        })}
      </nav>}
      <button className="model" onClick={settings}><Cpu/>{ai?.models.length ? ai.settings.model : 'Local AI settings'}</button>
      </div>
    </aside>
    <section className="document">
      <div className="spread">
        <button className="minor" aria-controls="workspace-nav" aria-expanded={!collapsed}
          onClick={()=>setCollapsed(!collapsed)}>{collapsed?'Show navigation':'Hide navigation'}</button>
        <span className="eyebrow">{venture?.name || 'Founder workspace'} · 8 sections</span>
        <button className="minor" onClick={activity}><History/> Activity</button>
      </div>
      <h1 id="workspace-title" tabIndex={-1}>{space ? spaces[space].label : brief ? 'Business brief' : knowledge ? 'Business Knowledge' : modules[section].label}</h1>
      {editing && editing !== active && !(space && editing==="workspace") && <p className="notice">Unsaved changes in {editing === 'brief' ? 'Business brief' : editing==='workspace' ? 'your workspace' : 'Business Knowledge'}. Generation uses saved decisions.</p>}
      <div hidden={!brief} className="glass brief-page">
        <BusinessBrief key={briefKey} context={context} disabled={!!ai?.busy || !!saving || editing === 'workspace' || editing === 'knowledge'}
          onApply={onApply} onDirty={dirty => mark('brief',dirty)}/>
      </div>
      {venture && decide && <div hidden={!knowledge}>
        <BusinessKnowledge settings={!demo&&ai?.ready?ai.settings:undefined} research={ai?async data=>{await ai.work({kind:'task',data})}:undefined} venture={venture} disabled={!!ai?.busy || !!saving || editing === 'workspace' || editing === 'brief'}
          onDirty={dirty => mark('knowledge',dirty)} save={async change => {
            await decide(change)
            setBriefKey(n => n+1)
          }}/>
      </div>}
      {venture && ai && decide && <div hidden={!space}>
        <Workspaces venture={venture} space={space} ai={ai} open={open} roadmap={blueprint.roadmap}
          locked={!!saving || editing==='brief' || editing==='knowledge'} dirty={value=>mark('workspace',value)}
          decide={async change=>{await decide(change);setBriefKey(n=>n+1)}}/>
      </div>}
      {!brief && !knowledge && !space && <>
        <p className="source">{stale.includes(section) && <strong>Earlier brief · review knowledge changes before reuse. </strong>}
          {!groundedFallback && venture?.sources[section] && <span>Knowledge revision {venture.sources[section]?.knowledgeRevision ?? 'untracked'} · </span>}
          {groundedFallback ? 'Local grounded plan · AI generation failed · Knowledge revision ' + venture?.revision : sources[section] ? demo?'Sample draft · Built with browser rules. Verify assumptions.':'AI draft · may include grounded planning fields · ' + sources[section]?.model + ' · Verify assumptions before use.' : 'Local worksheet · Proposed plan and unverified assumptions.'}</p>
        {ai && <div className="runbar glass">
          <button className="primary" disabled={saving || ai.busy || !ai.ready}
            onClick={() => ai.generate([section])}><Sparkles/>{sources[section] ? 'Regenerate' : 'Generate'} {modules[section].label}</button>
          <button className="minor" disabled={saving || ai.busy || !ai.ready}
            onClick={() => ai.generate(sections)}>Generate all eight</button>
          <button className="configure" onClick={settings}><Cpu/>{demo?'Demo settings':ai.ready ? ai.settings.mode + ' · ' + ai.settings.timeout + 's' : 'Set up local AI'}</button>
          {!ai.ready && <p>{ai.status}</p>}
          {!ai.busy && ai.progress && <p role="status">{ai.progress}</p>}
          {report && <button className="report-link" onClick={activity}>{report.model} · {report.reason} · {(report.durationMs/1000).toFixed(2)}s</button>}
        </div>}
        {!ai?.busy && activityStatus && activityStatus.status !== 'completed' &&
          <p className="notice">Latest generation · {activityStatus.status} {activityStatus.error}</p>}
        {sources[section] && (stale.includes(section) || activityStatus?.status === 'failed' || activityStatus?.status === 'cancelled') && (section === 'pitch' || section === 'website') && <p className="notice">Review retained copy against current claim rules before sharing; earlier drafts may contain unsupported claims.</p>}
        {groundedFallback && sources[section] && <button className="minor" onClick={() => setShowRetained(true)}>View retained AI draft</button>}
        {showRetained && <button className="minor" onClick={() => setShowRetained(false)}>Show grounded plan when generation fails</button>}
        {warnings.map(w => <p key={w} className="notice">{w}</p>)}
        {report?.warnings.map(w => <p key={w} className="notice">{w}</p>)}
        <div className="results" key={active}>{renderPanel()}</div>
      </>}
      <div className="spread foot">
        <button className="minor" onClick={onReset}><ArrowLeft/> Studio</button>
        {!space && <button className="minor" onClick={() => open?.(brief || knowledge ? 'pitch' : next)}>Next · {brief || knowledge ? 'Pitch' : modules[next].label}<ArrowRight/></button>}
      </div>
    </section>
  </main>
}
