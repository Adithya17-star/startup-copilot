import {latestNotes} from '../src/lib/timeMachine.ts'
import {projectGraph} from '../src/lib/brain.ts'
import {relevant} from '../src/lib/knowledge.ts'
import {overdue} from '../src/lib/work.ts'
import type {Venture} from '../src/lib/ventures.ts'
import type {BrainNode} from '../src/lib/brain.ts'
import type {Entry} from '../src/lib/work.ts'

type Options={owner:string,question:string,workspace:'chat'|'research',window:number,budget:number,reserve:number,
  semantic?:(query:string,node:BrainNode)=>number}
const size=(data:unknown)=>Buffer.byteLength(JSON.stringify(data))
const words=(s:string)=>new Set(s.toLowerCase().match(/[\p{L}\d]{3,}/gu))
export function selectContext(v:Venture,o:Options){
  if(o.owner!==v.id)throw Error('Wrong venture')
  if(![o.window,o.budget,o.reserve].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid budget')
  const limit=Math.max(0,Math.min(o.budget,o.window-o.reserve))
  const g=projectGraph(v),terms=words(o.question)
  const byId=new Map(v.workspace.entries.map(e=>[g.id('work:'+e.id),e]))
  const area=o.workspace==='research'?'market':'product'
  const candidates=[]
  for(const node of g.nodes.values()){
    const e=byId.get(node.id)
    if(e&&(!['source','assumption','task','chat','actual','scenario','research'].includes(e.kind)||overdue(e)&&e.kind==='source'))continue
    if(!e&&!node.topic&&!['Calculation','Decision'].includes(node.kind)||node.kind==='Proposal')continue
    if(o.workspace==='research'&&e?.kind==='chat')continue
    const text=node.label+' '+node.value
    const overlap=[...words(text)].filter(term=>terms.has(term)).length
    const specific=node.topic&&relevant[area].includes(node.topic)
    const linked=g.related(node.id).some(edge=>g.other(node.id,edge).topic&&edge.type==='SUPPORTS')
    const quality=e?.kind==='source'&&['Direct observation','Replicated'].includes(e.data.quality)
    const weight=e?.kind==='source'?22+(v.memory?.verified[e.id+'@'+e.version]?8:0)+(quality?6:0)+(linked?4:0)+(e.data.topic===area?3:0):
      e?.kind==='chat'?15:node.kind==='Calculation'?13:node.kind==='Decision'?8:specific?7:2
    const score=weight+Math.min(30,overlap*9)+Math.max(0,4-(v.revision-node.revision))+
      Math.min(5,Math.max(0,o.semantic?.(o.question,node)??0))
    candidates.push({node,e,score})
  }
  candidates.sort((a,b)=>b.score-a.score||b.node.at.localeCompare(a.node.at)||a.node.id.localeCompare(b.node.id))
  const refs:Entry[]=[],rows:string[][]=[]
  if(o.workspace==='chat'){
    for(const memo of latestNotes(v).slice(0,3)){
      const row=['Founder memory',memo.category,memo.text.slice(0,130),'v'+memo.revision]
      if(size([...rows,row])<=Math.min(limit/3,450))rows.push(row)
    }
  }
  for(const {node,e} of candidates){
    const citation=e?.kind==='source'
    if(citation&&refs.length>=4)continue
    const value=e?.kind==='actual'?'Revenue '+e.data.sales+', expenses '+e.data.expenses:node.value
    const row=[citation?'S'+(refs.length+1):node.kind,node.label.slice(0,90),value.slice(0,190)||'Unknown',node.trust,...(node.kind==='Decision'?[node.origin.slice(0,120)]:[]),
      'v'+node.revision,node.at.slice(0,10)]
    if(size([...rows,row])>limit)continue
    if(citation)refs.push(e)
    rows.push(row)
  }
  return {refs,rows,bytes:rows.length?size(rows):0,limit}
}
