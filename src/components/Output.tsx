import { useState } from 'react'
import { businessContext, headline } from '../lib/context'
import { worksheet, landingPage } from '../lib/api'
import { conflicts } from '../lib/consistency'
import LocalAI from './LocalAI'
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

const TABS = [
  { id: 'pitch',   icon: '🎯', label: 'Pitch',        color: '#6366F1' },
  { id: 'market',  icon: '📊', label: 'Market',       color: '#14B8A6' },
  { id: 'product', icon: '⚡', label: 'Product',      color: '#EC4899' },
  { id: 'roadmap', icon: '🗺️', label: 'Roadmap',     color: '#F59E0B' },
  { id: 'tech',    icon: '💻', label: 'Tech Stack',   color: '#10B981' },
  { id: 'finance', icon: '💰', label: 'Financials',   color: '#8B5CF6' },
  { id: 'gtm',     icon: '🚀', label: 'Go-to-Market', color: '#EF4444' },
  { id: 'website', icon: '🌐', label: 'Landing Page', color: '#06B6D4' },
] as const

interface OutputProps {
  blueprint: Blueprint
  idea: string
  onReset: () => void
}

export default function Output({ blueprint: initial, idea, onReset }: OutputProps) {
  const [active, setActive] = useState<Section>('pitch')
  const [context, setContext] = useState(() => businessContext(idea))
  const [edited, setEdited] = useState(false)
  const [generated, setGenerated] = useState<Partial<Blueprint>>({})
  const [stale, setStale] = useState<Section[]>([])
  const base = edited ? { ...worksheet(context), website: landingPage(headline(context)) } : initial
  const blueprint = { ...base, ...generated }
  const warnings = conflicts(generated)
  const [sources, setSources] = useState<Partial<Record<Section, string>>>({})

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

  const activeTab = TABS.find(t => t.id === active)

  return (
    <div style={{ minHeight: '100vh', position: 'relative', zIndex: 1 }}>

      {/* Nav */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '1rem 2.5rem',
        background: 'rgba(3,7,18,0.9)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700,
          background: 'linear-gradient(135deg, #6366F1, #14B8A6)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>⚡ Startup Copilot</div>

        <button onClick={onReset} style={{
          display: 'flex', alignItems: 'center', gap: '.5rem',
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          color: 'var(--light)', padding: '.5rem 1.1rem', borderRadius: 10,
          fontSize: '.85rem', cursor: 'pointer', fontFamily: 'var(--font-body)',
          transition: 'all .2s',
        }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(99,102,241,0.3)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--white)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--light)'; }}
        >
          ← Edit Idea
        </button>
      </nav>

      {/* Header */}
      <div style={{ paddingTop: '5rem', textAlign: 'center', padding: '7rem 1.5rem 2rem' }}>
        <div style={{
          display: 'inline-block',
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.2)',
          color: 'var(--indigo3)', padding: '.5rem 1.5rem',
          borderRadius: 99, fontSize: '.85rem', fontWeight: 500,
          marginBottom: '1.25rem', maxWidth: 700,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          💡 {idea.length > 90 ? idea.slice(0, 87) + '...' : idea}
        </div>
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
          fontWeight: 800, marginBottom: '.5rem',
          background: 'linear-gradient(135deg, #F8FAFC, #CBD5E1)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>Your Startup Blueprint</h2>
        <p style={{ color: 'var(--muted)', fontSize: '.9rem' }}>
          Local planning worksheet · {TABS.length} sections
        </p>
      </div>

      <LocalAI context={context} onApply={next => {
        setEdited(true)
        setContext(next)
        setStale(Object.keys(generated) as Section[])
      }} idea={idea} active={active} generated={!!sources[active]} onResult={(key, result, model) => {
        setStale(previous => previous.filter(item => item !== key))
        setGenerated(previous => ({ ...previous, ...result }))
        setSources(previous => ({ ...previous, [key]: model }))
      }} />

      {warnings.map(w => <p className="local-ai" role="status" key={w}>{w}</p>)}
      {/* Tabs */}
      <div style={{
        position: 'sticky', top: 64, zIndex: 50,
        background: 'rgba(3,7,18,0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{
          display: 'flex', overflowX: 'auto',
          maxWidth: 1200, margin: '0 auto', padding: '0 1.5rem',
          gap: '.15rem', scrollbarWidth: 'none',
        }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '.45rem',
                padding: '.9rem 1.1rem', background: 'none', border: 'none',
                cursor: 'pointer', whiteSpace: 'nowrap',
                color: active === tab.id ? tab.color : 'var(--muted)',
                fontFamily: 'var(--font-body)', fontSize: '.82rem', fontWeight: 600,
                borderBottom: active === tab.id ? `2px solid ${tab.color}` : '2px solid transparent',
                transition: 'all .2s',
                letterSpacing: '.01em',
              }}
              onMouseEnter={e => { if (active !== tab.id) (e.currentTarget as HTMLButtonElement).style.color = 'var(--light)'; }}
              onMouseLeave={e => { if (active !== tab.id) (e.currentTarget as HTMLButtonElement).style.color = 'var(--muted)'; }}
            >
              <span style={{ fontSize: '.9rem' }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panel */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1.5rem 6rem' }}>
        {/* Panel header */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '.75rem',
          marginBottom: '1.5rem', paddingBottom: '1rem',
          borderBottom: '1px solid rgba(255,255,255,0.04)',
        }}>
          <span style={{ fontSize: '1.5rem' }}>{activeTab?.icon}</span>
          <div>
            <h3 style={{
              fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700,
              color: activeTab?.color,
            }}>{activeTab?.label}</h3>
            <p style={{ fontSize: '.78rem', color: 'var(--muted)', marginTop: '.1rem' }}>
              {stale.includes(active) && <strong>Earlier brief · regenerate before use. </strong>}
              {sources[active] ? 'AI suggestions from ' + sources[active] + ' · Unverified assumptions. Check before use.' : 'Planning worksheet · Your idea is shown above. Unknowns require evidence.'}
            </p>
          </div>
        </div>

        <div key={active} className="animate-fade-up">
          {renderPanel()}
        </div>
      </div>
    </div>
  )
}