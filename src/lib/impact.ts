import type {Graph,BrainNode} from './brain.ts'
import type {Venture} from './ventures.ts'
import type {Topic} from './knowledge.ts'
import {keys,topics} from './knowledge.ts'

export function impact(g:Graph,key:Topic){
  return g.walk(g.id(key),'dependents').filter(x=>!['Proposal','Historical revision'].includes(x.node.kind))
}
export function reviewQueue(v:Venture,g:Graph){
  const changed=new Map<string,{node:BrainNode,reasons:string[],revision:number}>()
  for(const key of keys){
    const fact=v.knowledge[key]
    if(fact.revision===1)continue
    for(const {node,why} of impact(g,key)){
      if(!node.version||node.revision>=fact.revision||node.kind==='Proposal')continue
      const row=changed.get(node.id)??{node,reasons:[] as string[],revision:0}
      row.reasons.push(topics[key]+' · '+why)
      row.revision=Math.max(row.revision,fact.revision)
      changed.set(node.id,row)
    }
  }
  return [...changed.values()].map(row=>({...row,stamp:row.node.id+'@'+row.node.version+'/'+row.revision}))
    .filter(row=>!v.memory?.reviews.includes(row.stamp))
}
