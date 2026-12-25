// The doors of public buildings: of churches, stations, offices and museums. A
// house has one where the map says that such a building or such an office is
// there. If somebody has mapped the place of its door, that is where it is.
// Otherwise it is in the wall that has the deepest part of the house behind it
// and the most open place before it. What stands around a door is assumed.
//
// They join the shops of dist/shops.js, so that the same programs find the rooms
// behind them, cut the walls, draw them and tell about them.
import {openBefore,openRun,partsAt} from './fabric.js?v=21db25e10399'
import {interiors,kindOf} from './interiors.js?v=21db25e10399'
import {tradeProgram} from './rooms.js?v=21db25e10399'
import {inside} from './mapdata.js?v=21db25e10399'
import {covers} from './famous.js?v=21db25e10399'
import {surface} from './parts.js?v=21db25e10399'
import {lotSeed} from './architecture.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
import {around,cellAt,put} from './cells.js?v=21db25e10399'
import {polyBounds,covered} from './habitat.js?v=21db25e10399'
import {climbs} from './storeys.js?v=21db25e10399'
const {abs,min,max,hypot}=Math

// half and high: the opening. side: how much of the wall the frame around it
// takes. over: what stands over it, as for a shop, portal: a frame of stone
// that is a row of dist/fittings.js, with leaves of wood. whole: the room takes
// all parts of the building, not only the one in which the door is. low: how high
// the opening is at least, roof: what stays free above it in a house of one storey.
// Shelters over stairs are little higher than who walks down.
export const gates=Object.freeze({
 glass:{over:'canopy',half:1.7,high:3.3,side:0},
 stairs:{over:'canopy',half:1.6,high:3.2,side:0,low:2.55,roof:.12},
 hall:{over:'canopy',half:4.4,high:4.2,side:0,whole:true},
 gothic:{over:'portal',row:'gate.gothic',half:.95,high:2.75,side:.62,leaf:'oak #3f2617|4a2e1a|57351d',whole:true},
 temple:{over:'portal',row:'gate.temple',half:1,high:3.1,side:.8,leaf:'oak #4a2c18|38302a|5a3a22',whole:true},
 stone:{over:'portal',row:'gate.stone',half:.8,high:2.5,side:.42,leaf:'painted-wood #1f3a2e|16181c|5a1c1c|20324a|4a2e1a'},
 house:{over:'portal',half:.7,high:2.45,side:.16,low:2.1,leaf:'painted-wood #1f3a2e|16181c|5a1c1c|20324a|4a2e1a|6b6f68|7a3b22'},
 arch:{over:'portal',row:'gate.arch',half:.95,high:2.5,side:.45,leaf:'oak #5a3a20|3f2a1a|2f3a34'}
})
// Buildings that let people in, by the words of the map for their use, and how
// many doors one may have.
const publicUses={church:1,chapel:1,cathedral:1,basilica:1,synagogue:1,mosque:1,monastery:1,train_station:3,station:3,transportation:2,ferry_terminal:1,museum:1,library:1,government:1,public:1,civic:1,townhall:1,courthouse:1,palace:1}
export const isPublic=use=>publicUses[use]>0
// Trades that have a brass plate and share a door with the rest of the house.
const plated=/^(?:office|clinic|class|meeting|museum)$/
// Nobody walks into these.
const shut=/ambassad|embassy|consul|大使館|領事館|scotland yard|警察|police|nypd|scientology/i
// The door that goes with the room behind it, by country where they differ.
export function gateOf(q,country){
 const {front}=interiors[kindOf(q,country)]
 return gates[typeof front==='string'?front:front?.[country]??front?.else]??null
}
// The wood of the leaves of a portal.
export const leafOf=q=>q.gate?.leaf?surface(q.gate.leaf,rng(lotSeed(q.seed,0,0,545))):null
// The parts of a building that a room may take: those that stand on the ground
// and are not much lower than the one with the door.
const parts=new WeakMap()
export function partsOf(map,lot){
 if(!lot.f.of)return [lot]
 return [lot,...builtWith(map,lot).filter(q=>q!==lot&&q.eave>=max(5,.5*lot.eave))]
}
// All parts of its building that stand on the ground.
export function builtWith(map,lot){
 if(!lot.f.of)return [lot]
 let all=parts.get(map)
 if(!all)parts.set(map,all=Map.groupBy(map.lots.filter(q=>q.f.of&&q.base<1&&!q.f.open),q=>q.f.of))
 return all.get(lot.f.of)??[lot]
}
// Two steps of one house, two parts of one building, or the same one.
export const sameHouse=(a,b)=>a===b||a.house!==undefined&&a.house===b.house||a.f.of!==undefined&&a.f.of===b.f.of
// The house that a room can spread in. A laser finds steps in its roof, and inside
// nobody sees them: all belong to it that stand on the ground and are high enough for
// a storey, and those where somebody has a door.
export function stepsOf(map,lot,doors=[lot]){
 if(!lot.house)return [lot]
 const {first,many}=lot.house.f.block
 return [lot,...[lot.house,...map.lots.slice(first,first+many)].filter(q=>q!==lot&&(doors.includes(q)||q.base<1&&!q.f.open&&q.eave-q.base>=3))]
}
// How deep parts of a building are together behind a place on a wall: the mean of
// three lines.
const deep=(all,e,at,half=1.4)=>[-half,0,half].reduce((sum,k)=>{const v=min(e.l-.2,max(.2,at+k));return sum+min(30,depth(all,e.x+e.dx*v,e.z+e.dz*v,e.nx,e.nz))/3},0)
function depth(all,x,z,nx,nz){
 let d=1
 while(d<50&&all.some(q=>inside(x-nx*d,z-nz*d,q.p)))d++
 return d-1
}

