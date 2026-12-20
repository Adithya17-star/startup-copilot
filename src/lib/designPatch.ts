import {composition,type Composition} from './composition.ts'
import {directions,chooseDirection} from './directions.ts'
import {industries} from './industries.ts'
import {pilotMenu} from './foodPilot.ts'

export const choices={
  industry:industries.map(row=>row[0]), direction:directions, font:['Editorial','Modern','Technical'], spacing:['Compact','Relaxed'],
  mobile:['Early','Standard'], basket:['Drawer','Inline'], insert:['Restaurant discovery','FAQ','Story','Grid']
} as const
export type Change={key:keyof typeof choices,value:string}
export const designSchema={
  type:'object',additionalProperties:false,required:Object.keys(choices),
  properties:Object.fromEntries(Object.entries(choices).map(([key,values])=>[key,{type:'string',enum:['Keep',...values]}]))
}
export function parsePlan(raw:unknown):Change[] {
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==Object.keys(choices).length) throw Error('Invalid plan')
  const result:Change[]=[]
  for(const key of Object.keys(choices) as Change['key'][]){
    const value=(raw as Record<string,string>)[key]
    if(value==='Keep')continue
    if(!(choices[key] as readonly string[]).includes(value))throw Error('Unknown design option')
    result.push({key,value})
  }
  return result
}

// The brief is used in memory for local ranking only. Never include it in the exported document.
export function journeyPlan(p:Composition,brief:string,request:string):Change[]{
  const signals=[/food delivery|meal delivery|takeaway/,/restaurant|café|cafe|kitchen/,/fashion|clothing|apparel/,
    /e-?commerce|online store|footwear/,/healthcare|clinic|physio|hospital/,/education|tutor|courses?|school/,
    /saas|software|subscription app/,/real estate|housing|property/,/travel|tourism|trip|vacation/,
    /logistics|courier|shipment/,/agriculture|farm|harvest/,/manufactur|factory|industrial/,
    /fitness|gym|yoga/,/salon|personal services|spa\b/,/consult|advisory/]
  const match=(s:string)=>signals.findIndex(re=>re.test(s.toLowerCase()))
  const explicit=match(request)
  const index=p.industry??(explicit<0?match(brief):explicit)
  const changes:Change[]=[]
  if(index>=0 && p.industry===undefined)changes.push({key:'industry',value:industries[index][0]})
  const direction=chooseDirection(index,request||brief)
  changes.push({key:'direction',value:direction})
  if(index===0&&!p.blocks.some(b=>b.kind==='Food pilot'))changes.push({key:'insert',value:'Restaurant discovery'})
  return changes
}

export function localPlan(request:string,p:Composition):Change[]{
  const steps:Change[]=[]
  if(/luxur|premium|elegant/i.test(request))steps.push({key:'font',value:'Editorial'},{key:'spacing',value:'Relaxed'})
  if(/layout|editorial|composition|redesign|marketplace|storefront|dashboard|portfolio/i.test(request)){
    const value=chooseDirection(p.industry??-1,request)
    steps.push({key:'direction',value:value===p.direction && /redesign/i.test(request)?'Showcase':value})
  }
  if(/restaurant discovery/i.test(request)) steps.push({key:'insert',value:'Restaurant discovery'})
  else if(/faq/i.test(request))steps.push({key:'insert',value:'FAQ'})
  if(/drawer/i.test(request))steps.push({key:'basket',value:'Drawer'})
  if(/mobile/i.test(request))steps.push({key:'mobile',value:'Early'})
  return steps
}

export function applyPlan(p:Composition,changes:Change[],id:string):Composition {
  const next={...p}
  for(const {key,value} of changes){
    if(!Object.prototype.hasOwnProperty.call(choices,key)||!(choices[key] as readonly string[]).includes(value))throw Error('Unsupported change')
    if(key==='industry'){
      if(p.industry!==undefined && p.industry!==choices.industry.indexOf(value))throw Error('Choose a new industry demo to switch industries.')
      next.industry=choices.industry.indexOf(value)
    }
    if(key==='direction'||key==='font'||key==='spacing')Object.assign(next,{[key]:value})
    if(key==='mobile') next.mobile=value==='Early'
    if(key==='basket') next.drawer=value==='Drawer'
    if(key==='insert'){
      const food=value==='Restaurant discovery'
      if(food&&p.blocks.some(b=>b.kind==='Food pilot'))continue
      next.blocks=[...next.blocks,{kind:food?'Food pilot':value as 'FAQ'|'Story'|'Grid',id,page:'home',title:food?'Demo kitchens':value,
        body:food?pilotMenu:'',surface:'Plain',align:'Left',position:'After',locked:false}]
    }
  }
  if(next.drawer&&!next.blocks.some(b=>b.kind==='Food pilot')) throw Error('Add restaurant discovery before choosing its basket drawer.')
  if(!next.direction&&(next.industry!==p.industry||next.drawer||next.mobile||changes.some(c=>c.value==='Restaurant discovery'))) next.direction=chooseDirection(next.industry??-1,'')
  return composition(JSON.stringify(next))
}
