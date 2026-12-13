import { Quote, Lightbulb, Diamond, AlertTriangle, ScanLine } from 'lucide-react'
import type { Pitch } from '../../types'
import { Card, ProgressRow, BodyList } from '../ui'

export default function PitchPanel({ data }: { data: Pitch }) {
  return <>
    <Card icon={Quote} title="One-line pitch"><p className="quote">{data.oneLiner}</p></Card>
    <div className="pair">
      <Card icon={Lightbulb} title="Problem & solution">
        <h3>The problem</h3><p>{data.problem}</p><h3>Our solution</h3><p>{data.solution}</p>
      </Card>
      <Card icon={Diamond} title="Value proposition">
        <p>{data.uvp}</p><h3>Differentiators</h3><BodyList items={data.differentiators}/>
      </Card>
    </div>
    <Card icon={AlertTriangle} title="Key risks"><BodyList items={data.risks}/></Card>
    <Card icon={ScanLine} title="Viability">
      {data.viabilityScore === null ? <p>Viability is unscored until demand, costs and a scoring method are validated.</p> :
        <p>Estimated score · {data.viabilityScore} / 100</p>}
      {data.scoreBreakdown.map(s => <ProgressRow key={s.label} label={s.label} value={s.value + '%'} pct={s.value}/>)}
    </Card>
  </>
}
