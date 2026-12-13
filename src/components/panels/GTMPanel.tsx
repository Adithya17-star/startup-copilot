import { Rocket, Megaphone, Handshake, ListChecks } from 'lucide-react'
import type { GTM } from '../../types'
import { Card, Tag, BodyList } from '../ui'

export default function GTMPanel({ data }: { data: GTM }) {
  return <>
    <Card icon={Rocket} title="Launch strategy"><p>{data.launchStrategy}</p></Card>
    <Card icon={Megaphone} title="Acquisition channels">{data.channels.map((c,i) =>
      <div className="item" key={i}><h3>{c.name} <Tag>{c.priority}</Tag></h3><p>{c.description}</p></div>)}</Card>
    <div className="pair">
      <Card icon={Handshake} title="Partnerships and growth"><BodyList items={data.partnerships}/></Card>
      <Card icon={ListChecks} title="Validation action plan"><BodyList items={data.actionPlan}/></Card>
    </div>
  </>
}
