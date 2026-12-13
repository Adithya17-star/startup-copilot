import { Users, Telescope, TrendingUp } from 'lucide-react'
import type { Market } from '../../types'
import { Card, Tag, MetricGrid, BodyList } from '../ui'

export default function MarketPanel({ data }: { data: Market }) {
  return <>
    <MetricGrid items={data.metrics}/>
    <Card icon={Users} title="Target segments">{data.segments.map((s,i) =>
      <div className="item" key={i}><h3>{s.name} <Tag>{s.size}</Tag></h3><p>{s.description}</p></div>)}</Card>
    <div className="pair">
      <Card icon={Telescope} title="Competitive landscape"><p>{data.competitiveSummary}</p>
        {data.alternatives && <BodyList items={data.alternatives}/>}
        {data.competitors.map((c,i) => <div className="item" key={i}><h3>{c.name} <Tag>{c.threat} threat</Tag></h3><p>{c.weakness}</p></div>)}</Card>
      <Card icon={TrendingUp} title="Trends to investigate"><BodyList items={data.trends}/></Card>
    </div>
  </>
}
