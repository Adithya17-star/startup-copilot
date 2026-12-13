import { TrendingUp, ListChecks, Wallet, Coins, Landmark } from 'lucide-react'
import type { Finance } from '../../types'
import { Card, MetricGrid, ProgressRow, BodyList } from '../ui'

export default function FinancePanel({ data }: { data: Finance }) {
  return <>
    <MetricGrid items={data.metrics}/>
    <Card icon={TrendingUp} title="Revenue and profitability">
      {!data.projections.length && <p>Revenue and profitability are unknown. Validate the inputs before projecting.</p>}
      {data.projections.map(p => <ProgressRow key={p.year} label={p.year} value={p.revenue} pct={p.pct}/>)}
    </Card>
    <div className="pair">
      {data.missing && <Card icon={ListChecks} title="Inputs to validate"><BodyList items={data.missing}/></Card>}
      {data.revenueOptions && <Card icon={Coins} title="Possible revenue sources"><BodyList items={data.revenueOptions}/></Card>}
      <Card icon={Wallet} title="Cost structure"><BodyList items={data.costs}/></Card>
      <Card icon={Landmark} title="Funding strategy"><p>{data.fundingStrategy}</p>
        <h3>Investor pitch points</h3><BodyList items={data.pitchPoints}/></Card>
    </div>
  </>
}
