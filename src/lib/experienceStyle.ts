import type {Composition} from './composition.ts'
import {industries} from './industries.ts'

const base=`
[hidden]{display:none!important}
:root{scroll-padding-top:6rem}
.spread{grid-template-columns:1fr 1fr 1fr}
.spread>img{height:55vh}
header,main,footer{max-width:1480px;padding:1.5rem 5vw}
header{padding-block:1rem}
header strong{font-size:1.55rem;letter-spacing:-.055em}
header nav{font-size:.92rem}
header button{margin:0}
header nav button:first-child{color:inherit;background:transparent;box-shadow:inset 0 0 0 1px #858a9355}
header nav a{white-space:nowrap}
img{display:block;width:100%;object-fit:cover;background:#9c938428}
h1{font-size:clamp(2.55rem,6.6vw,7rem);line-height:.96;letter-spacing:-.055em;margin:.32em 0;font-weight:650}
h2{font-size:clamp(1.55rem,3vw,3rem);letter-spacing:-.04em;line-height:1.1}
input,select{background:white;color:#122134;border:1px solid #798a91;padding:.68rem 1rem}
button,input,select,.action{min-height:44px;cursor:pointer;border-radius:.8rem}
button:disabled{opacity:.58;cursor:default}
button[aria-pressed=false]{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px #89919a}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #008fcf;outline-offset:4px}
label{display:grid;gap:4px;font-size:.94rem;font-weight:550;min-width:0}
small{font-size:.75rem;font-weight:650}
.copy p{font-size:1.1rem;max-width:42ch}
.copy button,.copy .action{margin-top:1.5rem}
.lead,.action{padding:1rem 1.65rem}
.opening,.spread,.professional,.collection,.clinic,.booking,.workspace,.tiles,.portfolio,.looks,.planner,.metrics{display:grid;gap:2vw;align-items:center}
.opening,.collection,.booking{grid-template-columns:1fr 1fr}
.directory{display:grid}
.directory a,.tiles>a{border-block-end:1px solid #89919a80;padding:1.5rem 0;font-size:1.3rem}
.directory small,.tiles small{margin-right:1rem}
.professional{grid-template-columns:1.1fr .8fr .9fr}
.professional h1,.tiles h1,.spread h1,.collection h1{font-size:clamp(2.6rem,5.5vw,6rem)}
.panorama{min-height:min(68vh,700px);position:relative;isolation:isolate;color:white;display:grid;align-items:end;margin:-1.5rem -5vw 0;padding:5vw}
.panorama:before,.panorama>img{position:absolute;inset:0;height:100%;width:100%;z-index:-2}
.panorama:before{content:'';background:linear-gradient(80deg,#001c30dc,#0017271c);z-index:-1}
.panorama h1{font-weight:450;max-width:11ch}
.tiles{grid-template-columns:repeat(3,1fr)}
.tiles>*{background:#82769219;padding:2vw;border-radius:1.5rem;height:100%}
.tiles .copy{grid-column:span 2}
.tiles>img{padding:0}
.portfolio{grid-template-columns:2fr 1fr}
.portfolio h1{grid-column:1/-1;max-width:none}
.portfolio img{height:58vh}
.collection img,.professional img{border-radius:1rem}
#review{scroll-margin-top:1rem}
@media(prefers-reduced-motion:no-preference){
  button,a,img{transition:transform .24s ease,filter .24s ease}
  button:hover:not(:disabled),.action:hover{transform:translateY(-2px);filter:brightness(1.08)}
  main:not([hidden]),dialog[open],[data-screen]:not([hidden]){animation:arrive .3s ease}
  @supports(animation-timeline:view()){
    .looks article,.dishes article{animation:appear linear both;animation-timeline:view();animation-range:entry 0% entry 27%}
    @keyframes appear{from{opacity:.4;transform:translateY(8px)}}
  }
  img:not(.decoded){background:linear-gradient(110deg,#aea59320,#aea59345,#aea59320);background-size:200% 100%;animation:loading 1.4s infinite}
  @keyframes loading{to{background-position:200% 0}}
  @keyframes arrive{from{opacity:.3;transform:translateY(5px)}}
}
`
const market=`
[data-filters]{display:none}
.pilot .filters{margin:.5rem 0}
.block:has(>.pilot){margin-top:0;padding-inline:0}
.block:has(>.pilot) h2{font-size:1.6rem;margin:0}
.pilot>p:first-child{font-size:.87rem;max-width:none}
.discover{display:flex;align-items:center;gap:1.4rem;flex-wrap:wrap}
.discover small{width:100%}
.discover h1{font-size:clamp(2.1rem,3.65vw,5rem);margin:0 auto 0 0;max-width:19ch}
@media(min-width:761px) and (max-width:1080px){
  .discover{gap:.65rem}.discover h1{font-size:3.5vw}.discover button{padding:1rem}
}
.pilot .dishes{grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:20px}
.pilot .dishes article{background:white;color:#172921;border:1px solid #dce1d9;overflow:hidden;padding:1rem}
body .pilot .dishes article>img{height:165px;max-width:none;width:calc(100% + 2rem);margin:-1rem -1rem 1rem}
.pilot article h3{font-size:1.25rem;margin:.4rem 0}
.pilot .filters{grid-template-columns:2fr 1fr 1fr 1fr;align-items:center}
.pilot .filters label:last-child{display:flex;align-items:center}
.pilot .kitchens{display:flex;gap:.8rem;overflow:auto}
.kitchens button{flex:1;display:flex;align-items:center;gap:.8rem;min-width:180px;padding:.5rem;background:#fff;color:#1b3325;border:1px solid #bbcabb}
.kitchens img{width:64px;height:64px;border-radius:50%}
.pilot aside{background:#fff;color:#18271c;padding:1rem 2rem;border-radius:18px}
.pilot aside label{display:inline-block;width:min(100%,320px);margin-right:1rem}
[data-basket]{position:fixed;bottom:.4rem;right:5vw;z-index:3;box-shadow:0 8px 30px #142c2340;background:#18382a;color:white}
.pilot progress{display:block;width:100%;accent-color:#176334}
.pilot h3{letter-spacing:-.03em}
.pilot dialog{margin:0 0 0 auto;max-height:100dvh;height:100dvh}
footer{padding-bottom:6rem}
@media(min-width:761px){body:has(.pilot) header{position:sticky;top:0;background:inherit;z-index:4}body:has(.pilot) [data-basket]{position:static;float:right;margin-left:1rem}body:has(.pilot) .dishes{clear:both}body:has(.pilot) [data-jump=review]{background:#18382a;color:white}}
`
const fashion=`
header:has([data-jump]){flex-direction:column;gap:6px}
header:has([data-jump]) strong{font:2.7rem Georgia;text-transform:uppercase;letter-spacing:.18em}
header:has([data-jump]) button{background:transparent;color:inherit;box-shadow:none;padding:.4rem}
.spread{grid-template-columns:1.1fr 1fr .72fr;gap:3vw}
.spread img{height:65vh;object-position:50% 20%}
.spread img:last-child{height:44vh;align-self:end}
.spread h1,.looks h3,.shopbar h2{font-weight:400}
.spread h1{font-size:clamp(3.2rem,7vw,8rem)}
.shopbar{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin-top:3rem;border-top:1px solid #aaa}
.shopbar h2{margin-right:auto}
.looks{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}
.looks article{padding:0;border:none;background:none}
.looks h3{font-size:1.65rem;margin:.6rem 0;letter-spacing:-.03em}
.looks img{aspect-ratio:4/5}
#look{overflow:hidden}#look img{height:38vh}#look .zoom{transform:scale(1.8)}
.gallery{display:flex;justify-content:space-between;gap:.5rem}
.piece-link{font:inherit;padding:0;background:none;color:inherit;text-align:left}
#drawer.detail{width:100%;max-width:none;padding-inline:5vw}
@media(min-width:780px){
  .detail #garment{display:grid;grid-template-columns:1.2fr 1fr;column-gap:3rem}
  .detail #look{grid-row:1/9}.detail #look img{height:78vh}
}
#drawer{margin:0 0 0 auto;height:100dvh;max-height:none}
`
const clinic=`
.clinic{grid-template-columns:2fr 1fr;background:#d9f1f0;color:#133f41;border-radius:32px;padding:2rem 4vw}
.clinic img{height:225px;border-radius:50% 50% 8px 8px}
.clinic h1{font-size:clamp(2.4rem,4vw,4.5rem)}
.booking{align-items:start;padding:2.4rem 0}
.booking>div{padding:2vw}
.booking #review{background:white;color:#14383b;box-shadow:0 12px 48px #28494814;border-radius:20px}
.booking fieldset{border:none;padding:1rem 0}
.booking button{margin-right:.5rem}
[data-specialty]{width:100%;text-align:left}
`
const software=`
.dashintro{display:flex;flex-wrap:wrap;gap:1rem;align-items:center}
.dashintro small{width:100%}
.dashintro h1{font-size:clamp(2.6rem,4vw,5rem);margin-right:auto}
.workspace{grid-template-columns:225px 1fr;align-items:stretch;background:#fafaff;color:#181d38;border-radius:20px;margin-top:2rem;overflow:hidden;box-shadow:0 40px 90px #07092642}
.switches{display:flex;flex-direction:column;padding:2rem 1rem;background:#e8ecfb}
.switches b{margin:1rem auto 2rem}
.switches button[aria-pressed=false]{box-shadow:none;text-align:left}
.screen{padding:2.6rem 3vw;min-height:470px}
.screen label{display:flex;align-items:center;gap:1rem}
.screen progress{width:100%;accent-color:#444cc8}
.screen input{width:20px}
.metrics{grid-template-columns:repeat(3,1fr)}
.metrics>div{background:#eceff9;padding:1rem;border-radius:12px}
.metrics strong{font-size:2rem;display:block}
.chart{display:flex;align-items:end;text-align:center;justify-content:space-between;margin:2rem 0}
.chart>div{width:9%}.chart i{display:block;background:linear-gradient(#6556ea,#afa9ff);border-radius:7px 7px 0 0}
`
const travel=`
header:has([data-jump]){flex-direction:row;gap:8px}
header:has([data-jump]) strong{font:italic 2rem Georgia;text-transform:none;letter-spacing:-.04em}
.planner{position:relative;background:#fff;color:#113544;margin:-2rem auto 4rem;grid-template-columns:2fr 1fr 1fr;width:94%;border-radius:18px;padding:1.2rem 2rem;box-shadow:0 12px 36px #12415620}
.looks img{aspect-ratio:1.45;border-radius:1rem}
#review{padding:2rem;margin-top:2rem;background:#113f4a;color:white;border-radius:1rem}
.route-map{position:relative;overflow:hidden;border-radius:1rem;margin-bottom:.8rem}
.route-map svg{width:100%;height:190px;display:block}
#review .route-map button{position:absolute;top:75%;left:28%;width:44px;border-radius:50%;padding:0;margin:-22px;color:white;background:#143537}
#review .route-map button:nth-of-type(2){top:41%;left:48%}
#review .route-map button:nth-of-type(3){top:59%;left:78%}
#review .route-map button[aria-pressed=true]{background:#f7c475;color:#143537;outline:3px solid white}
#review button{background:#defbee;color:#113f4a}
`
const mobile=`
header{gap:.4rem}header nav{width:100%;gap:.8rem;flex-wrap:nowrap;overflow:auto;font-size:.87rem}nav>*{flex:none}
header button{padding:.6rem}
.opening,.collection,.professional,.booking,.portfolio,.workspace,.clinic,.tiles,.spread{grid-template-columns:minmax(0,1fr);gap:1rem}
.opening img,.professional img,.collection img,.clinic img,.spread img{height:250px}
.tiles .copy{grid-column:auto;padding:1.5rem}
.panorama{min-height:470px;padding-bottom:4rem}
.planner{grid-template-columns:minmax(0,1fr) minmax(0,1fr);width:100%;padding:1rem;gap:.8rem}
.planner label:first-child{grid-column:1/-1}
.planner input{padding:.5rem}
.looks{display:flex;overflow:auto;scroll-snap-type:x mandatory;gap:1rem}
.looks article{flex:0 0 82%;scroll-snap-align:start}
.spread{grid-template-columns:1.5fr 1fr}
.spread>div{grid-column:1/-1;grid-row:2}
.spread img:last-child{height:195px}
.discover{gap:.45rem}
.discover h1{font-size:clamp(1.9rem,8vw,3rem)}
.discover small{font-size:.68rem}
.pilot{display:flex;flex-direction:column}
.pilot>p:first-child{order:-2}
.pilot .kitchens{order:-1;scroll-snap-type:x proximity}
.pilot .kitchens button{scroll-snap-align:start}
.pilot .kitchen-nav{display:flex;justify-content:space-between;order:-2;align-items:center}
.pilot .filters{margin:.4rem 0}
body:has(.pilot) header nav{position:fixed;bottom:0;left:0;background:white;color:#18382a;z-index:3;padding:6px 10px;border-top:1px solid #3322}
body:has(main:not([hidden]) .pilot) header nav{width:54%;box-shadow:55vw 0 white,45vw 0 white}
body:has(main:not([hidden]) .pilot) [data-jump=review]{display:none}
body:has(.pilot) [data-basket]{bottom:0;right:6px;max-width:44vw;z-index:5;font-size:.82rem;padding:.55rem}
header nav{flex-wrap:wrap;gap:.3rem .8rem}
header nav a{font-size:.85rem}
header:has([data-jump]) nav{justify-content:center}
body:has(.pilot) header nav{justify-content:flex-start;flex-wrap:nowrap}
body:has(.pilot) main{padding-top:0}
body:has(.pilot) header{padding-block:.65rem;border:0}
.discover .lead{padding:.75rem}
.pilot .filters{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem}
.pilot .filters{grid-template-columns:minmax(0,1fr) auto;align-items:end}
.pilot .filters label:nth-last-child(3){grid-column:1}
.pilot .filters label:last-child{grid-column:1/-1}
.pilot [data-filters]{display:block}
.pilot [data-filters][aria-expanded=false]~label{display:none}
.pilot aside{padding:1rem}
.pilot .dishes{grid-template-columns:minmax(0,1fr)}
.pilot .dishes img{height:150px}
.switches{flex-direction:row;overflow:auto;padding:.5rem}
.switches>*{flex:none}.switches b{display:none}
.metrics>div{padding:.4rem;font-size:.75rem}
.metrics strong{font-size:1.4rem}
.clinic{padding:1.4rem}
.clinic img{display:none}
.screen{min-width:0;padding:1.2rem}
.shopbar{margin-top:1rem}
`
export function experienceStyle(p:Composition,theme:string) {
  const i=p.industry
  const bg=theme!=='Paper'?undefined:i===0?'f7f6ee':industries[i??-1]?.[7]
  return base+(bg?`body{background:#${bg};color:${parseInt(bg.slice(0,2),16)>150?'#232320':'#fffaf2'}}`:'')+
    'dialog{width:min(445px,100vw);border:0;padding:1.5rem}dialog::backdrop{background:#09152188}'+
    (i===0?market:i===2?fashion:i===4?clinic:i===6?software:i===8?fashion+travel:'')+
    `@media(max-width:${p.mobile?1100:760}px){${mobile}}`
}
