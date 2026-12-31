// Shops, restaurants, hotels and offices where the map has them: a glazed
// front in the wall of their house, their own name over the door, an awning, a
// lit sign that says their trade. Which wall, how wide a front and in which
// colours is assumed. The place, the trade and the name are the map's.
//
// settleShops() finds the wall of every shop, once for a map and a world.
// fitShops() draws what one view can see.
import {canvas} from './awning.js?v=a24778a34563'
import {canalBanks,setback} from './canal-banks.js?v=a24778a34563'
import {wallAhead,openBefore,openRun,partsAt,roofAt,survey} from './fabric.js?v=a24778a34563'
import {openFront,bayWidth} from './premises.js?v=a24778a34563'
import {gatesOf,leafOf,isPublic,entrancesOn,stepsOf,builtWith,sameHouse} from './gates.js?v=a24778a34563'
import {drawnAt,finish,letters,setPart} from './parts.js?v=a24778a34563'
import {wallWord} from './solids.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {countryOf,kinds,parse} from './things.js?v=a24778a34563'
import {tradeProgram} from './rooms.js?v=a24778a34563'
import {inscription} from './lettering.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {lotSeed,placeSeed,perWorld} from './architecture.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {covers} from './famous.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {around} from './cells.js?v=a24778a34563'
import {signStyle} from './bygone-trades.js?v=a24778a34563'
import {landAt} from './earth-ground.js?v=a24778a34563'
import {lift} from './slopes.js?v=a24778a34563'
const {abs,min,max,hypot,atan2,floor,round,PI}=Math

// Half the width of a front and what is over it, by the room behind.
//   fascia  a board with the name along the front
//   plate   a brass plate beside the door, no front
//   canopy  a roof over the door with the name on its edge
const fronts={shop:[3,'fascia'],clothes:[3.7,'fascia'],grocery:[5,'fascia'],books:[3.2,'fascia'],restaurant:[3.6,'fascia'],cafe:[2.8,'fascia'],
 bar:[2.8,'fascia'],bank:[5,'fascia'],pharmacy:[3.4,'fascia'],salon:[2.3,'fascia'],hotel:[4.4,'canopy'],stage:[6.5,'canopy'],museum:[2.4,'plate'],
 gym:[4,'fascia'],office:[2.4,'plate'],meeting:[3,'plate'],clinic:[2.6,'plate'],class:[2.6,'plate'],travel:[2.8,'fascia'],laundry:[2.4,'fascia'],
 electronics:[3.4,'fascia'],arcade:[4,'fascia'],furniture:[4,'fascia'],florist:[2.6,'fascia'],bakery:[2.7,'fascia'],jewellery:[2.2,'fascia'],gallery:[3.2,'fascia'],workshop:[3,'fascia']}
// The boards of a country: ground and letters, where nobody knows better.
const boards={uk:'1f3a2d e9dfc3|1c2440 e8e2d2|111315 e6d9b0|5a1420 f0e3c4|efe9da 22262a|3a4b5c f3efe4|6b2c1c f1e0b8',
 fr:'16181a e9d9a8|10291f e8dcb4|4a1118 f0e2c2|1b2747 f2ece0|efe8d8 3a2a20|6d6a63 f7f4ec|7a1f1c f6ead0',
 us:'a61e22 ffffff|123a6b ffffff|0f5a36 fbf3d8|17181a f4f1e6|f2efe6 1a1c1e|d9822b 20150c|3d2a5e f5eefa',
 jp:'c8161d ffffff|ffffff c8161d|f2b705 1b1b1b|0a57a4 ffffff|00793a ffffff|17181a f4d35e|e8641b ffffff|f6f2e6 5b2a17',
 it:'4a2c1a ead9ae|e9dfc6 4a2418|20382a eadcb4|5c1a1a f0dfba|1d2a3c ece2c8|8a7448 fbf5e4','':'22303c f1ece0|efe9dc 2a2a2a|7a2420 f6ecd8|2f4f3a f0ead6'}
