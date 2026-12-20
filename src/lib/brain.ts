import {keys,relevant,topics,proposalReview} from './knowledge.ts'
import type {Topic} from './knowledge.ts'
import type {Venture} from './ventures.ts'
import type {Kind} from './work.ts'
import {composition} from './composition.ts'
import {allocation,rupees} from './memory.ts'
import {sections} from './local.ts'

export const relations=['DEPENDS_ON','SUPPORTS','CONTRADICTS','VALIDATES','INVALIDATES','INFLUENCES','REQUIRES','BLOCKS','REPLACES','GENERATES','DERIVED_FROM','AFFECTS','BELONGS_TO'] as const
type Relation=typeof relations[number]
const kinds=['Venture','Founder','Business idea','Founder fact','Objective','Constraint','Existing capability','Proposed capability','Customer segment','Customer problem','Product','Service','Revenue stream','Expense','Partner','Supplier','Competitor','Assumption','Hypothesis','Decision','Evidence','Research question','Experiment','Financial scenario','Risk','Task','Milestone','Generated section','Website project','Website component','Historical revision','Proposal','Workspace','Calculation','Simulation','Conversation','Observation'] as const
type Entity=typeof kinds[number]
const topicTypes:Partial<Record<Topic,Entity>>={founder:'Founder',objective:'Objective',constraints:'Constraint',financialLimits:'Constraint',existing:'Existing capability',planned:'Proposed capability',customers:'Customer segment',needs:'Customer problem',offering:'Product',revenue:'Revenue stream',partners:'Partner',suppliers:'Supplier',assumptions:'Assumption',questions:'Research question',validation:'Research question',operations:'Service'}
const workTypes:Record<Kind,Entity>={scenario:'Financial scenario',assumption:'Assumption',task:'Task',source:'Evidence',actual:'Observation',chat:'Conversation',competitor:'Competitor',segment:'Customer segment',creation:'Website project',snapshot:'Simulation',research:'Research question',price:'Observation',swot:'Risk',resolution:'Decision',size:'Calculation'}
export const sectionNames={pitch:'Pitch',market:'Market Research',product:'Product',roadmap:'Roadmap',tech:'Technology',finance:'Financials',gtm:'Go-to-market',website:'Landing page'}
const rules:Partial<Record<Kind,Topic[]>>={scenario:['capital','financialLimits','pricing','revenue','operations'],creation:['offering','customers','planned','pricing','operations'],research:['customers','revenue','pricing','needs'],segment:['customers','needs'],size:['customers','pricing'],snapshot:['capital','revenue','customers','operations'],price:['pricing'],competitor:['customers','offering']}
const spaces:Record<string,Topic[]>={'Business brief':['capital','offering','customers','objective','operations','revenue','partners','financialLimits'],'Financial Engine':rules.scenario!,'Digital Twin':rules.snapshot!,'Creation Studio':[...rules.creation!,'revenue'],'Execution Center':['operations','deadline','resources','capital','revenue','planned']}
export type BrainNode={id:string,owner:string,kind:Entity,label:string,value:string,trust:string,origin:string,revision:number,at:string,topic?:Topic,version?:number}
export type Edge={from:string,to:string,type:Relation,why:string}
const dependency=new Set<Relation>(['DEPENDS_ON','DERIVED_FROM','REQUIRES'])
export class Graph{
  nodes=new Map<string,BrainNode>()
  edges=new Map<string,Edge>()
  index=new Map<string,Edge[]>()
  readonly owner:string
  private reused?:Graph
  constructor(owner:string,previous?:Graph){
    this.owner=owner
    if(previous?.owner===owner)this.reused=previous
  }
  finish(){
    // Unchanged adjacency lists keep their identities across venture revisions.
    for(const [id,edges] of this.index){
      const prior=this.reused?.index.get(id)
      if(prior?.length===edges.length&&edges.every((e,n)=>prior[n]===e))this.index.set(id,prior)
    }
    this.reused=undefined
    return this
  }
  id(key:string){return this.owner+':'+key}
  node(n:BrainNode){
    if(!kinds.includes(n.kind)||n.owner!==this.owner||!n.id.startsWith(this.owner+':')||this.nodes.has(n.id))throw Error('Invalid or duplicate entity')
    this.nodes.set(n.id,n)
  }
  link(from:string,type:Relation,to:string,why:string){
    const a=this.nodes.get(from),b=this.nodes.get(to)
    if(!a||!b||from===to||!why.trim()||!relations.includes(type)||a.owner!==this.owner||b.owner!==this.owner)throw Error('Invalid relationship')
    if(['SUPPORTS','VALIDATES','INVALIDATES'].includes(type)&&!['Evidence','Experiment'].includes(a.kind))throw Error('Expected evidence')
    if(['VALIDATES','INVALIDATES'].includes(type)&&b.kind!=='Assumption')throw Error('Expected a tested claim')
    if(type==='REPLACES'&&a.kind!==b.kind)throw Error('Incompatible replacement')
    const key=from+'|'+type+'|'+to
    if(this.edges.has(key))return
    const prior=this.reused?.edges.get(key)
    const edge=prior?.why===why?prior:{from,to,type,why}
    this.edges.set(key,edge)
    for(const id of [from,to]){
      if(!this.index.has(id))this.index.set(id,[])
      this.index.get(id)!.push(edge)
    }
  }
  related(id:string){return this.index.get(id)??[]}
  other(id:string,e:Edge){return this.nodes.get(e.from===id?e.to:e.from)!}
  walk(id:string,direction:'dependencies'|'dependents'|'connected'='connected',limit=Infinity){
    if(!this.nodes.has(id))return []
    const seen=new Set([id]),queue=[id],result:{node:BrainNode,depth:number,why:string}[]=[]
    for(let i=0;i<queue.length&&result.length<limit;i++){
      const current=queue[i]
      for(const e of this.related(current)){
        if(direction!=='connected'){
          const forward=dependency.has(e.type)
          if(!forward&&!['AFFECTS','INFLUENCES','BLOCKS','GENERATES'].includes(e.type))continue
          if((forward===(direction==='dependencies')?e.from:e.to)!==current)continue
        }
        const node=this.other(current,e)
        if(seen.has(node.id))continue
        seen.add(node.id);queue.push(node.id)
        result.push({node,depth:i?result[i-1].depth+1:1,why:e.why})
        if(result.length>=limit)break
      }
    }
    return result
  }
  verify(){
    return [...this.nodes.values()].every(n=>n.owner===this.owner&&n.id.startsWith(this.owner+':'))&&
      [...this.edges.values()].every(e=>[e.from,e.to].every(id=>this.nodes.has(id)&&this.related(id).includes(e)))
  }
}
export function trust(v:Venture,k:Topic){
  const f=v.knowledge[k]
  if(!f.value)return 'Unknown · no answer recorded'
  if(['customers','needs','assumptions'].includes(k))return 'Hypothesis · founder intent cannot establish demand'
  if(k==='existing')return 'Existing capability · founder reported'
  if(k==='planned')return 'Proposed capability · delivery unverified'
  if(k==='questions'||k==='validation')return 'Research question · unresolved'
  return f.state==='confirmed'?'Founder-confirmed plan · intent only':'Founder-provided fact · self reported'
}
export function projectGraph(v:Venture,previous?:Graph){
  const g=new Graph(v.id,previous)
  const id=(s:string)=>g.id(s)
  function add(key:string,kind:Entity,label:string,value:string,trust:string,origin:string,revision=v.revision,at=v.updatedAt,topic?:Topic,version?:number){
    const n={id:id(key),owner:v.id,kind,label,value,trust,origin,revision,at,topic,version}
    const old=previous?.nodes.get(n.id)
    g.node(old&&JSON.stringify(old)===JSON.stringify(n)?old:n)
    if(key!=='root')g.link(n.id,'BELONGS_TO',id('root'),'Owned by this venture')
  }
  function link(a:string,t:Relation,b:string,why:string){g.link(id(a),t,id(b),why)}
  add('root','Venture',v.name,v.name,'Founder workspace','Venture')
  add('idea','Business idea','Original idea',v.context.original,'Founder statement','Idea',1,v.createdAt)
  for(const k of keys){
    const f=v.knowledge[k]
    add(k,topicTypes[k]??'Founder fact',topics[k],f.value,trust(v,k),f.origin,f.revision,f.updatedAt,k)
    if(f.origin==='idea'&&f.value)link(k,'DERIVED_FROM','idea','Extracted from the original idea')
  }
  const amounts=allocation(v.knowledge)
  if(amounts){
    add('free','Calculation','Potentially allocatable',rupees(amounts.free),'Deterministic calculation','Total less reserved funds')
    for(const k of ['capital','financialLimits'])link('free','DEPENDS_ON',k,'Subtract reserve from available capital')
  }
  for(const [name,fields] of Object.entries(spaces)){
    add(name,'Workspace',name,'Review inputs','Domain dependency','Workspace rules')
    for(const k of fields)link(name,'DEPENDS_ON',k,topics[k]+' informs '+name)
  }
  for(const s of sections){
    const source=v.sources[s]
    add('section:'+s,source?'Generated section':'Workspace',sectionNames[s],source?'Saved result '+source.resultRevision:'No generated result',source?'AI draft · verify before use':'Domain dependency',source?.model??'Module rules',source?.knowledgeRevision??source?.contextRevision??v.revision,v.activity[s]?.finishedAt??v.updatedAt,undefined,source?.resultRevision)
    for(const k of relevant[s])link('section:'+s,'DEPENDS_ON',k,topics[k]+' is an input to '+sectionNames[s])
  }
  if(v.results.website&&/commission|pricing|subscription|fee|billing/i.test(v.results.website))link('section:website','DEPENDS_ON','revenue','Commercial terms in saved landing page')
  for(const p of v.proposals){
    const a='proposal:'+p.id
    const classification=v.memory?.classification[p.id]??proposalReview(p.key,p.value,v.knowledge).kind
    add(a,'Proposal',topics[p.key],p.value,'AI suggestion · '+classification+' · '+(v.memory?.superseded[p.id]?'superseded':p.status),p.model+' / '+p.section,p.revision,p.reviewedAt??p.createdAt,p.key)
    link('section:'+p.section,'GENERATES',a,'Proposed by a '+p.section+' run')
    if(v.knowledge[p.key].proposalId===p.id)link(p.key,'DERIVED_FROM',a,'Founder accepted this proposal')
    else if(p.status==='pending'&&v.knowledge[p.key].value&&classification==='decision'&&p.value!==v.knowledge[p.key].value)
      link(a,'CONTRADICTS',p.key,'Alternative to a recorded plan · compare manually')
  }
  for(const [a,b] of Object.entries(v.memory?.superseded??{}))link('proposal:'+b,'REPLACES','proposal:'+a,'Founder chose this alternative')
  for(const e of v.workspace.entries){
    const d=e.data,key='work:'+e.id
    const type=e.kind==='source'&&d.method==='Experiment'?'Experiment':workTypes[e.kind]
    const verified=v.memory?.verified[e.id+'@'+e.version]
    const state=e.kind==='source'&&verified?'Verified observation · founder checked this sample only':e.kind==='source'?d.quality+' · founder-rated observation, not proof':e.kind==='assumption'?d.state+' · founder assessment':e.kind==='scenario'?'Financial estimate · scenario assumptions':e.kind==='snapshot'?'Simulated outcome · snapshot':e.kind==='size'?'Deterministic calculation on estimates':e.model?'AI-generated · untrusted':'Founder record'
    add(key,type,d.name,d.finding||d.answer||d.test||d.summary||d.reason||d.headline||d.model||d.state||d.name,state,e.kind+(e.model?' / '+e.model:''),e.revision,e.at,undefined,e.version)
    if(e.kind==='creation')for(const b of composition(d.components).blocks){
      add(key+':'+b.id,'Website component',b.title||b.kind,b.kind,'Editable content',d.name,e.revision,e.at)
    }
    if(e.kind==='scenario')add(key+':cost','Expense','Monthly fixed costs',rupees(+d.fixed),'Financial estimate',d.name,e.revision,e.at)
    if(e.kind==='task'&&d.milestone)add(key+':goal','Milestone',d.milestone,d.state,'Planned milestone',d.name,e.revision,e.at)
    if(e.kind==='assumption'&&d.risk==='High')add(key+':risk','Risk',d.name,d.state,'High impact · founder rated',d.name,e.revision,e.at)
  }
  for(const e of v.workspace.entries){
    const d=e.data,key='work:'+e.id
    for(const k of rules[e.kind]??[])link(key,'DEPENDS_ON',k,topics[k]+' may affect '+e.kind+' inputs')
    if(e.kind==='creation'&&/price|subscription|commission|fee|billing|revenue/i.test([d.description,d.items,d.cta,d.headline].join(' ')))link(key,'DEPENDS_ON','revenue','Commercial wording in this project')
    if(e.kind==='scenario')link(key,'REQUIRES',key+':cost','Includes these expenses')
    if(e.kind==='creation')for(const b of composition(d.components).blocks)link(key+':'+b.id,'BELONGS_TO',b.parent?key+':'+b.parent:key,'Website composition')
    if(e.kind==='assumption'&&d.risk==='High')link(key+':risk','DEPENDS_ON',key,'Critical assumption')
    if(e.kind==='task'){
      if(d.milestone)link(key+':goal','REQUIRES',key,'Task milestone')
      if(d.proposal)link(key,'DERIVED_FROM','proposal:'+d.proposal,'Approved research')
      if(d.assumption)link(key,'DEPENDS_ON','work:'+d.assumption,'Tests this assumption')
      if(d.dependency){
        link(key,'REQUIRES','work:'+d.dependency,'Task prerequisite')
        if(d.state==='Blocked')link('work:'+d.dependency,'BLOCKS',key,'Recorded as blocked')
      }
    }
    if(d.source||d.support)link('work:'+(d.source||d.support),'SUPPORTS',key,'Attached observation')
    if(d.against)link('work:'+d.against,'CONTRADICTS',key,'Contrary evidence')
    if(e.kind==='assumption'&&d.support&&d.state==='Supported')link('work:'+d.support,'VALIDATES',key,'Founder assessed support within the sample')
    if(e.kind==='assumption'&&d.against&&d.state==='Refuted')link('work:'+d.against,'INVALIDATES',key,'Founder assessed refutation within the sample')
    if(sections.some(s=>s===d.topic)){
      if(e.kind==='task')link(key,'DEPENDS_ON','section:'+d.topic,'Assigned business area')
      if(e.kind==='assumption')link(key,'INFLUENCES','section:'+d.topic,'Claim under investigation')
      if(e.kind==='source')link(key,'INFLUENCES','section:'+d.topic,'Observation tagged for this area')
    }
  }
  for(const k of keys){
    const fact=v.knowledge[k]
    if(fact.sourceId){
      const source='work:'+fact.sourceId
      if(g.nodes.get(id(source))?.version===fact.sourceVersion)link(source,'SUPPORTS',k,'Attached source version '+fact.sourceVersion)
      else link(k,'REQUIRES',source,'Source revised · check original v'+fact.sourceVersion)
    }
  }
  for(const ev of v.memory?.events??[]){
    const rev='rev:'+ev.revision
    add(rev,'Historical revision','Revision '+ev.revision,ev.note?.statement||ev.note?.reason||ev.changes.map(c=>topics[c.key]).join(', '),'Read only','Knowledge history',ev.revision,ev.at)
    if(ev.revision>1)link(rev,'REPLACES','rev:'+(ev.revision-1),'Sequential revision')
    for(const c of ev.changes)if(c.to.state==='confirmed'&&!['questions','validation','assumptions','needs'].includes(c.key)){
      const decision=rev+':'+c.key
      add(decision,'Decision',topics[c.key],c.to.value,'Approved intent',ev.note?.reason||'No reason recorded',ev.revision,ev.at,c.key)
      link(decision,'BELONGS_TO',rev,'Recorded in revision')
      if(v.knowledge[c.key].revision===ev.revision)link(decision,'AFFECTS',c.key,'Current approved value')
      if(ev.note?.assumption)link(decision,'BELONGS_TO','work:'+ev.note.assumption,'Linked assumption at v'+ev.note.assumptionVersion)
    }
  }
  return g.finish()
}
