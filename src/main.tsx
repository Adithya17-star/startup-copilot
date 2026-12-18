import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/studio.css'
import './components/local-ai.css'
import './components/workspaces.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)