// How far it is from a place on a wall through the house to its next wall.
function through(p,x,z,nx,nz){
 let far=Infinity
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const ax=p[j],az=p[j+1],dx=p[i]-ax,dz=p[i+1]-az,D=nx*dz-nz*dx
   if(abs(D)<1e-9)continue
   const t=((x-ax)*dz-(z-az)*dx)/D,k=dx*dx>dz*dz?(x-nx*t-ax)/dx:(z-nz*t-az)/dz
   if(t>.05&&k>=0&&k<=1)far=min(far,t)
 }
 return far
}

// The middle of the free place on a wall that is nearest to `at`: off the glass
// of the shops, off passages and arcades.
function between(e,run,own,at,need){
 const taken=[...own.filter(p=>(p.X!==undefined||p.gate)&&p.over!=='plate'&&p.over!=='floor').map(p=>[p.m-p.w-(p.side??0)-.1,p.m+p.w+(p.side??0)+.1]),...(e.gaps??[]).map(p=>[p[0]-.15,p[1]+.15])].sort((a,b)=>a[0]-b[0])
 let best=null,from=run[0]+.12
 for(const [a,b] of [...taken,[run[1]-.12,Infinity]]){
   if(a-from>=2*need){const m=min(a-need,max(from+need,at));if(best===null||abs(m-at)<abs(best-at))best=m}
   from=max(from,b)
 }
 return best
}
// Puts a door on a wall if there is a place for it at most so far away: its
// middle, its half width and its height go into q.
const widths=({half,leaf})=>leaf?[half,max(.68,.8*half)]:[half,max(1.3,.6*half),1.1]
function hang(q,gate,e,at,run,byEdge,most=9,wide=widths(gate)){
 const {rise,eave,base}=e.lot,{roof=.4,low=gate.leaf?2.3:2.75}=gate,own=byEdge.get(e)??[]
 const high=min(gate.high,eave-base-roof,eave-base>rise+.1?rise-.3:Infinity)
 if(high<low)return false
 for(const w of wide){
   const m=between(e,run,own.filter(p=>p!==q),at,w+gate.side)
   if(m===null||abs(m-at)>most)continue
   Object.assign(q,{gate,over:gate.over,wall:e,lot:e.lot,run,at:m,m,w,high,side:gate.side})
   if(!own.includes(q))byEdge.set(e,[...own,q])
   return true
 }
 return false
}

