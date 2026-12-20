import {access,type Store} from './storage'
import {businessContext,extract,headline,type Details} from '../lib/context'
import {validateIdea,worksheet,landingPage} from '../lib/api'
import {starter,industries} from '../lib/industries'
import {overdue,type Values,type Kind} from '../lib/work'
import {type Section,type Generation} from '../lib/local'
import type {Decision} from '../lib/knowledge'
import type {Management,Venture} from '../lib/ventures'
import {historicalIntent,recall} from '../../server/recall'
import {recommendations} from '../lib/timeMachine'

import {sampleModel as model} from '../lib/runtime'

function samples(repo:Store){
  const studio='A fictional linen clothing store in Jaipur'
  const shop=repo.create(businessContext(studio,{...extract(studio),identity:'Forma · sample',customers:'Shoppers looking for linen essentials'}))
  repo.save(shop,0,'creation',starter(2))
  const idea='A food delivery pilot in Vijayawada'
  let v=repo.create(businessContext(idea,{...extract(idea),identity:'BiteRoute · sample',capital:'₹2 lakh',deadline:'Six months',
    objective:'Test weekday lunch delivery',partners:'Local restaurants',customers:'Office workers and students'}))
  function save(kind:Kind,data:Values){
    v=repo.save(v,v.workspace.version,kind,data)
    return v.workspace.entries[0].id
  }
  save('creation',starter(0))
  const source={date:'2026-01-10',method:'Interview',topic:'market',quality:'Anecdotal',limits:'Fictional interview sample. No actual orders.'}
  const support=save('source',{...source,name:'Lunch interviews',finding:'Four office workers asked for scheduled delivery.'})
  const against=save('source',{...source,name:'Campus pickup',finding:'Two students preferred collecting meals to paying a delivery fee.'})
  const assumption=save('assumption',{name:'Both groups will pay for delivery',topic:'market',state:'Disputed',risk:'High',
    test:'Observe ten paid orders',support,against,review:'2099-01-10'})
  save('task',{name:'Check restaurant terms',topic:'finance',priority:'High',state:'Blocked',outcome:'Waiting for commission quotes',
    milestone:'Pilot',owner:'Founder',due:'2099-01-10',assumption})
  save('scenario',{name:'Commission pilot',model:'Commission',cash:'200000',setup:'25000',units:'200',capacity:'600',
    rate:'12',churn:'0',growth:'5',price:'200',variable:'12',fee:'1',fixed:'3000',months:'6'})
  const stamp=()=>({action:'brain' as const,version:v.memory!.version,work:v.workspace.version})
  v=repo.decide(v,{...stamp(),op:'confirm',edits:[{key:'operations',value:'Manual order coordination'}],
    reason:'Test fulfilment before adding a fleet.',alternatives:'Dedicated fleet',statement:'',source:'',assumption})
  v=repo.decide(v,{...stamp(),op:'confirm',edits:[{key:'revenue',value:'Restaurant commission'}],
    reason:'Test partner funding while demand is uncertain.',alternatives:'Monthly subscription',statement:'',source:support,assumption})
  repo.decide(v,{...stamp(),op:'alternate',title:'Lean subscription pilot',edits:[
    {key:'capital',value:'₹1 lakh'},{key:'deadline',value:'Three months'},{key:'revenue',value:'Monthly subscription'}]})
}

function generate(repo:Store,v:Venture,key:Section){
  const plan={...worksheet(v.context,v.knowledge),website:landingPage(headline(v.context),'Sample concept · feedback welcome')}
  const seq=repo.start(v,key,model)
  const data:Generation={results:{[key]:plan[key]},cancelled:false,errors:{},diagnostics:{[key]:{
    section:key,model,durationMs:0,tokenBudget:0,attempts:[],reason:'completed',truncated:false,failures:[],warnings:['Deterministic sample. No model was called.'],repairs:0,timedOut:false,cancelled:false,
  }}}
  repo.finish(seq,data)
  return {...data,venture:repo.get(v.id)}
}

