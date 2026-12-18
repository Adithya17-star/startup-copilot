import { useState } from 'react'
import { currency, forecast } from '../lib/finance'
import { scenario } from '../lib/work'
import type { Entry } from '../lib/work'

export function FinancialLab({entries,simulate=false}:{entries:Entry[],simulate?:boolean}) {
  const [selected,setSelected]=useState('')
  const [shift,setShift]=useState({demand:0,price:0,capacity:0,cost:0})
  const cases=entries.filter(e=>e.kind==='scenario')
  const active=cases.find(e=>e.id===selected) ?? cases[0]
  if(!active) return <p>Save a financial scenario to compare cash flow, contribution and capacity.</p>
  const s=scenario(active.data)
  const base=forecast(s)
  const adjust=(n:number,p:number)=>Math.round(n*(100+p))/100
  const changed={...s,units:Math.round(adjust(s.units,shift.demand)),price:adjust(s.price,shift.price),
    capacity:Math.max(1,Math.round(adjust(s.capacity,shift.capacity))),variable:adjust(s.variable,shift.cost)}
  let f=base
  try { if(simulate) f=forecast(changed) } catch { return <button className="minor" onClick={()=>setShift({demand:0,price:0,capacity:0,cost:0})}>Reset simulation · precision limit reached</button> }
  const runway=(x:typeof f)=>x.shortfall===null?'Through month '+x.rows.length:x.shortfall===0?'Setup gap':(x.shortfall-1)+' full months'
  return <section className="lab-panel glass">
    <h2>{simulate?'What-if simulator':'Scenario comparison'}</h2>
    {!simulate && <div className="table-scroll"><table><thead><tr>{['Scenario','Period','Revenue','Operating profit','Closing cash','Runway'].map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{cases.map(entry=>{const x=forecast(scenario(entry.data));return <tr key={entry.id}><th>{entry.data.name}</th><td>{entry.data.months} mo</td>
        <td>{currency(x.revenue)}</td><td>{currency(x.profit)}</td><td>{currency(x.closingCash)}</td><td>{runway(x)}</td></tr>})}</tbody></table></div>}
    <label>Scenario<select value={active.id} onChange={e=>setSelected(e.target.value)}>{cases.map(c=><option key={c.id} value={c.id}>{c.data.name}</option>)}</select></label>
    {simulate && <>
      <p>Move a slider to stress the selected plan. Adjustments are relative to its original values and do not change the saved scenario.</p>
      <div className="lab-fields">{(Object.keys(shift) as (keyof typeof shift)[]).map(k=><label key={k}>{k==='cost'?'Variable cost':k} · {shift[k]}%
        <input type="range" min={k==='capacity'?-90:-100} max={100} step={5} value={shift[k]} onChange={e=>setShift({...shift,[k]:+e.target.value})}/></label>)}</div>
      <button className="minor" onClick={()=>setShift({demand:0,price:0,capacity:0,cost:0})}>Reset simulation</button>
      <p>Profit change {currency(f.profit-base.profit)} · Unserved units {f.rows.reduce((n,r)=>n+r.lost,0)} · Funding gap {currency(f.fundingGap)}</p>
    </>}
    <div className="readings">{Object.entries({'Net unit revenue':currency(f.unitRevenue),Contribution:currency(f.contribution),
      'Margin':f.margin===null?'Undefined':f.margin.toFixed(1)+'%', 'Break-even units / mo':f.breakEven??'Unreachable',
      'Operating profit':currency(f.profit),'Cash runway':runway(f),'Cash gap':currency(f.fundingGap),'Closing cash':currency(f.closingCash)})
      .map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
    {f.breakEven===null || f.breakEven>(simulate?changed:s).capacity ? <p className="notice">Operating break-even is outside current capacity.</p> : null}
    <div className="table-scroll"><table><thead><tr>{['Month','Demand','Served','Sales','Expenses','Net flow','Cash'].map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{f.rows.map(r=><tr key={r.month}><th>{r.month}</th><td>{r.demand}</td><td>{r.units}</td>{[r.sales,r.expenses,r.profit,r.cash].map((n,i)=><td key={i}>{currency(n)}</td>)}</tr>)}</tbody></table></div>
    <p>Scenario estimates in INR. Setup reduces opening cash. Cash settles monthly. Profit excludes setup, financing, depreciation and taxes. Runway ends at the first negative closing balance. Capacity caps monthly units.</p>
  </section>
}