const awnings={uk:[.1,'2f4a3a 6b2028 23304a'],fr:[.5,'8d1f22 1f3b2c 20304f e6dcc3 5b2a1c'],us:[.24,'1d4d33 8d1f22 1d3158 2a2a2a'],jp:[.1,'8d1f22 2c4a37 e6dcc3'],it:[.38,'e8dfc8 7a2a20 2c4a37 f2ecdc'],'':[.2,'8d1f22 1f3b2c e6dcc3']}
// Colours that a name brings with it. Common knowledge, not from the map.
const known=[['starbucks','00704a ffffff'],['mcdonald','bf1f24 ffc72c'],['マクドナルド','bf1f24 ffc72c'],['burger king','a82a12 f5ebdc'],['kfc|ケンタッキー','b4142a ffffff'],['pret a manger','6e1f2a ffffff'],
 ['costa','6d1f37 ffffff'],['caff. nero','1a2a3a ffffff'],['greggs','0a4f86 ffb71b'],['tesco','0a4c94 ffffff'],['sainsbury','e2660c ffffff'],['boots','0c1a52 ffffff'],['whsmith','12307a ffffff'],['subway','0b6b3a ffc600'],
 ['7-eleven|セブン','f6f4ee 0b7a4b'],['familymart|ファミリーマート','1b86c4 ffffff'],['lawson|ローソン','1c62ac ffffff'],['uniqlo|ユニクロ','c4141c ffffff'],['^h&m','f6f4f0 c4141c'],['^zara','141414 ffffff'],['^gap$','10294f ffffff'],
 ['sephora','141414 ffffff'],['disney','23408e ffffff'],['monoprix','c81a24 ffffff'],['carrefour','1a4c9c ffffff'],['franprix','d9581e ffffff'],['nicolas','6a1226 f2e2b8'],['cvs','b8141c ffffff'],['duane reade|walgreens','c21a30 ffffff'],
 ['^chase','1a6aae ffffff'],['citi','0f3f73 ffffff'],['bank of america','142a63 ffffff'],['td bank','2d8a46 ffffff'],['wells fargo','b01e26 ffd24a'],['mufg|三菱','c4121a ffffff'],['mizuho|みずほ','1a2f86 ffffff'],
 ['hsbc','c4141c ffffff'],['barclays','1a93c8 ffffff'],['natwest','3a1a5a ffffff'],['bnp','0f7a4c ffffff'],['soci.t. g.n.rale','c81a30 141414'],['lcl','1f3f8a ffd24a'],['domino','14588c ffffff'],['pizza hut','c0301c ffffff'],
 ["dunkin",'e8661c ffffff'],['chipotle','4a1c0c ffffff'],['five guys','c21c22 ffffff'],['at&t','1a90c4 ffffff'],['t-mobile','cc1470 ffffff'],['verizon','c41414 ffffff'],['^orange','e8720c ffffff'],['^au','e0581a ffffff'],['docomo|ドコモ','bf1430 ffffff'],
 ['softbank|ソフトバンク','c8c8c8 1a1a1a'],["tully|タリーズ",'0f5a44 ffffff'],['doutor|ドトール','6a4a1c ffd24a'],['吉野家|yoshinoya','e0701a ffffff'],['すき家|sukiya','b81a1c ffffff'],['松屋|matsuya','e8a81a 14387a'],['モスバーガー|mos burger','0f5f3c ffffff'],
 ['ドン・キホーテ|don quijote','f0c81a 141414'],['マツモトキヨシ|matsumoto','f0cc1a 14306a']].map(([w,c])=>[new RegExp(w,'i'),...pair(c)])
// Few names bring colours, so one look says for most that none of these does.
const anyOf=new RegExp(known.map(([word])=>word.source).join('|'),'i')
const coloursOf=({name,en})=>anyOf.test(name)||en&&anyOf.test(en)?known.find(([word])=>word.test(name)||en&&word.test(en)):null
const lightness=c=>.3*(c>>16)+.59*(c>>8&255)+.11*(c&255)
function pair(text){return text.split(' ').map(v=>parseInt(v,16))}
// The words of the lit signs, dist/type.bin. A sign says the trade of the place:
// its kind, its kitchen, or a word of its name that can mean nothing else.
const words=[[/sushi|寿司|鮨/,6],[/\bjazz\b/,11],[/photo|写真/,2,'jp'],[/居酒屋/,3],[/^(?:hotel|hostel|love_hotel|motel)/,8],[/^cinema/,16],[/^(?:cafe|coffee)/,10],[/^nightclub/,15],[/^(?:pub|izakaya)/,3,'jp'],[/^bar/,7,'jp'],[/^(?:bar|pub)/,19],
 [/^(?:music|music_venue)/,12],[/^tea/,17],[/^(?:gallery|art)/,20],[/diner/,21],[/^(?:restaurant|fast_food|convenience|deli|supermarket|ice_cream|variety_store|gift|souvenir|clothes|shoes|karaoke_box)/,13]]
const neon=/^(?:bar|pub|nightclub|restaurant|fast_food|cafe|cinema|theatre|hotel|love_hotel|karaoke|convenience|music|gift|clothes|variety|electronics|amusement|adult)/
const plain=text=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}\p{Script=Thai}]/u.test(text)

