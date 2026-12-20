import {allocation} from './memory.ts'
import { conflicts } from './consistency.ts'
import { relevant } from './knowledge.ts'
import { sections } from './local.ts'
import { forecast } from './finance.ts'
import { overdue, scenario } from './work.ts'
import type { Venture } from './ventures.ts'

export type Finding = {topic:string, level:'Conflict'|'Review'|'Risk', reason:string, action:string}
export function review(v:Venture) {
  const findings:Finding[] = []
  const add = (topic:string,level:Finding['level'],reason:string,action:string) =>
    findings.push({topic,level,reason,action})
  const k = v.knowledge
  const rows = v.workspace.entries
  const audience = k.customers.value.toLowerCase().split(/[,;]|\band\b/).map(s=>s.trim()).filter(Boolean)
  for (const issue of conflicts(v.results)) add('venture','Conflict',issue,'Choose one operating policy in Business Knowledge.')
  for (const key of sections) {
    const result = v.results[key], source = v.sources[key]
    if (!result || !source) continue
    const copy = (typeof result==='string' ? result.replace(/<style[\s\S]*?<\/style>|<[^>]+>/gi,' ') : JSON.stringify(result)).toLowerCase()
    const changed = relevant[key].filter(field=> k[field].revision>(source.knowledgeRevision ?? 0))
    if (changed.length) add(key,'Review','Changed inputs · '+changed.join(', '),'Review the draft against revision '+v.revision+'.')
    const updates = rows.filter(e=>e.kind==='source' && e.version>(source.workVersion ?? 0) &&
      ['venture',key].includes(e.data.topic))
    if (updates.length) add(key,'Review','New observations since generation · '+updates.length,'Check the source notes and regenerate if material.')
    if (['pitch','market','website'].includes(key) && audience.length && !audience.some(a=>copy.includes(a)))
      add(key,'Conflict','Draft does not name the chosen customers.','Check audience and positioning.')
    if (['pitch','website','product'].includes(key) && /no (prior )?(business )?experience/.test(copy))
      add(key,'Conflict','Founder limitation appears in buyer-facing content.','Replace it with a buyer benefit.')
    if (/\b(download|install|open)\b.{0,25}\bapp\b/.test(copy) && !/^(?!.*\b(no|without|planned)\b).*\bapp\b/i.test(k.existing.value))
      add(key,'Conflict','App call to action without an established app.','Use an interest or pilot action instead.')
    if (/\b(certified|verified|guaranteed|endorsed|licensed)\b/.test(copy))
      add(key,'Risk','Public assurance requires review.','Check scope and supporting evidence before sharing.')
    if (/\b(no fees|free forever|free only)\b/.test(copy) && /fee|commission|paid|subscription/i.test(k.revenue.value))
      add(key,'Conflict','Free offer differs from selected revenue stream.','Clarify who pays and when.')
    if (/\b(hire|recruit)\b/.test(copy) && /no hiring|solo only/i.test(k.constraints.value))
      add(key,'Conflict','Hiring conflicts with founder constraints.','Rescope work to available capacity.')
  }
  for (const entry of rows) {
    const d = entry.data
    if (entry.kind==='assumption' && (d.against || d.state!=='Supported' && d.risk==='High'))
      add(d.topic,d.against?'Conflict':'Risk',d.name,'Reconcile evidence and run the validation test.')
    if (entry.kind==='source' && overdue(entry)) add(d.topic,'Review',d.name+' is due for review.','Refresh the source before relying on it.')
    if (entry.kind==='scenario') {
      const f = forecast(scenario(d))
      if (v.context.capital && +d.cash>(allocation(v.knowledge)?.free??v.context.capital.amount)) add('finance','Risk',d.name+' assumes extra capital.','Document the funding gap.')
      if (f.breakEven===null || f.breakEven>+d.capacity) add('finance','Conflict',d.name+' cannot reach operating break-even at capacity.','Change price, costs or capacity.')
      if (f.shortfall!==null) add('finance','Risk',d.name+' runs short of cash in month '+f.shortfall+'.','Review startup cost and working capital.')
    }
    if (entry.kind==='task' && (overdue(entry) || d.state==='Blocked')) add(d.topic,'Risk',d.name+' is blocked or overdue.','Resolve dependencies or reschedule.')
  }
  for (const [field,fact] of Object.entries(k)) {
    if (fact.sourceId && !rows.some(r=>r.id===fact.sourceId && r.version===fact.sourceVersion && !overdue(r)))
      add('venture','Review',field+' references changed or expired evidence.','Recheck the decision against current evidence.')
  }
  return findings
}
