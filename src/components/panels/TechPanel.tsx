import { Code2, Network, Wrench, Zap } from 'lucide-react'
import type { Tech } from '../../types'
import { Card, Tag, BodyList } from '../ui'

export default function TechPanel({ data }: { data: Tech }) {
  return <>
    <Card icon={Code2} title="Recommended stack">{data.stack.map((t,i) =>
      <div className="item" key={i}><h3>{t.tech} <Tag>{t.role}</Tag></h3><p>{t.reason}</p></div>)}</Card>
    <Card icon={Network} title="Architecture"><p>{data.architecture}</p><h3>MVP timeline</h3><p>{data.mvpTimeline}</p></Card>
    <div className="pair">
      <Card icon={Zap} title="Technical challenges"><BodyList items={data.challenges}/></Card>
      <Card icon={Wrench} title="Third-party services"><BodyList items={data.services}/></Card>
    </div>
  </>
}