// What to write: the name, in letters that the sign painter has, without the
// words that do not fit.
export function signText(name,en,longest=22){
 let text=plain(name)?en&&!plain(en)?en:'':name
 text=text.split(/\s[-|–—]\s|\s?[(/]/)[0].trim()
 while(text.length>longest&&text.includes(' '))text=text.slice(0,text.lastIndexOf(' ')).replace(/\s(?:&|and|of|the|de|du|della|di|et|e)$/i,'')
 return text.length>longest?text.slice(0,longest):text
}

// The nearest place on its wall for a plate, off the glass of the others. Where
// there is none within a few steps it is a small one on the post between two fronts.
function besideFronts(q,own){
 const glass=own.filter(p=>p.X!==undefined&&p.over!=='plate'&&p.over!=='floor').map(p=>[p.m-p.w-(p.side??0)-.4,p.m+p.w+(p.side??0)+.4])
 const free=[q.at,...glass.flat()].filter(m=>m>=q.run[0]+.35&&m<=q.run[1]-.35&&!glass.some(([a,b])=>m>a+.001&&m<b-.001)).sort((a,b)=>abs(a-q.at)-abs(b-q.at))
 if(free.length&&abs(free[0]-q.at)<7)return free[0]
 q.slim=true
 return glass.map(([a,b])=>[a+.42,b-.42]).flat().sort((a,b)=>abs(a-q.at)-abs(b-q.at))[0]??q.at
}
export const settleShops=perWorld((g,world,map,roads)=>{
 const country=countryOf(cultureAt(g.lat,g.lon)),list=[],byEdge=new Map(),then=signStyle(g.year,country)
 const street=(x,z)=>{
   for(const q of around(roads.cells,x,z,roads.size)){
     const dx=x-q.x,dz=z-q.z,v=min(q.l,max(0,dx*q.dx+dz*q.dz))
     if(hypot(q.x+q.dx*v-x,q.z+q.dz*v-z)<q.h+9)return true
   }
   return !roads.list.length
 }
 const row=(e,at)=>(e.runs??[]).find(q=>at>=q[0]-.05&&at<=q[1]+.05&&q[2]<e.low+.4)
 for(const [i,[kind,x,z,name='',f]] of (g.shops??[]).entries()){
   const facts=f??{},program=tradeProgram(kind),[half,over]=fronts[program.name]??[2.4,'plate']
   const level=facts.level==null?0:parseFloat(String(facts.level).split(/[;,]/)[0])||0
   const shop={i,kind,name:name??'',en:facts.en,facts,x,z,program,level,half,over:level?'floor':over,wall:null}
   list.push(shop)
   // Its wall is one of the house, whatever step of it stands there.
   const homes=partsAt(map,x,z)
   let best=null
   const edges=facts.whole&&homes.length?[...new Set(homes.flatMap(p=>[...stepsOf(map,p),...builtWith(map,p)]))].flatMap(p=>p.edges):new Set(around(map.cells,x,z,map.cell,facts.whole?0:2))
   for(const e of edges){
     if(e.low>.6||e.l<1.8||e.lot.f.open||covers(g,e.lot)||e.lot.h<2.6||homes.length&&!homes.some(p=>sameHouse(e.lot,p)))continue
     const v=min(e.l,max(0,(x-e.x)*e.dx+(z-e.z)*e.dz)),d=hypot(e.x+e.dx*v-x,e.z+e.dz*v-z)
     if(!facts.whole&&d>11||(x-e.x)*e.nx+(z-e.z)*e.nz>3.2)continue
     const at=facts.whole?e.l/2:min(e.l-min(1.2,e.l/2),max(min(1.2,e.l/2),v)),run=row(e,at)
     if(!run)continue
     const X=e.x+e.dx*at,Z=e.z+e.dz*at,open=openBefore(map,e,at)
     if(open<1.2)continue
     // Who has the whole house has a door in it, or else in the rest of the building.
     const score=(facts.whole?-.6*min(e.l,20)+(homes.some(p=>p===e.lot||p.house!==undefined&&p.house===e.lot.house)?0:30):d)+(open<2.6?6:open<5?2:0)+(street(X+e.nx*2,Z+e.nz*2)?0:5)+(e.l<3?3:0)
     if(!best||score<best.score-1e-6)best={score,e,at,open,run}
   }
   if(!best)continue
   Object.assign(shop,{wall:best.e,at:best.at,open:best.open,run:openRun(map,best.e,best.run,best.at),lot:best.e.lot})
   const own=byEdge.get(best.e)
   if(own)own.push(shop);else byEdge.set(best.e,[shop])
 }
 // The main door of a church or a station stays free of shops.
 const mains=(g.things?.entrance??[]).filter(([,,f])=>/main|yes/.test(f?.is??'')).map(([x,z])=>({x,z}))
 // Side by side along a wall, each up to the middle between two doors.
 const grounds=new Map()
 function settled(e,own,q){
   const ground=grounds.get(e)??[],j=ground.indexOf(q),{gate}=q,{lot}=e
   let lo=max(q.run[0]+.12,q.at-q.half),hi=min(q.run[1]-.12,q.at+q.half)
   if(q.facts.whole&&q.over!=='plate'){lo=max(q.run[0]+.12,e.l/2-7);hi=min(q.run[1]-.12,e.l/2+7)}
   if(j>0)lo=max(lo,(ground[j-1].at+q.at)/2+.04)
   if(j>=0&&j<ground.length-1)hi=min(hi,(ground[j+1].at+q.at)/2-.04)
   // In an arcade the front stands behind the piers.
   const arcade=(e.gaps??[]).find(p=>p[3]&&q.at>p[0]&&q.at<p[1])
   if(arcade){lo=max(lo,arcade[0]+.2);hi=min(hi,arcade[1]-.2)}
   else for(const [a,b] of e.gaps??[])if(b>lo&&a<hi){if((a+b)/2<q.at)lo=max(lo,b+.1);else hi=min(hi,a-.1)}
   if(!q.facts.whole&&isPublic(lot.f.use))for(const v of entrancesOn(e,mains))if(v+1.9>lo&&v-1.9<hi){if(v<q.at)lo=max(lo,v+2);else hi=min(hi,v-2)}
   // At a corner of the wall a front keeps its width on the other side.
   if(hi-lo<2*q.half&&ground.length<2&&!e.gaps){if(lo<q.run[0]+.2)hi=min(q.run[1]-.12,lo+2*q.half);else if(hi>q.run[1]-.2)lo=max(q.run[0]+.12,hi-2*q.half)}
   const w=gate?q.w:(hi-lo)/2,seed=q.facts.id??placeSeed(world,g,q.x,q.z,q.i<(g.shops?.length??0)?531:564),random=rng(seed)
   if(q.over!=='plate'&&q.over!=='floor'&&!gate&&w<.85){q.over='plate';return}
   const m=gate?q.m:q.over==='floor'?q.at:q.over==='plate'?besideFronts(q,own):(lo+hi)/2
   const rows=boards[country].split('|'),colours=coloursOf(q)??[null,...pair(rows[floor(random()*rows.length)])]
   const [some,cloth]=awnings[country],shades=(then?.cloth??cloth).split(' '),share=some*(then?.blinds??1)
   const eats=/^(?:cafe|restaurant|bakery|bar|pub|ice_cream|florist|greengrocer|deli|pastry|cheese|butcher)/.test(q.kind)
   const back=arcade?arcade[4]:0
   // Deep cloth shades on a sunny open quay. Only infer these on the
   // water side of a food business, outside the covered arcades.
   const terrace=eats&&g.canalLevel!=null&&!arcade&&q.open>=5&&setback(canalBanks(g).sides,e)<=13
   Object.assign(q,{seed,yaw:atan2(-e.dz,e.dx),w,m,X:e.x+e.dx*m-e.nx*back,Z:e.z+e.dz*m-e.nz*back,nx:e.nx,nz:e.nz,
     high:gate?q.high:min(max(2.75,min(4.4,lot.rise*(lot.rise>4.6?.85:.97))),(arcade?arcade[2]-.3:lot.eave)-.15),roofed:!!arcade,paint:colours[1],ink:colours[2],
     awning:random()<share*(eats?1.5:.5)?parseInt(shades[floor(random()*shades.length)],16):null,
     text:signText(q.name,q.en),glow:random(),pick:random(),along:random(),tall:random(),brand:!!colours[0],
     word:words.find(([word,,only])=>(!only||only===country)&&(word.test(q.kind)||word.test(q.facts.cuisine??'')||word.source[0]!=='^'&&word.test(q.name.toLowerCase())))?.[1]??null})
   if(terrace){
     q.terrace=true
     q.awning=[0x95282b,0x812027,0xac3634,0x872221,0x8d2427,0xd7cba7][seed%6]
   }
 }
 // The fronts first, then the doors of public buildings, and a plate hangs on
 // the wall that both leave.
 for(const [e,own] of byEdge){
   own.sort((a,b)=>a.at-b.at||a.i-b.i)
   grounds.set(e,own.filter(q=>q.level===0&&q.over!=='plate'))
   for(const q of grounds.get(e))settled(e,own,q)
 }
 const {gates,down}=gatesOf(g,map,country,list,byEdge,{row,street})
 const late=[...byEdge].flatMap(([e,own])=>own.filter(q=>q.X===undefined).map(q=>[e,own,q]))
 for(const [e,own,q] of late.sort(([,,a],[,,b])=>!a.gate-!b.gate))settled(e,own,q)
 // Doors that the map knows, where no shop has one.
 const doors=[]
 for(const [x,z,f] of g.things?.entrance??[]){
   let best=null
   for(const e of around(map.cells,x,z,map.cell)){
     const v=(x-e.x)*e.dx+(z-e.z)*e.dz,d=abs((x-e.x)*e.nx+(z-e.z)*e.nz)
     if(e.low>.6||e.lot.f.open||v<.6||v>e.l-.6||d>.9||!row(e,v)||best&&d>=best.d||(e.gaps??[]).some(q=>v>q[0]-.3&&v<q[1]+.3)||!openBefore(map,e,v,1))continue
     best={d,e,v}
   }
   if(!best||(byEdge.get(best.e)??[]).some(q=>q.over!=='plate'&&q.over!=='floor'&&abs(q.m-best.v)<q.w+.5))continue
   const {e,v}=best,seed=placeSeed(world,g,x,z,532),random=rng(seed)
   doors.push({x,z,facts:f??{},X:e.x+e.dx*v,Z:e.z+e.dz*v,nx:e.nx,nz:e.nz,yaw:atan2(-e.dz,e.dx),lot:e.lot,seed,main:/main|yes/.test(f?.is??''),pick:random(),
     colour:[0x1d2b24,0x6b1f1f,0x20304a,0x3a2618,0x15171a,0x7a6a4c,0x5a3a20][floor(random()*7)]})
 }
 return {list,gates,every:gates.length?[...list,...gates]:list,down,doors,country,screens:screensOf(g,map,world,country,list)}
})
// Large lit screens on the walls that look at a famous square. The map has
// none of them, so all of these are assumed. Half of them say who is inside.
function screensOf(g,map,world,country,shops){
 const {screens}=cultureAt(g.lat,g.lon),out=[]
 // Lamps that make a picture came in the nineties. Before them it was neon.
 const then=signStyle(g.year,country)
 if(!screens||then&&!then.walls)return out
 const rings=screens==='square'?g.areas.filter(([kind])=>kind==='square').map(([,p])=>p):[]
 const spots=screens==='scramble'?g.paths.filter(([,,,f])=>f?.scramble).map(([,,p])=>{const m=2*floor(p.length/4);return [p[m],p[m+1]]}):[]
 for(const lot of map.lots)if(lot.h>12&&!lot.f.open){
   const said=[]
   for(const e of lot.edges){
     if(e.l<6||e.low>1)continue
     const x=e.x+e.dx*e.l/2,z=e.z+e.dz*e.l/2
     if(!rings.some(p=>[6,14,24,36].some(v=>inside(x+e.nx*v,z+e.nz*v,p)))&&
       !spots.some(([X,Z])=>{const d=hypot(X-x,Z-z);return d<75&&(X-x)*e.nx+(Z-z)*e.nz>.35*d}))continue
     if(wallAhead(map,x+e.nx*.3,z+e.nz*.3,e.nx,e.nz,14)<12)continue
     const names=shops.filter(q=>q.lot===lot&&q.text),site=placeSeed(world,g,x,z,533),random=rng(site),columns=max(1,min(4,round(e.l/14)))
     for(let i=0;i<columns;i++){
       const w=min(6.5,.42*e.l/columns)*(.7+.3*random()),at=e.l*(i+.5)/columns
       // A tower that stands on a lower part of its house shows above that part.
       let y=6.2+3*random()
       const roof=roofAt(map,e.x+e.dx*at+e.nx*.3,e.z+e.dz*at+e.nz*.3)
       if(roof>4)y=max(y,roof+1.5)
       for(let k=0;k<3;k++){
         const tall=w*(.55+.9*random()),pick=random();let word=country==='jp'&&random()<.6?floor(8*random()):8+floor(16*random());const tint=floor(7*random()),glow=random()
         if(y+2*tall>min(lot.eave-.8,46))break
         const shop=names.length&&random()<.55?names[floor(random()*names.length)]:null
         // Every third word stands on a white box. As large as this it is a white
         // wall at night and says nothing. And a house says ten others before it
         // says a word again: there are eleven.
         if(!shop){
           while(word%3===0||said.includes(word))word=word<23?word+1:country==='jp'?0:8
           if(said.push(word)>10)said.shift()
         }
         out.push({X:e.x+e.dx*at,Z:e.z+e.dz*at,nx:e.nx,nz:e.nz,y:y+tall,w,tall,pick,word,tint,glow,lot,shop,seed:lotSeed(site,i,k,534),...(then&&!then.screens&&{neon:true,rare:then.walls})})
         y+=2*tall+.5+2*random()
       }
     }
   }
 }
 return out
}

const houseFrame={fr:'limestone',it:'limestone',us:'limestone',uk:'painted-wood',jp:'aluminium'}
const frame={uk:'painted-wood',fr:'painted-wood',it:'painted-wood',us:'aluminium',jp:'aluminium','':'aluminium'}
// real: the fronts that dist/chambers.js builds with a room behind them, cut: those
// with an opening in their wall.
export function fitShops(A,box,s,g,view,{list,every,doors,country,screens},room,stats,sight,{real,cut}={},shades){
 // On a hill one goes in where the street is, not where the house stands.
 const before=q=>g.ground?.graded?landAt(g,q.X+.6*q.nx,q.Z+.6*q.nz):0
 const end=A.length+room,seen=[],said=stats.fronts={mapped:list.length,inside:0,shown:0,named:0,doors:0,awnings:0,neon:0,screens:0,portals:0}
 const then=signStyle(g.year,country),lamps=s.signs*({jp:.88,us:.53}[country]??.18),bright=lamps*(then?.neon??1),boxes=lamps*(then?.boxes??1)
 for(const q of every){
   if(!q.wall){said.inside++;continue}
   // From above a front is seen at a slant, and from right above not at all.
   const flat=hypot(q.X-view.x,q.Z-view.z),d=max(1,hypot(flat,view.altitude||0)),ppm=view.pixels/d*(view.altitude?min(1,.1+flat/d):1)
   if(ppm<2.6||sight&&!sight.size[q.lot.i]||(view.x-q.X)*q.nx+(view.z-q.Z)*q.nz<-40)continue
   seen.push([ppm,q])
 }
 seen.sort((a,b)=>b[0]-a[0]||a[1].i-b[1].i)
 // The lit walls come first, the nearest before the others: they are the square.
 const walls=A.length+floor(.4*room),far=q=>max(1,hypot(q.X-view.x,q.Z-view.z,view.altitude||0))
 for(const q of [...screens].sort((a,b)=>far(a)-far(b))){
   const ppm=view.pixels/far(q)
   if(q.pick>lamps*(q.rare===undefined?1:then?.walls??1)||ppm*q.w<4||sight&&!sight.size[q.lot.i]||A.length+2>walls)continue
   const first=A.length,yaw=atan2(q.nx,q.nz),{shop}=q,name=shop&&inscription(shop.text)
   if(shop&&A.length+name.parts.length<walls){
     // The box is as high as its letters need.
     const dark=lightness(shop.paint)<lightness(shop.ink)?shop.paint:shop.ink,h=min(.6*q.tall,.88*q.w*name.half[1]/name.half[0]),high=min(q.tall,1.7*h)
     if(then?.boxes<q.glow)box(A,q.X+q.nx*.3,q.y,q.Z+q.nz*.3,7,q.w,high,.06,yaw,...finish(substanceId('painted-wood'),shop.paint))
     else box(A,q.X+q.nx*.3,q.y,q.Z+q.nz*.3,8,q.w,high,.16,yaw,.3)
     if(ppm*h>2)letters(A,box,shop.text,{x:q.X+q.nx*.52,y:q.y,z:q.Z+q.nz*.52,yaw,w:.88*q.w,h,l:.05},finish(substanceId('steel-painted'),then?.boxes<q.glow?shop.ink:dark))
   }else box(A,q.X+q.nx*.3,q.y,q.Z+q.nz*.3,6,q.w,q.tall,.16,yaw,.55+.4*q.glow,q.tint,q.word)
   for(let i=first;i<A.length;i++)A[i].instance=q.seed
   lift(A,first,q.lot.up)
   said.screens++
 }
 for(const [ppm,q] of seen){
   if(A.length+4>end)break
   const {X,Z,nx,nz,yaw,w,high,lot,paint,ink,over,seed}=q,first=A.length
   // u to the right of whoever looks at the front, v out of the wall.
   const put=(u,y,v,W,H,L,type,...rest)=>box(A,X-nz*u+nx*v,y,Z+nx*u+nz*v,type,W,H,L,yaw,...rest)
   const board=finish(substanceId(then&&q.tall<then.wood?'painted-wood':q.brand?'plastic-gloss':country==='us'||country==='jp'?'composite-panel':'painted-wood'),paint)
   // A lit sign is a box with the light inside and dark letters before it.
   const dark=lightness(paint)<lightness(ink)?paint:ink,light=[.3,0]
   const write=(text,u,y,v,wide,tall,lit)=>{
     if(!text||ppm*tall<5.5)return
     const {parts,half}=inscription(text),r=min(tall/2/half[1],wide/half[0])
     if(r*half[1]*ppm<2.4||A.length+parts.length>end)return
     letters(A,box,text,{x:X-nz*u+nx*v,y,z:Z+nx*u+nz*v,yaw:atan2(nx,nz),w:wide,h:tall/2},then&&!lit&&q.along<then.gilt&&lightness(paint)<110?finish(substanceId('brass'),0xc9a24a):finish(substanceId('steel-painted'),lit?dark:ink))
     said.named++
   }
   const plate=(u,wide)=>{
     put(u,1.62,.12,wide,.17,.018,7,...finish(substanceId(q.pick<.6?'brass':'stainless-steel'),null,.5))
     if(q.text)write(q.text,u,1.62,.145,wide*.86,.13,false)
   }
   if(over==='plate'){if(ppm>9)plate(0,q.slim?.12:min(.62,.1+.03*q.text.length))}
   else if(over==='portal'){
     // The frame is a thing like any other. Its leaves stand in the opening, or
     // before the wall where that has none yet.
     const level=ppm>34?2:ppm>11?1:0,at={x:X,y:0,z:Z,yaw:yaw+PI,seed,tint:q.pick}
     if(q.gate.row){for(const p of parse(kinds[q.gate.row]).solids)if(drawnAt(p,level))setPart(A,box,p,at,{},[])}
     else if(level){
       // The door of a house: a frame that stands out a little, and one step.
       const stone=finish(substanceId(houseFrame[country]??'painted-wood'),null,.62)
       for(const k of [-1,1])put(k*(w+.07),high/2,.12,.07,high/2,.035,7,...stone)
       put(0,high+.09,.13,w+.17,.09,.05,7,...stone)
     }
     if(!real?.has(q)){
       const o=cut?.has(q)?-.085:.125,wood=leafOf(q)
       const one=q.w<.575,wing=one?w:w/2
       for(const k of one?[0]:[-1,1])put(k*w/2,high/2,o,wing-.004,high/2-.006,.024,7,...wood)
       if(ppm>20)for(const k of one?[0]:[-1,1])for(const [y,h] of [[.2,.11],[.45,.11],[.75,.2]])put(k*w/2,y*high,o+.028,wing-.13,h*high,.008,7,...wood)
     }
     if(ppm>9&&q.text&&q.m+w+q.side+.8<q.run[1])plate((q.along<.5?-1:1)*(w+q.side+.42),.3)
     said.portals++
   }else if(over==='floor'){
     // Upstairs or in the cellar: a sign that stands out from the wall.
     const y=q.level<0?2.5:min(lot.eave-.6,q.level*lot.rise+lot.rise*.5),tall=q.level<0?.3:min(.44*lot.rise,.95)
     if(y>2.3&&y+tall<lot.h+.2){
       if(q.word!==null&&q.pick<bright&&q.level>0){box(A,X+nx*.55,y,Z+nz*.55,6,.4,tall,.07,yaw+PI/2,.3+.5*q.glow,floor(q.tall*7),q.word);said.neon++}
       else put(0,y,.55,.055,tall,.4,7,...board)
     }
   }else{
     const canopy=over==='canopy',glass=high-(canopy?.2:.58)
     if(!real?.has(q)){
       put(0,high/2,.11,w,high/2,.055,1,openFront(q,g,s.seed,survey(g),country).k,q.program.id+64*7,5)
       const front=A.at(-1)
       front[14]=finish(0,paint)[0];front[15]=wallWord(substanceId(then?.frame??frame[country]),20,high,bayWidth(w))
     }
     if(canopy){
       // A roof over the pavement, the name along its edge, light under it.
       const W=min(w,q.program.name==='stage'?6:2.6),y=min(high+.45,4.6),H=q.program.name==='stage'?.52:.26
       // Not into a house that stands at an angle across the lane, nor over a door so
       // low that one would knock one's head on it.
       const free=min(...[-W,W].map(u=>wallAhead(survey(g),X-nz*u+nx*.2,Z+nx*u+nz*.2,nx,nz,4))),out=min(q.program.name==='stage'?1.35:.9,.5*free-.2)
       if(y+H<lot.h&&y-H>2.25&&q.open>2.4&&out>.3&&!q.roofed){
         const lit=q.text&&(boxes>.4||q.program.name==='stage'&&(then?.bulbs??true))
         put(0,y,.12+out,W,H,out,7,...board)
         if(lit)put(0,y,.12+2*out,W*.96,H*.86,.03,8,...light)
         if(ppm>8&&(then?.bulbs??true))put(0,y-H-.02,.12+out,W*.92,.02,out*.86,8,...light)
         write(q.text,0,y,.12+2*out+.05,W*.9,H*1.25,lit)
       }else write(q.text,0,glass,.2,w*.86,.4,false)
     }else{
       const lit=q.text&&q.glow<boxes*.5
       put(0,high-.29,.2,w,.29,.09,...(lit?[8,...light]:[7,...board]))
       write(q.text,0,high-.29,.3,w*.88,min(.36,.31+.02*w),lit)
       const awning=canvas(q)
       if(awning&&ppm>6&&A.length+4<end){
         // Its edge hangs 2.1 m over the pavement, so that everybody gets under it.
         const {out,top,low}=awning,cloth=finish(substanceId('cotton'),q.awning),L=.12
         const at=(u,v,y)=>[X-nz*u+nx*v,y,Z+nx*u+nz*v],a=at(-w,L,top),b=at(w,L,top),c=at(w,L+out,low),d=at(-w,L+out,low)
         for(const [p,r,t] of [[a,c,b],[a,d,c]])A.push([p[0],p[1],p[2],21,r[0],r[1],r[2],0,t[0],...cloth,0,t[1],t[2],0,0])
         if(shades){
           const level=(real?.has(q)||cut?.has(q)?lot.up:before(q))??0
           const {x,z}=awning
           const trim=finish(substanceId('cotton'),q.terrace?0xedc49b:q.awning)
           shades.push({...awning,low:low+level,top:top+level,level,cloth,trim,east:x+(g.ox||0),north:z+(g.oz||0)})
           const rod=finish(substanceId('cast-iron'),null,.54)
           put(0,low,L+out,w+.022,.026,.026,7,...rod)
           if(q.terrace&&A.length+2<=end)for(const side of [-1,1]){
             const arm=hypot(out,.26)
             put(side*(w-.08),low-.13,L+.5*out,.025,.025,.5*arm,7,...rod)
             A.at(-1)[14]=.26/arm
             A.at(-1)[15]=out/arm
           }
         }else put(0,low-.09,L+out,w,.1,.012,7,...cloth)
         said.awnings++
       }
       // Where the nights are bright, a large board or a lit word above it.
       const space=lot.eave-high-1
       if(ppm>5&&!q.roofed&&neon.test(q.kind)&&space>2.4&&A.length+4<end){
         if(q.pick<(then?boxes*.42+then.painted:bright*.42)&&q.text&&q.open>14&&w>2.2){
           const tall=min(1.5,space*.3,.55+.16*w),y=high+.5+tall+min(space-2*tall,2.4*q.along*2)
           const lit=q.glow<(then?min(.6,then.boxes*.6):.6)
           put(0,y,.24,w,tall,.13,...(lit?[8,...light]:[7,...board]))
           write(q.text,0,y,.4,w*.9,tall*.95,lit)
         }else if(q.word!==null&&q.pick<bright){
           const tall=min(space/2,(country==='jp'?1.2:1.5)+(country==='jp'?1.6:2.2)*q.tall),wide=min(w*.4,.3+.3*tall*(.6+.5*q.along)),u=(q.along<.5?-1:1)*(w-wide-.05)
           put(u,high+.3+tall,.14,wide,tall,.22,6,q.glow,floor(q.tall*7),q.word)
           said.neon++
         }
       }
     }
   }
   for(let i=first;i<A.length;i++)A[i].instance=seed
   lift(A,first,real?.has(q)||cut?.has(q)?lot.up:before(q))
   if(A.length>first)said.shown++
 }
 for(const q of doors){
   const d=max(1,hypot(q.X-view.x,q.Z-view.z,view.altitude||0)),ppm=view.pixels/d
   if(ppm<9||sight&&!sight.size[q.lot.i]||A.length+3>end)continue
   const wide=q.main?.78:.52,tall=min(q.lot.eave/2-.1,q.main?1.28:1.06),first=A.length
   box(A,q.X+q.nx*.125,tall,q.Z+q.nz*.125,7,wide,tall,.03,q.yaw,...finish(substanceId(q.pick<.7?'painted-wood':'oak'),q.pick<.7?q.colour:null,.4))
   if(q.main)box(A,q.X+q.nx*.13,2*tall+.09,q.Z+q.nz*.13,7,wide+.14,.09,.07,q.yaw,...finish(q.lot.f.material,null,.7))
   if(ppm>30)box(A,q.X+q.nx*.4,.05,q.Z+q.nz*.4,7,wide+.12,.05,.3,q.yaw,...finish(substanceId('granite-grey'),null,.6))
   for(let i=first;i<A.length;i++)A[i].instance=q.seed
   lift(A,first,before(q))
   said.doors++
 }
 return said
}