// Where shops take the whole wall of a house, the widest one leaves a place for its door
// at one of its ends, as the houses of a shopping street have it: as much as two flights
// of stairs beside each other need. At least 2.4 m of the shop remain. put: hangs the door there, if it can.
const GIVES=2.2
function aside({e},own,put){
 for(const q of own.filter(q=>q.X!==undefined&&!q.gate&&q.level===0&&!q.facts.whole&&!q.roofed&&q.over!=='plate'&&q.over!=='floor'&&2*q.w-GIVES>=2.4).sort((a,b)=>b.w-a.w)){
   const {m,w,X,Z}=q
   for(const side of m<e.l/2?[-1,1]:[1,-1]){
     const at=m+side*(w-GIVES/2+.02)
     q.w=w-GIVES/2;q.m=m-side*GIVES/2;q.X=X-side*e.dx*GIVES/2;q.Z=Z-side*e.dz*GIVES/2
     if(put(at))return true
     Object.assign(q,{m,w,X,Z})
   }
 }
 return false
}
// list: the shops with their walls. Turns the plates of offices into doors.
// gates: the doors that no shop of the map stands for. down: the entrances of
// the underground that begin in a house, by their number on the map.
export function gatesOf(g,map,country,list,byEdge,{row,street}){
 const out=[],entrances=(g.things?.entrance??[]).map(([x,z,f])=>({x,z,main:/main|yes/.test(f?.is??'')})),taken=new Set(),least=2*.68+.3
 const seen=q=>q.over!=='plate'&&q.over!=='floor',water=polyBounds(g.water??[]),canal=(x,z)=>covered(water,x,z,0)
 // How far one sees from there. Nobody gets in from a canal.
 const openAt=(e,at)=>[1,2.2,3.4].some(k=>canal(e.x+e.dx*at+e.nx*k,e.z+e.dz*at+e.nz*k))?0:openBefore(map,e,at),busy=(e,at)=>street(e.x+e.dx*at+e.nx*2,e.z+e.dz*at+e.nz*2)
 // Trees, lamps and hydrants that stand before a wall, or a lift behind it. A
 // door goes beside them.
 const stand=new Map(),STEP=12
 for(const kind in g.things)if(!/^(?:entrance|crossing|tactile|subway)$/.test(kind))for(const p of g.things[kind])put(stand,cellAt(p[0],p[1],STEP),p)
 const beside=(e,at)=>{
   const x=e.x+e.dx*at,z=e.z+e.dz*at,before=around(stand,x,z,STEP).filter(p=>abs(p[0]-x)<11&&abs(p[1]-z)<11).map(([X,Z])=>[(X-e.x)*e.dx+(Z-e.z)*e.dz,(X-e.x)*e.nx+(Z-e.z)*e.nz]).filter(([,o])=>o>-3&&o<3)
   return [0,1.2,-1.2,2.4,-2.4,4,-4,6,-6].map(k=>at+k).find(m=>m>1.2&&m<e.l-1.2&&before.every(([v])=>abs(v-m)>1.15))??at
 }
 // One door for a house, however many offices it has.
 for(const q of list)if(q.wall&&q.over==='plate'&&q.level===0&&plated.test(q.program.name)&&!taken.has(q.lot.house??q.lot)&&!shut.test(q.name)){
   const gate=gateOf(q,country),at=gate&&(entrancesOn(q.wall,entrances).find(v=>abs(v-q.at)<9)??beside(q.wall,q.at))
   if(gate&&openAt(q.wall,at)>=2&&deep(stepsOf(map,q.lot),q.wall,at)>=4&&hang(q,gate,q.wall,at,q.run,byEdge,4))taken.add(q.lot.house??q.lot)
 }
 const door=(kind,name,facts,x,z)=>({i:(g.shops?.length??0)+out.length,kind,name:name??'',en:facts.en,facts,x,z,program:tradeProgram(kind),level:0,half:0,wall:null})
 // A building of several parts is one building. Its largest part says where.
 const whole=new Map()
 for(const lot of map.lots){
   const {f}=lot
   if(!isPublic(f.use)||f.open||lot.base>1||lot.eave<3.4||shut.test(f.name??'')||covers(g,lot))continue
   const k=f.of?'of'+f.of:f.name?'name'+f.name:'lot'+lot.i,own=whole.get(k)
   if(!own||lot.plan.area>own.plan.area)whole.set(k,lot)
 }
 for(const lot of whole.values()){
   const {f}=lot,kind=f.use,facts={en:f.en,building:true},gate=gateOf(door(kind,f.name,facts,0,0),country)
   if(!gate||lot.plan.area<60)continue
   const all=gate.whole?partsOf(map,lot):stepsOf(map,lot)
   // Where a shop of the map is the same place it has the door.
   if(list.some(q=>q.wall&&all.includes(q.lot)&&seen(q)&&gateOf(q,country)===gate))continue
   const tries=[]
   for(const part of all)for(const e of part.edges){
     if(e.low>.6||e.l<least+2*gate.side)continue
     const known=entrancesOn(e,entrances),main=entrancesOn(e,entrances.filter(p=>p.main))
     for(const at of known.length?known:[beside(e,e.l/2)]){
       let run=row(e,at);const open=run&&openAt(e,at)
       if(!run||open<2)continue
       run=openRun(map,e,run,at)
       // A hall is wide, and right behind its door it is no niche.
       const far=deep(all,e,at,3)
       if(far<4||deep(all,e,at,.7)<4)continue
       tries.push({e,at,run,open,most:known.length?3:9,score:(main.includes(at)?50:known.length?25:0)+.5*min(open,20)+1.6*far+.4*min(e.l,12)+(busy(e,at)?6:0)})
     }
   }
   const placed=[]
   tries.sort((a,b)=>b.score-a.score)
   // As wide as it should be somewhere, before it is narrow at the best place.
   for(const wide of widths(gate))for(const {e,at,run,open,most} of tries){
     if(placed.length>=publicUses[kind])break
     const x=e.x+e.dx*at,z=e.z+e.dz*at
     if(placed.some(p=>hypot(p.x-x,p.z-z)<28))continue
     const q=door(kind,f.name,facts,x,z)
     if(hang(q,gate,e,at,run,byEdge,most,[wide])){q.open=open;q.parts=all;placed.push(q);out.push(q)}
   }
 }
 // Stairs to the underground that the map has in a house or right at its wall
 // begin inside. Behind the door is a hall with the way down.
 const down=new Set()
 for(const [n,[x,z,f]] of (g.things?.subway??[]).entries()){
   const q=door('subway_entrance',f?.name,f??{},x,z),gate=gateOf(q,country),homes=partsAt(map,x,z),tries=[]
   if(!gate)continue
   for(const e of new Set(around(map.cells,x,z,map.cell))){
     if(e.low>.6||e.l<least||e.lot.f.open||homes.length&&!homes.some(p=>sameHouse(e.lot,p)))continue
     const v=(x-e.x)*e.dx+(z-e.z)*e.dz,out=(x-e.x)*e.nx+(z-e.z)*e.nz,at=min(e.l-.9,max(.9,v)),away=hypot(out,v-at),spot=beside(e,at)
     if(away>(homes.length?5:1.6))continue
     const run=row(e,spot),open=run&&openAt(e,spot)
     // The hall needs room for the stairs.
     if(run&&open>=2&&deep(stepsOf(map,e.lot),e,spot)>=6)tries.push({e,at:spot,run:openRun(map,e,run,spot),open,score:away+(busy(e,at)?0:4)})
   }
   for(const {e,at,run,open} of tries.sort((a,b)=>a.score-b.score))if(hang(q,gate,e,at,run,byEdge)){q.open=open;out.push(q);down.add(n);break}
 }
 // The door of every other house of two floors or more, with its stairs behind it
 // (dist/storeys.js). At one end of a narrow house, as builders put it, for the rest of
 // the front is a room, and in the middle of a wide one.
 // There are thousands of houses, so what costs little is asked first, and of a long
 // wall only the part around the place.
 const have=new Set(out.map(q=>q.lot)),ROUND=8
 for(const lot of map.lots){
   if(have.has(lot)||isPublic(lot.f.use)||!climbs(lot)||covers(g,lot))continue
   const tries=[]
   for(const e of lot.edges){
     if(e.low>.6||e.l<2.6||!e.runs?.length)continue
     const known=entrances.length?entrancesOn(e,entrances):[]
     for(const at of known.length?known.slice(0,2):[e.l<11?(lot.seed&1?1.5:e.l-1.5):e.l/2]){
       const run=row(e,at)
       if(!run)continue
       const far=min(...[-.7,0,.7].map(k=>through(lot.p,e.x+e.dx*(at+k),e.z+e.dz*(at+k),e.nx,e.nz)))
       if(far<6.6)continue
       tries.push({e,at,run,known:known.length>0,score:(known.length?25:0)+min(far,14)+.4*min(e.l,12)+(busy(e,at)?14:0)})
     }
   }
   tries.sort((a,b)=>b.score-a.score)
   // The door that somebody has mapped, before another place on the same wall: that one
   // is taken by a shop, then.
   const into=({e,at,run,most},wide)=>{
     const open=openAt(e,at)
     if(open<2)return false
     const q=door('house_door','',{house:true},e.x+e.dx*at,e.z+e.dz*at)
     if(!hang(q,gates.house,e,at,openRun(map,e,[max(run[0],at-ROUND),min(run[1],at+ROUND),run[2]],at),byEdge,most,wide))return false
     q.open=open;out.push(q)
     return true
   }
   if(![...tries.filter(t=>t.known).map(t=>({...t,most:.5})),...tries.map(t=>({...t,most:ROUND}))].some(t=>into(t,[.7,.55])))
     tries.some(t=>aside(t,byEdge.get(t.e)??[],at=>into({...t,at,most:.3},[.55])))
 }
 return {gates:out,down}
}
// Where on a wall somebody has mapped a door, the main ones first.
export function entrancesOn(e,list){
 const out=[]
 for(const p of list){
   const x=p.x-e.x,z=p.z-e.z,v=x*e.dx+z*e.dz
   if(v>.6&&v<e.l-.6&&abs(x*e.nx+z*e.nz)<.9)out.push({v,main:p.main})
 }
 return out.sort((a,b)=>!!b.main-!!a.main).map(p=>p.v)
}
