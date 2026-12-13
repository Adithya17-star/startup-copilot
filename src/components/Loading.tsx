export default function Loading() {
  return (
    <div role="status" style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '2rem', position: 'relative', zIndex: 1,
    }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute', width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
        top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        pointerEvents: 'none',
      }} />

      <div style={{ maxWidth: 500, width: '100%', textAlign: 'center', position: 'relative', zIndex: 2 }}>

        {/* Spinner */}
        <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 2rem' }}>
          <svg width="80" height="80" viewBox="0 0 80 80" style={{ position: 'absolute', inset: 0 }}>
            <circle cx="40" cy="40" r="35" fill="none" stroke="var(--border)" strokeWidth="3"/>
            <circle cx="40" cy="40" r="35" fill="none"
              stroke="url(#spinGrad)" strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="220"
              strokeDashoffset="60"
              style={{ animation: 'spin 1.5s linear infinite', transformOrigin: 'center' }}
            />
            <defs>
              <linearGradient id="spinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366F1"/>
                <stop offset="100%" stopColor="#14B8A6"/>
              </linearGradient>
            </defs>
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '1.75rem',
          }}>
            …
          </div>
        </div>

        <h2 style={{
          fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700,
          marginBottom: '.5rem', color: 'var(--white)',
        }}>
          Building your blueprint...
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '.88rem', marginBottom: '2rem' }}>
          Preparing your local worksheet
        </p>

      </div>
    </div>
  )
}
