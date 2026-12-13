import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function Card({ icon: Icon, title, children }: { icon: LucideIcon, title: string, children: ReactNode }) {
  return <section className="glass card"><h2><Icon/>{title}</h2>{children}</section>
}
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>
}
export function MetricGrid({ items }: { items: { label: string; value: string }[] }) {
  return <dl className="metrics">{items.map(m => <div className="glass" key={m.label}>
    <dt className="eyebrow">{m.label}</dt><dd>{m.value}</dd>
  </div>)}</dl>
}
export function ProgressRow({ label, value, pct }: { label: string; value: string; pct: number }) {
  return <label>{label} · {value}<progress value={pct} max={100}/></label>
}
export function BodyList({ items }: { items: string[] }) {
  return items.length ? <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>No entries yet.</p>
}
