import { Map, Users, Landmark } from 'lucide-react'
import type { Roadmap } from '../../types'
import { Card, BodyList } from '../ui'

export default function RoadmapPanel({ data }: { data: Roadmap }) {
  return <>
    <Card icon={Map} title="Execution roadmap">{data.phases.map((p,i) =>
      <div className="item" key={i}><span className="eyebrow">{p.phase} · {p.timeline}</span>
        <h3>{p.title}</h3><p>{p.description}</p><BodyList items={p.milestones}/></div>)}</Card>
    <div className="pair">
      <Card icon={Users} title="Team to build"><BodyList items={data.team}/></Card>
      <Card icon={Landmark} title="Funding requirements"><p>{data.funding}</p></Card>
    </div>
  </>
}
