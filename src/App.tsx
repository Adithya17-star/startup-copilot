import { useState } from 'react'
import Hero from './components/Hero'
import Loading from './components/Loading'
import Output from './components/Output'
import { generateBlueprint } from './lib/api'
import type { Blueprint } from './types'

type AppState = 'hero' | 'loading' | 'output'

export default function App() {
  const [state, setState] = useState<AppState>('hero')
  const [idea, setIdea] = useState('')
  const [blueprint, setBlueprint] = useState<Blueprint | null>(null)
  const [error, setError] = useState('')

  async function handleLaunch(userIdea: string) {
    setIdea(userIdea)
    setError('')
    setState('loading')
    window.scrollTo({ top: 0 })

    try {
      const data = await generateBlueprint(userIdea)
      setBlueprint(data)
      setState('output')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not prepare your worksheet. Please try again.'
      setError(msg)
      setState('hero')
    }
  }

  function handleReset() {
    setState('hero')
    setBlueprint(null)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      {state === 'hero' && (
        <Hero initialIdea={idea} onLaunch={handleLaunch} error={error} />
      )}
      {state === 'loading' && (
        <Loading />
      )}
      {state === 'output' && blueprint && (
        <Output blueprint={blueprint} idea={idea.trim()} onReset={handleReset} />
      )}
    </>
  )
}