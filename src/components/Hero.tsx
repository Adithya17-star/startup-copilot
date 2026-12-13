import { useState, useEffect, useRef } from 'react'

const EXAMPLES = [
  'AI mental health app for students',
  'On-demand home repair marketplace',
  'Restaurant inventory management SaaS',
  'Sustainable fashion resale platform',
  'AR interior design app for homeowners',
]

const WORDS = ['Blueprint', 'Business Plan', 'Pitch', 'Roadmap', 'Landing Page']

interface HeroProps {
  onLaunch: (idea: string) => void
  error: string
  initialIdea: string
}

export default function Hero({ onLaunch, error, initialIdea }: HeroProps) {
  const [idea, setIdea] = useState(initialIdea)
  const [wordIdx, setWordIdx] = useState(0)
  const [displayed, setDisplayed] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const heroRef = useRef<HTMLElement>(null)

  // Typewriter effect
  useEffect(() => {
    const word = WORDS[wordIdx]
    let timeout: ReturnType<typeof setTimeout>

    if (!deleting && displayed.length < word.length) {
      timeout = setTimeout(() => setDisplayed(word.slice(0, displayed.length + 1)), 80)
    } else if (!deleting && displayed.length === word.length) {
      timeout = setTimeout(() => setDeleting(true), 2000)
    } else if (deleting && displayed.length > 0) {
      timeout = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 40)
    } else if (deleting && displayed.length === 0) {
      setDeleting(false)
      setWordIdx((i) => (i + 1) % WORDS.length)
    }

    return () => clearTimeout(timeout)
  }, [displayed, deleting, wordIdx])

  // Mouse parallax
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      setMousePos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight })
    }
    window.addEventListener('mousemove', handler)
    return () => window.removeEventListener('mousemove', handler)
  }, [])

  function handleLaunch() {
    if (idea.trim()) onLaunch(idea)
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleLaunch()
  }

  return (
    <section ref={heroRef} style={{
      minHeight: '100vh', position: 'relative', zIndex: 1,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '6rem 1.5rem 4rem', overflow: 'hidden',
    }}>
      {/* Nav */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '1rem 2.5rem',
        background: 'rgba(3,7,18,0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700,
          display: 'flex', alignItems: 'center', gap: '.5rem',
        }}>
          <span style={{
            background: 'linear-gradient(135deg, #6366F1, #14B8A6)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>⚡ Startup Copilot</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{
            fontSize: '.75rem', fontWeight: 600, letterSpacing: '.08em',
            textTransform: 'uppercase', color: 'var(--muted)',
          }}>Local worksheet</span>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '.5rem',
            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
            padding: '.35rem .85rem', borderRadius: 99,
          }}>
            <div className="glow-dot" style={{ width: 6, height: 6 }}></div>
            <span style={{ fontSize: '.75rem', color: 'var(--green)', fontWeight: 600 }}>Live</span>
          </div>
        </div>
      </nav>

      {/* Animated background orbs */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute',
          width: 800, height: 800, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 65%)',
          top: `${-10 + mousePos.y * 5}%`,
          left: `${-10 + mousePos.x * 5}%`,
          transition: 'top .8s ease, left .8s ease',
          filter: 'blur(40px)',
        }} />
        <div style={{
          position: 'absolute',
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(20,184,166,0.08) 0%, transparent 65%)',
          bottom: `${-5 + mousePos.y * 3}%`,
          right: `${-5 + mousePos.x * 3}%`,
          transition: 'bottom .8s ease, right .8s ease',
          filter: 'blur(60px)',
        }} />
        <div style={{
          position: 'absolute',
          width: 400, height: 400, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.06) 0%, transparent 65%)',
          top: '60%', left: '30%',
          filter: 'blur(80px)',
        }} />
        {/* Grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* Hero content */}
      <div style={{ maxWidth: 780, textAlign: 'center', position: 'relative', zIndex: 2 }}>

        {/* Eyebrow */}
        <div className="animate-fade-up" style={{
          display: 'inline-flex', alignItems: 'center', gap: '.6rem',
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.25)',
          padding: '.4rem 1.1rem', borderRadius: 99,
          marginBottom: '1.75rem',
        }}>
          <div className="glow-dot"></div>
          <span style={{ fontSize: '.78rem', fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--indigo3)' }}>
            Optional local AI
          </span>
        </div>

        {/* Headline */}
        <h1 className="animate-fade-up delay-1" style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(2.6rem, 6vw, 5rem)',
          fontWeight: 800, lineHeight: 1.05,
          letterSpacing: '-0.03em',
          marginBottom: '1.5rem',
        }}>
          From idea to{' '}
          <span style={{
            background: 'linear-gradient(135deg, #818CF8 0%, #14B8A6 50%, #EC4899 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            {displayed}
            <span style={{
              display: 'inline-block', width: 3, height: '1em',
              background: '#818CF8', marginLeft: 2, verticalAlign: 'middle',
              animation: 'pulse 1s ease-in-out infinite',
            }} />
          </span>
          <br />on your device
        </h1>

        <p className="animate-fade-up delay-2" style={{
          fontSize: '1.1rem', color: 'var(--light)', lineHeight: 1.75,
          maxWidth: 560, margin: '0 auto 2.5rem',
        }}>
          Explore eight planning sections and download a draft landing page. Choose a local model after opening. Refresh clears your work.
        </p>

        {/* Error */}
        {error && (
          <div role="alert" style={{
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
            borderRadius: 12, padding: '1rem 1.25rem',
            color: '#FCA5A5', fontSize: '.88rem', marginBottom: '1.25rem',
            textAlign: 'left',
          }}>⚠️ {error}</div>
        )}

        {/* Input */}
        <div className="animate-fade-up delay-3" style={{
          background: 'rgba(13,20,36,0.8)',
          border: '1px solid rgba(99,102,241,0.2)',
          borderRadius: 20, padding: '1.25rem',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 0 80px rgba(99,102,241,0.1)',
          transition: 'border-color .3s, box-shadow .3s',
          marginBottom: '1.5rem',
        }}
          onFocus={() => {}}
        >
          <textarea aria-label="Startup idea"
            value={idea}
            onChange={e => setIdea(e.target.value)}
            onKeyDown={handleKey}
            maxLength={2000}
            rows={4}
            placeholder='Describe your startup idea in detail... e.g. "An AI-powered app that matches remote workers with coworking spaces based on their work style, mood, and budget — with real-time availability and community features."'
            style={{
              width: '100%', background: 'transparent',
              border: 'none', outline: 'none',
              color: 'var(--white)', fontFamily: 'var(--font-body)',
              fontSize: '1rem', lineHeight: 1.7, resize: 'none',
            }}
          />
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            paddingTop: '1rem', borderTop: '1px solid rgba(99,102,241,0.1)',
            marginTop: '.5rem',
          }}>
            <span style={{ fontSize: '.78rem', color: 'var(--muted)' }}>
              {idea.length}/2000 · ⌘+Enter to open
            </span>
            <button
              onClick={handleLaunch}
              disabled={!idea.trim()}
              style={{
                display: 'flex', alignItems: 'center', gap: '.6rem',
                background: idea.trim()
                  ? 'linear-gradient(135deg, #6366F1, #4F46E5)'
                  : 'rgba(99,102,241,0.2)',
                color: '#fff', border: 'none',
                cursor: idea.trim() ? 'pointer' : 'not-allowed',
                padding: '.8rem 1.75rem', borderRadius: 12,
                fontFamily: 'var(--font-display)', fontSize: '.95rem', fontWeight: 700,
                transition: 'all .2s',
                boxShadow: idea.trim() ? '0 4px 20px rgba(99,102,241,0.3)' : 'none',
              }}
              onMouseEnter={e => {
                if (idea.trim()) {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'
                  ;(e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 30px rgba(99,102,241,0.5)'
                }
              }}
              onMouseLeave={e => {
                ;(e.currentTarget as HTMLButtonElement).style.transform = ''
                ;(e.currentTarget as HTMLButtonElement).style.boxShadow = idea.trim() ? '0 4px 20px rgba(99,102,241,0.3)' : 'none'
              }}
            >
              <span>Open Blueprint</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Example chips */}
        <div className="animate-fade-up delay-4" style={{
          display: 'flex', flexWrap: 'wrap', gap: '.5rem', justifyContent: 'center',
        }}>
          {EXAMPLES.map(ex => (
            <button
              key={ex}
              onClick={() => setIdea(ex)}
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'var(--muted)', padding: '.38rem .85rem',
                borderRadius: 99, fontSize: '.76rem', cursor: 'pointer',
                transition: 'all .2s', maxWidth: 280,
                textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => {
                const t = e.currentTarget
                t.style.background = 'rgba(99,102,241,0.1)'
                t.style.borderColor = 'rgba(99,102,241,0.3)'
                t.style.color = 'var(--white)'
              }}
              onMouseLeave={e => {
                const t = e.currentTarget
                t.style.background = 'rgba(255,255,255,0.03)'
                t.style.borderColor = 'rgba(255,255,255,0.08)'
                t.style.color = 'var(--muted)'
              }}
            >
              {ex.length > 45 ? ex.slice(0, 45) + '...' : ex}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="animate-fade-up delay-5" style={{
          display: 'flex', gap: '2.5rem', justifyContent: 'center',
          marginTop: '3rem', flexWrap: 'wrap',
        }}>
          {[
            { num: '8', label: 'Planning Sections' },
            { num: 'HTML', label: 'Download' },
            { num: 'Local', label: 'In this tab' },
            { num: 'AI', label: 'Optional' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800,
                background: 'linear-gradient(135deg, var(--indigo3), var(--teal))',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>{s.num}</div>
              <div style={{ fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginTop: '.2rem' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}