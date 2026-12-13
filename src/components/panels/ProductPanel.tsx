import { Box, Layers, Gauge } from 'lucide-react'
import type { Product } from '../../types'
import { Card, Tag, BodyList } from '../ui'

export default function ProductPanel({ data }: { data: Product }) {
  return <>
    <Card icon={Box} title="Core features">{data.features.map((f,i) =>
      <div className="item" key={i}><h3>{f.name} <Tag>{f.priority}</Tag></h3><p>{f.description}</p></div>)}</Card>
    <div className="pair">
      <Card icon={Layers} title="Business model"><h3>Revenue streams</h3><BodyList items={data.revenueStreams}/>
        <h3>Pricing strategy</h3><p>{data.pricing}</p></Card>
      <Card icon={Gauge} title="Metrics to track"><BodyList items={data.kpis}/></Card>
    </div>
  </>
}
