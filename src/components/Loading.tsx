import { Loader2, Square } from 'lucide-react'
export default function Loading({ text, onCancel }: { text: string, onCancel?: () => void }) {
  return <div className="running glass">
    <Loader2 className="spin"/><span role="status">{text}</span>
    {onCancel && <button className="minor" onClick={onCancel}><Square/> Cancel generation</button>}
  </div>
}
