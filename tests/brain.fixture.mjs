import {businessContext,extract} from '../src/lib/context.ts'
import {starter} from '../src/lib/industries.ts'

export function command(v,op,fields={}){
  return {action:'brain',op,version:v.memory.version,work:v.workspace.version,...fields}
}
export function approve(v,edits,fields={}){
  return command(v,'confirm',{edits,statement:'',reason:'',alternatives:'',assumption:'',source:'',...fields})
}
export function fixture(store){
  const idea='Food delivery in Vijayawada'
  let v=store.create(businessContext(idea,{...extract(idea),identity:'Vijayawada food delivery',experience:'None',
    capital:'₹2 lakh',deadline:'Six months',partners:'Local restaurants',customers:'Office workers and students'}))
  const save=(kind,data)=>{
    v=store.save(v,v.workspace.version,kind,data)
    return v.workspace.entries[0].id
  }
  const source={method:'Interview',date:'2026-01-10',topic:'market',quality:'Anecdotal',limits:'Fictional sample of six. No paid orders.'}
  const support=save('source',{...source,name:'Office lunch interviews',finding:'Four participants asked about a scheduled lunch drop.'})
  const against=save('source',{...source,name:'Student pickup interviews',finding:'Two preferred collecting meals to paying delivery fees.'})
  const assumption=save('assumption',{name:'Both segments will pay for lunch delivery',risk:'High',state:'Disputed',topic:'market',review:'2099-12-01',test:'Observe ten voluntary paid orders',support,against})
  save('scenario',{name:'Commission pilot',model:'Commission',cash:'200000',setup:'25000',units:'200',capacity:'600',rate:'12',churn:'0',growth:'5',price:'200',variable:'12',fee:'1',fixed:'3000',months:'6'})
  save('task',{name:'Test commission terms with two restaurants',milestone:'Partner pilot',assumption,owner:'Founder',due:'2099-12-01',topic:'finance',priority:'High',state:'Blocked',outcome:'Pricing terms are unknown'})
  save('creation',starter(0))
  v=store.decide(v,approve(v,[{key:'operations',value:'WhatsApp ordering and manual delivery coordination'},{key:'questions',value:'Will students cover delivery costs?'}],
    {reason:'Test the workflow before building a fleet.',alternatives:'Native ordering app',statement:'Start with manual coordination.',assumption}))
  v=store.decide(v,approve(v,[{key:'revenue',value:'Restaurant commission'}],{reason:'Test partner funding while demand remains uncertain.',alternatives:'Monthly subscriptions',source:support,assumption}))
  return v
}
