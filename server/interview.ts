import {keys,proposalReview} from '../src/lib/knowledge.ts'
import type {Topic,Knowledge} from '../src/lib/knowledge.ts'
import {ProviderError} from './provider.ts'

const types=['statement','conditional','uncertain','contradiction','assumption'] as const
export const extractionSchema={type:'object',additionalProperties:false,required:['items'],properties:{
  items:{type:'array',minItems:1,maxItems:8,items:{type:'object',additionalProperties:false,required:['topic','quote','kind'],properties:{
    topic:{type:'string',enum:keys},quote:{type:'string',minLength:1,maxLength:160},kind:{type:'string',enum:types}
  }}}
}}
export function extractModel(raw:string,statement:string,facts:Knowledge){
  const invalid=():never=>{throw new ProviderError('invalid_output')}
  let data
  try{data=JSON.parse(raw)}catch{return invalid()}
  if(!data||Object.keys(data).length!==1||!Array.isArray(data.items)||!data.items.length||data.items.length>8)return invalid()
  const seen=new Set<string>()
  return data.items.map((item:{topic:Topic,quote:string,kind:typeof types[number]})=>{
    if(!item||Object.keys(item).length!==3||!keys.includes(item.topic)||!types.includes(item.kind)||
      typeof item.quote!=='string'||!item.quote.trim()||item.quote.length>160||!statement.includes(item.quote)||
      /[<>\p{Cc}]/u.test(item.quote)||seen.has(item.topic)||proposalReview(item.topic,item.quote,facts).kind==='invalid')return invalid()
    if(item.topic==='founder'&&(/\b(we|i|no|have|lack|without|not|cannot|don't|do)\b/i.test(item.quote)||item.quote.split(/\s+/).length>6))return invalid()
    if(/\b(?:we|i|the founder) (?:have no|lack|cannot|do not have)\b/i.test(item.quote)&&!['constraints','financialLimits','existing','experience','resources'].includes(item.topic))return invalid()
    seen.add(item.topic)
    const conditional=/\b(if|unless|provided that|subject to|maybe|might|possibly|uncertain|assuming)\b/i.test(statement)
    const current=facts[item.topic].value
    const kind=conditional?'conditional':item.kind==='statement'&&current&&current!==item.quote?'contradiction':item.kind
    return {key:item.topic,value:item.quote,kind}
  })
}