type Draft={token:string,id:string,record:string,revision:number,version:number,data:Values}
let draft:Draft|undefined
type Payload={idea:string,ventureId:string,revision:number,version:number,fields:Details,updatedAt:string,
  record:string,kind:Kind,data:Values,question:string,tool:'chat'|'research'|'creation',layout:string,preserve:Values,approval:string}

function assist(repo:Store,v:Venture,b:Payload){
  const question=b.question.trim()
  if(b.tool==='creation'){
    // Use public sample copy only. Never place financial data or private notes in a site.
    const index=industries.findIndex(([industry,name])=>[industry,name].some(term=>question.toLowerCase().includes(term.toLowerCase())))
    const template=starter(index<0?14:index)
    const data={...template,headline:question.split(/[\n.!?]/)[0].trim().slice(0,150)||template.headline,...b.preserve,layout:b.layout}
    if(b.record){
      draft={token:crypto.randomUUID(),id:v.id,revision:v.revision,version:b.version,record:b.record,data}
      return {token:draft.token,data}
    }
    return repo.save(v,b.version,'creation',data,undefined,model)
  }
  const notes=v.workspace.entries.filter(e=>e.kind==='source'&&!overdue(e)).slice(0,4)
  const records=historicalIntent(question)&&b.tool==='chat'?recall(v,question).slice(0,5):[]
  const suggestion=recommendations(v)[0]
  const response=records.length?records.map(r=>r.type+' · '+r.text.slice(0,350)).join('\n'):
    b.tool==='research'?notes.map(e=>e.data.name+' · '+e.data.finding.slice(0,350)).join('\n'):
    suggestion?.why||'Identify a specific assumption to test in Venture Brain.'
  const references=records.length?records.map(r=>r.reference):b.tool==='research'?notes.map(e=>e.data.name+' v'+e.version):suggestion?.refs
  return repo.save(v,b.version,b.tool,{name:question,answer:('Sample response · '+response).slice(0,2450),
    next:b.tool==='research'?'Compare these observations with a new independent sample.':suggestion?.next.slice(0,500)||'Review the current knowledge revision.',
    references:(references?.join('\n')||'Knowledge v'+v.revision).slice(0,2450)},undefined,model)
}

// Internal adapter for the same typed commands sent to Fastify in Full Local Mode.
export function browserRequest(path:string,signal?:AbortSignal,body?:object){
  const [group,id,op,record]=path.split('/')
  const b=body as Payload
  return access<unknown>(!!body&&op!=='recall',samples,repo=>{
    if(group==='generate'){
      const v=repo.get(b.ventureId)
      if(v.revision!==b.revision)throw Error('stale_context')
      return generate(repo,v,id as Section)
    }
    if(group!=='ventures')throw Error('unknown_request')
    if(!id)return body?repo.create(businessContext(validateIdea(b.idea))):repo.list()
    if(!op)return repo.get(id)
    if(op==='moment')return repo.moment(id,Number(record))
    if(op==='manage')return {venture:repo.manage(id,b.updatedAt,body as Management)}
    if(op==='work'&&record)return repo.history(id,record)
    const v=repo.get(id)
    if(v.archivedAt||v.revision!==b.revision)throw Error('stale_context')
    if(op==='brief')return repo.update(v,businessContext(v.context.original,b.fields))
    if(op==='knowledge')return repo.decide(v,body as Decision)
    if(op==='recall')return {records:recall(v,b.question)}
    if(v.workspace.version!==b.version)throw Error('stale_workspace')
    if(op==='work')return repo.save(v,b.version,b.kind,b.data,b.record)
    if(op==='assist')return assist(repo,v,b)
    if(op==='approve-design'){
      if(!draft||draft.token!==b.approval||draft.id!==id||draft.version!==b.version||draft.revision!==v.revision)throw Error('missing_draft')
      return repo.save(v,b.version,'creation',draft.data,draft.record,model)
    }
    throw Error('unknown_request')
  },signal)
}
