import {pilotMenu} from './foodPilot.ts'
import {chooseDirection} from './directions.ts'
const photos=Array.from({length:16},(_,i)=>'studio/'+i+'.webp')
import type {Composition} from './composition.ts'

export const industries=[
 ['Food delivery','BiteRoute','Vijayawada, served hot.','Browse kitchens','Andhra bowls|Morning tiffins|Biryani','Website','ffb44c','172f22'],
 ['Restaurants','Tiffin House','Slow mornings. Crisp dosas.','Reserve a table','Breakfast|Lunch|Dinner','Booking','ecb386','502516'],
 ['Fashion','Forma','The linen edit','Shop collection','Terracotta jacket|Linen shirt|Pleated trousers','Catalog','382a23','faefe8'],
 ['E-commerce','Stride','In motion.','Shop footwear','Track low|City runner|Court classic','Catalog','fb5620','181514'],
 ['Healthcare','Willow','A calmer visit','Request a visit','General enquiry|First visit|Follow-up','Booking','126e75','edfafa'],
 ['Education','Folio','Find your next chapter','Explore classes','Writing|Literature|Design','Booking','884624','f9f4e5'],
 ['SaaS','Lattice','One view of your work','Explore workflow','Connect|Organize|Review','Task board','73dcff','101e48'],
 ['Real estate','Atrium','Spaces to call home','Schedule a tour','Townhouses|Villas|Apartments','Booking','b9cb96','243e32'],
 ['Travel','Elsewhere','Escape to the coast','Plan a trip','Island walks|Lagoon tours|Coastal stays','Booking','006578','f3fcfa'],
 ['Logistics','Relay','From pickup to doorstep','Plan dispatch','Request pickup|Route shipment|Confirm receipt','Task board','ffb027','172538'],
 ['Agriculture','Acre','From the fields','View harvest','Grains|Pulses|Seasonal produce','Catalog','34572c','fbf4dc'],
 ['Manufacturing','Axis','Precision in production','Explore capabilities','Prototyping|Assembly|Inspection','Website','ff885b','202531'],
 ['Fitness','Tempo','Train at your pace','Choose a class','Strength|Mobility|Conditioning','Booking','dbff52','161918'],
 ['Personal services','Still','Room to unwind','Choose a ritual','Spa|Facial|Hair care','Booking','695138','f6eede'],
 ['Consulting','Meridian','Clarity for your next decision','Request a call','Strategy|Operations|Planning','Booking','183f68','f2f3ef']
]
export function starter(i:number) {
  const [industry,name,headline,cta,items,layout,color]=industries[i]
  const project:Composition={version:1,direction:chooseDirection(i,''),industry:i,spacing:'Compact',font:[2,5,7,8,10,13,14].includes(i)?'Editorial':'Modern',
    blocks:[{id:crypto.randomUUID(),page:i===0?'home':'contact',position:'After',kind:i===0?'Food pilot':i===4?'Story':'Enquiry',
      title:i===0?'Local favourites':'Ask about '+industry.toLowerCase(),body:i===0?pilotMenu:i===4?'This is a simulation. Please do not enter personal or medical details.':'Preview only. No information is sent.',surface:'Plain',align:'Left',locked:false}]}
  return {name,layout,headline,cta,items:items.split('|').join('\n'),accent:'#'+color,theme:'Paper',order:'Intro first',
    description:i===0?'Discover local menus and prepare a WhatsApp request for manual coordination.':'Explore '+items.split('|').join(' · ').toLowerCase()+'.',
    about:name+' is a fictional '+industry.toLowerCase()+' concept. Images and services are illustrative.',contact:'Demonstration only.',components:JSON.stringify(project)}
}
export function identity(i:number) {
  const bg=industries[i][7]
  return `
body{background:#${bg};color:${parseInt(bg.slice(0,2),16)>150?'#202020':'#fffaf2'}}
header strong{font-size:1.55rem;letter-spacing:-.06em}
.feature{margin:0;padding:0;background:none;display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:5vw}
.feature:after{content:'';background:center/cover url("${photos[i]}");aspect-ratio:1;border-radius:${[1,7,13].includes(i)?'50% 50% 6px 6px':i===2?'0':'28px'};order:${[2,5,8,11].includes(i)?-1:1}}
.feature h1{font-weight:${[0,3,6,9,12].includes(i)?750:450};font-size:clamp(2.4rem,6vw,6.3rem);margin:.35em 0;line-height:.99}
.feature p{font-size:1.15rem;max-width:40ch}
.feature .action{margin-top:1.5rem}
${i===0?`.pilot article:before{content:'';display:block;aspect-ratio:1.6;background:center/cover url("${photos[0]}");border-radius:14px;margin-bottom:1rem}
.pilot article:nth-child(3),.pilot article:nth-child(4){--photo:url("${photos[1]}")}
.pilot article:nth-child(1),.pilot article:nth-child(5){--photo:url("${photos[15]}")}
.pilot article:before{background-image:var(--photo,url("${photos[0]}"))}
.pilot .dishes{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))}
.pilot .dishes article{padding:1rem}
.pilot h3{font-size:1.35rem;margin:.35rem 0}`:''}
@media(max-width:700px){.feature{grid-template-columns:minmax(0,1fr)}.feature:after{aspect-ratio:1.6;order:-1}nav{flex-wrap:wrap}}
`
}
