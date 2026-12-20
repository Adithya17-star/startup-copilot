export const directions=['Marketplace','Editorial','Appointments','Dashboard','Expedition','Showcase','Collection','Bento','Studio','Portfolio'] as const
export type Direction=typeof directions[number]
export const defaults:Direction[]=['Marketplace','Showcase','Editorial','Collection','Appointments','Bento','Dashboard','Portfolio','Expedition','Studio','Collection','Studio','Bento','Showcase','Portfolio']

export function chooseDirection(industry:number,brief:string,preferred?:Direction):Direction {
  if(preferred) return preferred
  const rules:[RegExp,Direction][]=[
    [/editorial|magazine|lookbook/i,'Editorial'],[/search.first|marketplace|discovery/i,'Marketplace'],
    [/book.first|appointment|schedule/i,'Appointments'],[/dashboard|analytics/i,'Dashboard'],
    [/itinerary|destination/i,'Expedition'],[/bento|tiles/i,'Bento'],[/immersive|full.bleed/i,'Showcase'],
    [/collection|product.first|storefront/i,'Collection'],[/portfolio|gallery/i,'Portfolio'],
    [/professional|enterprise|business buyers/i,'Studio']]
  return rules.find(([pattern])=>pattern.test(brief))?.[1]??defaults[industry]??'Studio'
}

export const photo=(id:number,alt='',early=false)=>`<img src="studio/${id}.webp" srcset="studio/${id}s.webp 160w, studio/${id}.webp 356w" sizes="(max-width:500px) 95vw, 380px" decoding="async" loading="${early?'eager':'lazy'}" alt="${alt}">`
