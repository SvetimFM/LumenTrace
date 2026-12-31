// Rooms that one can walk into. Around the camera the fronts of a mapped city
// stop being painted: their wall opens, the front gets posts, panes and a door,
// and the room behind it is built with everything that dist/furnish.js puts
// there. Farther away the same front is one slab with a picture of a room, in
// the same places and colours (FRONT in dist/premises.js).
//
// Three steps, because a city is built in this order: chambers() chooses the
// rooms, openLots() cuts the walls that raise() draws, buildRooms() draws the rooms.
import {FRONT,DRUM,settleRooms,isOpen,outOf,within,hasDoor,sameLine,crossing} from './premises.js?v=a24778a34563'
import {isPublic,leafOf,stepsOf} from './gates.js?v=a24778a34563'
import {hallOf,windowsOf,glaze,paneArea} from './halls.js?v=a24778a34563'
import {furnish} from './furnish.js?v=a24778a34563'
import {nameOf} from './things.js?v=a24778a34563'
import {interiors,uses} from './interiors.js?v=a24778a34563'
import {THING_FORM} from './catalogue.js?v=a24778a34563'
import {drawnAt,finish,setPart,surface} from './parts.js?v=a24778a34563'
import {substances,substanceId} from './substance.js?v=a24778a34563'
import {floorAt,raiseFloor} from './pavement.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {sunlight} from './mapdata.js?v=a24778a34563'
import {survey,coarse} from './fabric.js?v=a24778a34563'
import {around,covering,cellAt,put,spread,boundsOf} from './cells.js?v=a24778a34563'
import {extents} from './solids.js?v=a24778a34563'
import {knownRooms} from './district-views.js?v=a24778a34563'
import {sides} from './passages.js?v=a24778a34563'
import {lotSeed,roofPlan} from './architecture.js?v=a24778a34563'
import {glowOf,luxPerUnit} from './practical.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {houseBehind,flatsOn,bandsOf,drawBand,drawShell,drawWell,drawStairs,drawGuard,drawShut,drawShed,drawShaft,cabinOf as cabin,hatchOf,shedOf,floorIn,leafOf as flatLeaf,THICK} from './upstairs.js?v=a24778a34563'
import {storeyAt,storeyOf} from './storeys.js?v=a24778a34563'
import {furnishRoof} from './rooftops.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
const {abs,min,max,floor,round,sin,cos,atan2,hypot,PI}=Math
const RAD=PI/180

// The camera stands in a cell so wide, rooms up to REACH from its middle are
// built, and walls up to OPENED are cut, so that no window near a front moves
// when the front changes. Within CLOSE every small thing is there.
const CELL=12,REACH=30,OPENED=66,CLOSE=9,MIDDLE=17
// A shop with a floor of so many square metres has more on its shelves than one
// can have in full at once. It is divided into smaller parts.
const LARGE=130,PART=8
// The most solids that rooms may have, the most rooms, what walls and front of
// one take. For less than BARE most rooms are not to be had.
const ROOM=6000,ROOMS=24,SHELL=70,BARE=600

// A site belongs to one cell. Test the neighbouring square only when
// the camera changes cells, keeping the same reach at diagonal corners.
// Only this eligibility test is spatial. Opening hours and known rooms
// can still change while the camera stands still.
const cellsOf=new WeakMap()
const radius=Math.ceil(REACH/CELL)+1
function nearRooms(g,i,j){
 let cells=cellsOf.get(g)
 if(!cells){
   const rows=new Map()
   function site(x,z){
     const k=round(z/CELL)
     let row=rows.get(k)
     if(!row)rows.set(k,row=new Set())
     row.add(round(x/CELL))
   }
   for(const [,x,z] of g.shops??[])site(x,z)
   for(const [x,z] of g.things?.subway??[])site(x,z)
   for(const [h,p,,,,f] of g.buildings)if(isPublic(f?.use)||h>5.2)for(let a=0;a<p.length;a+=2)site(p[a],p[a+1])
   cellsOf.set(g,cells={rows})
 }
 if(i===cells.i&&j===cells.j)return cells.near
 cells.i=i;cells.j=j
 for(let z=-radius;z<=radius;z++){
   const row=cells.rows.get(j+z)
   if(row)for(let x=-radius;x<=radius;x++)if(row.has(i+x))return cells.near=true
 }
 return cells.near=false
}
// Which rooms a view has, as a part of its key: the cell of the camera and half
// an hour of the week, or the room in which the camera is. null where no rooms
// are near. The page asks this for every frame.
export function roomCell(g,s,height){
 if(!(g?.version>=2))return null
 const [x,eye,z]=s.target
 const i=round(x/CELL),j=round(z/CELL)
 if(height>9?!indoorsHigh(g,x,z,height):!nearRooms(g,i,j))return null
 const time=(s.hour??12)+(s.time||0)/3600,day=floor(Date.parse(s.date)/864e5)+floor(time/24),hour=floor(2*(time-24*floor(time/24)))/2,weekday=((day+4)%7+7)%7,light=daylight(g,s.date,hour)
 // Whoever is in a room keeps it, also when it closes. The part of a large
 // one that is near has everything in it.
 const known=[...knownRooms(g)]
 // Above a house door the storey counts, and the flat in which one is.
 for(const r of known)if(r.up){
   const {A,B,D,floors,c0}=r.up,[u,v]=within(r,x,z)
   // On the roof one may walk to the edge.
   const roof=r.up.ring&&eye>floors.at(-1)+.9&&eye<floors.at(-1)+3&&inside(x,z,r.up.ring)
   if(!roof&&(u<A-.1||u>B+.1||v<-.1||v>D+.2)||eye<floors[0]+.4||eye>floors.at(-1)+5)continue
   const on=storeyAt(r.up,eye-1.6)
   if(!on&&(u<r.a||u>r.b||v>r.d))continue
   const flat=!on||roof||u>r.a-.05&&u<r.b+.05?-1:u<r.a?0:1,[X,Z]=outOf(r,flat<0?(r.a+r.b)/2:flat?(r.b+B)/2:(A+r.a)/2,flat<0?c0:min(c0+.6,D/2))
   return {x:X,z:Z,hour,weekday,light,room:r.i,up:{on,flat},key:['u',r.i,on,flat,hour,weekday,light].join('.')}
 }
 if(height>9)return {x:i*CELL,z:j*CELL,hour,weekday,light,high:[x,eye,z],key:['h',i,j,round(eye/2),hour,weekday,light].join('.')}
 for(const r of known){
   const [u,v]=within(r,x,z)
   if(r.above||eye>r.y+r.top+.3||eye<r.y-.5)continue
   if(u<r.a||u>r.b||v<-.1||v>r.d)continue
   const part=!interiors[r.kind]?.hall&&(r.b-r.a)*r.d>LARGE?PART:CELL
   const n=max(1,round(r.d/part)),m=max(1,round((r.b-r.a)/part)),p=min(n-1,floor(max(0,v)/r.d*n)),q=min(m-1,floor((u-r.a)/(r.b-r.a)*m)),[X,Z]=outOf(r,r.a+(r.b-r.a)*(q+.5)/m,r.d*(p+.5)/n)
   return {x:X,z:Z,hour,weekday,light,room:r.i,key:['r',r.i,q,p,hour,weekday,light].join('.')}
 }
 return {x:i*CELL,z:j*CELL,hour,weekday,light,key:['r',i,j,hour,weekday,light].join('.')}
}
// Whether a place above the street is inside of a house, for whoever comes there by
// a link before any room is known.
const houses=new WeakMap()
function indoorsHigh(g,x,z,height){
 let all=houses.get(g)
 if(!all){houses.set(g,all=new Map());for(const [h,p] of g.buildings)if(h>5.2)spread(all,...boundsOf(p),16,[h,p])}
 return (all.get(cellAt(x,z,16))??[]).some(([h,p])=>height<h+1.8&&inside(x,z,p))
}
// 1 by day, when the windows of a church glow, and 0 by night.
const days=new Map()
function daylight(g,date,hour){
 const key=[g.lat,g.lon,date,hour].join()
 if(!days.has(key)){
   if(days.size>99)days.clear()
   const sun={lat:g.lat,lon:g.lon,date,hour:hour+.25}
   sunlight(sun);days.set(key,sun.alt>-.02?1:0)
 }
 return days.get(key)
}
// The rooms that this view builds, the nearest first, and all that are near.
export function chambers(s,g,view,shops,ground){
 const cell=view.rooms
 if(!cell||!shops)return null
 const map=survey(g),settled=settleRooms(g,s.seed,map,shops),lots=new Set(),near=[],cut=new Set()
 // From behind a house nobody sees the rooms at its other side.
 const before=(q,[u,v])=>v>CELL*.75?Infinity:hypot(max(abs(u)-q.w,0),v)
 const fronts=shops.every.filter(q=>q.wall&&abs(q.X-cell.x)<=OPENED&&hypot(q.X-cell.x,q.Z-cell.z)<=OPENED)
 // Houses are divided into rooms only where one may be in them or before them.
 for(const q of fronts){
   const house=q.lot.house??q.lot
   if(hypot(q.X-cell.x,q.Z-cell.z)<REACH+16&&!lots.has(house)&&(before(q,within(q,cell.x,cell.z))<=REACH||stepsOf(map,q.lot).some(p=>hypot(p.X-cell.x,p.Z-cell.z)<p.reach+CELL+1)))lots.add(house)
 }
 // Whoever came upstairs by a link is in a house whose door nobody has seen yet.
 let up=cell.up?.on?cell.up:null
 if(cell.high){
   const [x,y,z]=cell.high
   for(const lot of new Set(fronts.map(q=>q.lot)))if(!up&&inside(x,z,lot.p))for(const room of settled.of(lot))if(room.q.facts?.house){
     const y0=levelOf(room,g,ground)
     if(y0===null)continue
     room.y=y0
     const H=houseBehind(room),[u,v]=H?within(room.q,x,z):[]
     const on=H&&storeyAt(H,y-1.6),top=on&&H.roof&&on===H.top
     if(on&&(top||u>H.A&&u<H.B&&v>0&&v<H.D)){up={on,flat:top?-1:u<H.a?0:u>H.b?1:-1};cell.room=room.q.i}
   }
 }
 for(const lot of lots)for(const room of settled.of(lot)){
   // From upstairs the rooms at the street are only their painted glass.
   if(up&&room.q.i!==cell.room)continue
   const {q}=room,at=within(q,cell.x,cell.z),[u,v]=at,out=hypot(max(room.a-u,0,u-room.b),max(-v,0,v-room.d)),far=out<CELL?out:before(q,at)
   if(far>REACH)continue
   const open=cell.room===q.i||!q.blocked&&isOpen(q,cell.hour,cell.weekday)
   near.push({room,far,open})
 }
 near.sort((a,b)=>a.far-b.far||a.room.q.i-b.room.q.i)
 // Which of them fit, before a wall is opened: each as fine as it is near, the
 // far ones coarser if that helps. What does not fit keeps its painted glass.
 // The size of a room in the picture falls with the square of its distance, and
 // so does what rooms may take while one is before none of them.
 // On a hill only those are open whose floor is as high as the street before them.
 const high=q=>g.ground?.graded&&abs(heightAt(g.ground,q.X+.6*q.nx,q.Z+.6*q.nz)-q.lot.up)>.3
 const real=new Map(),sharp=view.pixels/1024
 let left=ROOM*min(1,CLOSE/max(1,near.find(n=>n.open)?.far??0))**2
 for(const n of near){
   const {room,far,open}=n
   if(!open||real.size>=ROOMS||left<BARE||high(room.q))continue
   const y=levelOf(room,g,ground)
   if(y===null)continue
   if(room.q.facts?.house){
     // Without its stairs a house keeps its door shut, and so does one that stands on a slope.
     if(room.q.lot.up)continue
     room.y=y
     const H=houseBehind(room)
     if(!H)continue
     if(!room.standing.includes(H.under)){room.standing=[...room.standing,H.under=[H.a,H.b,H.c1-.05,H.d],...H.lift?[[H.lift.u0,H.b,H.lift.v0-.1,H.lift.v1+.1]]:[]];room.top=H.floors[1]-THICK-y}
   }
   const {items}=thingsOf(room,shops.country),own=cell.room===room.q.i
   // All of the room in which one is, or else what is near in it.
   for(const share of [1,.8,.65,.5,.35,.2,0]){
     const level=o=>{
       const [x,z]=outOf(room.q,o.u,o.v),r=hypot(x-cell.x,z-cell.z)
       return own&&share===1||r<CLOSE*sharp*share?2:own&&share||r<MIDDLE*sharp*share?1:0
     }
     const cost=items.reduce((n,o)=>n+o.o.row.cost[level(o)]+(o.cord>0?1:0),SHELL+screenCost(room)+hallCost(room,shops.country,map,share>.6))
     if(cost>left)continue
     left-=cost;n.level=level;n.fine=far<MIDDLE*sharp;n.clear=share>.6;real.set(room.q,Object.assign(room,{y}))
     break
   }
 }
 const climb=climbing(s,g,cell,up,real,near,shops,left,sharp)
 return {cell,map,shops,near,real,g,ground,cut,climb,seed:s.seed,date:s.date??'',opened:openLots(map,fronts,real,cut,climb,high)}
}
// What is built above the house doors: everywhere the stairs to the first floor, and
// where somebody is upstairs the landings above and below them and the flats of that
// storey, the nearest rooms first and as fine as the rest of the solids allows.
const LANDINGS=1,FLATS=9000
function climbing(s,g,cell,up,real,near,shops,left,sharp){
 const out=[],year=+(s.date??'2026').slice(0,4)
 for(const {room,far} of near)if(room.q.facts?.house&&(real.has(room.q)||up)){
   const H=room.y===undefined?null:houseBehind(room)
   if(!H)continue
   const own=room.q.i===cell.room,on=own&&up?up.on:0,strips=[],flats=[]
   for(let j=max(1,on-LANDINGS);j<=min(H.n-1,on+LANDINGS);j++)strips.push(j)
   if(on&&on<H.n){
     const all=flatsOn(H,on,shops.country,s.seed,year).filter(r=>r.flat>=0),dist=r=>(r.flat===up.flat?0:8)+hypot(...[0,1].map(k=>[r.q.X,r.q.Z][k]-[cell.x,cell.z][k]))
     let rest=FLATS
     for(const r of all.sort((a,b)=>dist(a)-dist(b)||a.plan.i-b.plan.i)){
       const {items}=r.things()
       for(const fine of r.flat===up.flat?[2,1,0]:[1,0]){
         const cost=items.reduce((n,o)=>n+o.o.row.cost[fine]+(o.cord>0?1:0),SHELL)
         if(cost>rest)continue
         rest-=cost;flats.push({room:r,fine});break
       }
     }
   }
   const landings=strips.map(j=>flatsOn(H,j,shops.country,s.seed,year).find(r=>r.flat<0))
   out.push({H,room,on,own,far,strips,landings,flats,roof:H.roof&&own&&strips.includes(H.n-1),bands:strips.flatMap(j=>bandsOf(H,j,j===on,s.seed))})
 }
 return out
}
// How high the floor of a room lies: level with the ground before its door, and
// never below something that the ground has there. null if one cannot get in.
function levelOf(room,g,ground){
 const {q,a,b,d,door}=room,at=(u,v)=>{const [x,z]=outOf(q,u,v);return floorAt(ground,x,z)+heightAt(g.ground,x,z)}
 // Beside a door may be the stairs of a bridge: what is paved counts before its middle.
 const [px,pz]=outOf(q,door.u,-.45),before=floorAt(ground,px,pz)+max(...[-1,0,1].map(m=>heightAt(g.ground,...outOf(q,door.u+m*door.half,-.45))))
 let high=before,low=before
 for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const y=at(a+(b-a)*i/4,.2+(d-.3)*j/4);high=max(high,y);low=min(low,heightAt(g.ground,...outOf(q,a+(b-a)*i/4,.2+(d-.3)*j/4)))}
 return high-before>.2||before-low>.6?null:max(high+.012,low+.05)
}

// Whether one of the boxes that stand for a house reaches into a room.
const blocksIn=(lot,room)=>coarse(lot).some(box=>boxIn(box,room))
const boxIn=({x,z,w,l,a},room)=>crossing(room,{x:x-sin(a)*l,z:z-cos(a)*l,dx:sin(a),dz:cos(a),l:2*l,half:w},.12)
// The walls of the houses around, with a hole for every front in them. The
// survey belongs to the map, so a view has a copy of the houses that it opens.
function openLots(map,fronts,real,cut,climb,high){
 const out=new Map(),copy=lot=>{
   let own=out.get(lot)
   if(!own)out.set(lot,own={...lot,costs:[],ways:lot.ways??[],edges:lot.edges.map(e=>({...e,gaps:e.gaps?.slice()??[]})),sides:lot.ways?sides(lot).slice():[]})
   return own
 }
 for(const q of fronts){
   if(!hasDoor(q)||q.roofed&&!real.has(q)||high(q))continue
   cut.add(q)
   const lot=copy(q.lot),top=lot.base+lot.rise
   if(q.roofed){
     // In an arcade it stands in the wall behind the piers.
     lot.sides=lot.sides.flatMap(side=>{
       const [x,z,l,dx,dz,high]=side,u=(q.X-x)*dx+(q.Z-z)*dz,v=(q.X-x)*dz-(q.Z-z)*dx
       if(abs(dx*q.nx+dz*q.nz)>.2||abs(v)>.35||abs(u)>l+q.w)return [side]
       real.get(q).lintel=max(real.get(q).lintel??0,high)
       return [[-l,u-q.w],[u+q.w,l]].filter(([a,b])=>b-a>.05).map(([a,b])=>[x+dx*(a+b)/2,z+dz*(a+b)/2,(b-a)/2,dx,dz,high])
     })
     continue
   }
   const gaps=lot.edges[q.lot.edges.indexOf(q.wall)].gaps
   // Up to the next floor, so that the windows above stay where they are. A
   // front that is lower has a piece of wall above it.
   if(q.high<top-.03)gaps.push([q.m-q.w,q.m+q.w,q.high,0],[q.m+q.w,q.m+q.w,top,0])
   else gaps.push([q.m-q.w,q.m+q.w,top,0])
   for(const e of around(map.cells,q.X,q.Z,map.cell))if(e!==q.wall&&e.low<q.high&&sameLine(q,e)){
     const m=(q.X-e.x)*e.dx+(q.Z-e.z)*e.dz,from=max(0,m-q.w),to=min(e.l,m+q.w)
     copy(e.lot).edges[e.lot.edges.indexOf(e)].gaps.push([from,to,q.high,0])
   }
 }
 for(const {q,through,y,top} of real.values())if(cut.has(q))for(const [part,i,from,to] of through)copy(part).edges[i].gaps.push([from,to,y+top+.05-part.up,0])
 for(const {H,bands,strips,roof} of climb)if(bands.length||roof){
   const lot=copy(H.lot)
   // The highest rooms end below the deck of the roof, where the stairs come out.
   if(H.deck!==null&&strips.includes(H.n-1))lot.level=H.deck
   if(roof){
     const {u0,u1,v0,v1}=shedOf(H)
     lot.hatch=hatchOf(H)
     lot.things=lot.things?.filter(([x,z,w,l])=>{const [u,v]=within(H.q,x,z),r=hypot(w,l);return u<u0-r||u>u1+r||v<v0-r-1||v>v1+r})
   }
   lot.exact=lot.banded=true
   for(const b of bands)(lot.edges[b.i].bands??=[]).push(b)
 }
 // A house that stands for itself as a box would reach into the room next door.
 // Its copy gets its true walls and its true roof. No box stands for several steps of
 // a house whose own would reach that far.
 out.apart=new Set(climb.map(({H})=>H.lot.house).filter(Boolean))
 const houses=map.houses??=[...new Set(map.lots.map(lot=>lot.house))].filter(Boolean)
 for(const room of real.values()){
   const {q,a,b,d}=room,[x,z]=outOf(q,(a+b)/2,d/2),r=hypot(b-a,d)/2
   for(const house of houses){
     const {block}=house.f,box=block.plan??=roofPlan(block.p)
     if(hypot(box.x-x,box.z-z)<r+hypot(box.w,box.l)&&boxIn(box,room))out.apart.add(house)
   }
   for(const lot of map.lots)if(hypot(lot.X-x,lot.Z-z)<r+lot.reach&&lot!==q.lot&&lot.base+lot.up<room.y+room.top&&blocksIn(lot,room))copy(lot).exact=true
 }
 for(const lot of out.values())for(const e of lot.edges){e.gaps.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);if(!e.gaps.length)e.gaps=null}
 return out
}

// A twig, a saddle or a bracket that reaches through the wall of an open room.
// Behind a closed front nobody saw it. Walls, roofs and the ground stay. A bunch of
// leaves is as large as a car. Unless its middle is in the room it moves outside, or
// the crown before the window would have a hole.
const SMALL=1.3,DEEP=.3,BUNCH=4,leaves=p=>p[3]===9&&p[10]>=120&&p[10]<125
export function clearRooms(A,{real,climb}){
 const rooms=[...real.values(),...climb.flatMap(c=>[...c.landings,...c.flats.map(f=>f.room)])]
 if(!rooms.length)return
 const cells=new Map(),size=16
 for(const room of rooms){
   const {q,a,b,d}=room,at=[[a,0],[b,0],[a,d],[b,d]].map(([u,v])=>outOf(q,u,v)),x=at.map(p=>p[0]),z=at.map(p=>p[1])
   for(const k of covering(min(...x)-BUNCH,min(...z)-BUNCH,max(...x)+BUNCH,max(...z)+BUNCH,size))put(cells,k,room)
 }
 // How far it reaches into a room from each side: from the left and the right, through
 // the front and through the back. null: not at all.
 const into=({q,a,b,d,y,top},p)=>{
   const type=p[3],[u,v]=within(q,p[0],p[2]),[w,h,l]=extents(p),sine=abs(p[14]),cosine=abs(p[15])||1,long=cosine*l+sine*h,high=cosine*h+sine*l
   const far=(x,z)=>type===9?hypot((x*p[7]-z*p[8])*w,(x*p[8]+z*p[7])*long):abs(x*p[7]-z*p[8])*w+abs(x*p[8]+z*p[7])*long
   const U=far(-q.nz,q.nx),V=far(q.nx,q.nz),all=[u+U-a-.03,b-.03-u+U,v+V-DEEP,d-.03-v+V]
   return all.every(r=>r>0)&&p[1]+high>y+.03&&p[1]-high<y+top-.03?{all,U,V}:null
 }
 let n=0
 for(let p of A){
   let stays=true
   if(p[3]>6&&p[3]!==21&&p[3]!==26&&max(p[4],p[5],p[6])<(leaves(p)?BUNCH:SMALL))for(const room of cells.get(cellAt(p[0],p[2],size))??[]){
     const r=into(room,p)
     if(!r)continue
     const least=min(...r.all),side=r.all.indexOf(least)
     if(!leaves(p)||least>.9*(side<2?r.U:r.V)){stays=false;break}
     const {nx,nz}=room.q,way=[[nz,-nx],[-nz,nx],[nx,nz],[-nx,-nz]][side]
     p=Object.assign(p.slice(),{instance:p.instance});p[0]+=way[0]*least;p[2]+=way[1]*least
   }
   if(stays)A[n++]=p
 }
 A.length=n
}

const frame={uk:'painted-wood',fr:'painted-wood',it:'painted-wood',us:'aluminium',jp:'aluminium','':'aluminium'}
const PANE=[0,96],SLAB=967
// Whoever goes up starts on the right, as wide as a person with a bag.
const toStairs=({a,b,d})=>{const u=a+.75*(b-a);return [u-.4,u+.42,0,d]}
// The things of a room do not depend on the view. They are laid out once.
const laid=new WeakMap()
export const thingsOf=(room,country)=>{
 let all=laid.get(room)
 if(!all){
   const {q,a,b,d,top,door,kind}=room,hall=hallOf(room)
   laid.set(room,all=furnish({a,b,d,top,door,seed:q.seed,country,posts:[...hall?.posts??[],...room.standing??[]],clear:kind.use==='staircase'?[toStairs(room)]:[],middle:hall?.middle},kind.plan))
   all.hall=hall
   for(const [i,o] of all.items.entries())o.address=lotSeed(q.seed,i,0,561)
 }
 return all
}
// The solids of a hall and of its windows.
function hallCost(room,country,map,fine){
 const {hall}=thingsOf(room,country)
 if(!hall)return 0
 hall.windows??=room.kind.hall.glass?windowsOf(room,hall,map,(x,z)=>within(room.q,x,z)):[]
 return hall.solids.length+hall.windows.length*(fine?85:28)
}

// The lamps that light a room: a few of those that hang there, one for each
// part of the floor. Together they give a table the light that its use asks
// for. It comes straight from them and by way of floor, walls and ceiling,
// which send it to and fro: a flux in a room of the area A with the mean
// reflectance p adds p/(1-p)/A of itself everywhere (Sumpner 1892), in each
// colour for itself. The kernels are told that light, for they follow one
// bounce only (openShare in optics/street.h). What stands before the walls is
// darker than they are, so a furnished room has SHARE of the reflectance of a
// bare one. OUTDOORS is what a table gets from outside for a whole sky, by night
// and by day, in lux, and SIGNS what the glow of a street at night adds, twice
// through the glass. All are measured with a white plate at the height of a table
// (tests/room-light.mjs). Of the light that is asked for the lamps give at
// least LEAST, or else the colour of the lamps would be lost. By day they are
// turned down to DIM as far as daylight serves, and a restaurant that dims them
// in the evening has them up to MOST times as bright at noon.
const TABLE=.8,SHARE=.55,OUTDOORS=[56,325],SIGNS=49,LEAST=.35,DIM=.1,MOST=4
// The film is balanced for WHITE. An eye gets used to the colour of a light as it
// does to its level, so a room is shown half way between its lamps and that.
const WHITE=5400,seen=kelvin=>2/(1/kelvin+1/WHITE)
// How much of the open sky there is behind the front of a room: about as much as
// it has glass for every square metre of its walls, floor and ceiling.
// A privacy screen leaves glass above and below eye level. Doors stay
// clear. Deduct the covered area when sizing the lamps, including at night.
const screenCost=room=>room.kind?.privacy?3*room.bays.length:0
function skyIn({q,a,b,d,top,glass,bright,kind,bays}){
 if(bright!=null)return bright
 if(q.over==='portal')return .12
 let area=2*q.w*max(0,glass-FRONT.sill)
 if(kind.privacy){
   const [low,high]=kind.privacy,span=max(0,min(glass,high)-max(FRONT.sill,low))
   for(const p of bays)if(!p.door)area-=span*max(0,p.wide-.16)
 }
 return min(.6,.08+1.28*max(0,area)/(2*(b-a)*d+2*top*(b-a+d)))
}
// A few lamps of the list stand for all that hang there. Where they are bare,
// they would burn a spot into the ceiling above each of the few, and one of a
// row of spotlights would throw the shadow of its own housing on the wall. So
// their light comes from a point EDGE above the ceiling. A shadow ends at the
// edge of the ball about it, which reaches below: nothing within WIDE of the
// point is in its way. No wall may be within it either. A lamp at its own place
// hangs in a shade: it shines SHADE metres aside for each metre down. A bare one
// has none, also where it hangs too low to be moved, as in a church with a low roof.
const EDGE=.015,WIDE=.75,SHADE=2
const reflects=([k,theme])=>k<1?substances[theme-200].rgb.map(v=>v*(.85+.3*k)):[65536,256,1].map(n=>(floor((k-1)/n)%256/255)**2)
const lightness=([r,g,b])=>.2126*r+.7152*g+.0722*b
// A path that meets the glass of a lamp sees it shine. For the lamps in the list
// the kernels leave that out of what they have already counted, for tubes and
// for lamps that are not in it they do not. In units of the list. Of pieces about
// one middle the largest counts, of a flat one the side that does not lie against
// its housing. GLASS is what comes down to a table, measured in thirty rooms: a
// good deal from a panel in the ceiling, less from a tube that shines to all
// sides, and little from bulbs, which their shades hide.
const SHINES={8:[5.9],13:[8.1,2.58,2.3]},GLASS={bulb:.16,tube:.27,panel:.6},glasses=new WeakMap()
function glassOf(row,listed){
 if(!glasses.has(row)){
   const sums={8:new Map(),13:new Map()}
   for(const {type,shape,level,tint=0,u,y,v,w,h,l,times,share} of row.solids)if((shape==='glow'||shape==='tube')&&level>=0){
     const [a,b]=[w,h,l].sort((p,q)=>p-q),flat=a<b/4,at=[u,y,v].map(n=>round(n*100)).join(),sum=sums[type]
     sum.set(at,max(sum.get(at)??0,8*(w*h+w*l+h*l)*(flat?.5:1)*times*share*(type===8?GLASS.bulb*SHINES[8][0]:(flat?GLASS.panel:GLASS.tube)*SHINES[13][tint])))
   }
   glasses.set(row,[8,13].map(type=>[...sums[type].values()].reduce((n,v)=>n+v,0)))
 }
 const [warm,white]=glasses.get(row)
 return (listed?0:warm)+white
}
function lampsOf(room,{hung:hanging,hall,reached},most,first){
 const {a,b,d,top,kind,q}=room,front=.17,area=(b-a)*(d-front),want=max(1,min(most,round(area/14))),hung=hanging.filter(o=>o.o.row.light)
 // As many as there may be, each with a part of the floor that is about square.
 let nx=1,nv=1
 for(let i=1;i<=want;i++){
   const j=floor(want/i),off=abs(Math.log((b-a)/i/(d-front)*j)),now=abs(Math.log((b-a)/nx/(d-front)*nv))
   if(i*j>nx*nv+.2*want||i*j>nx*nv-.2*want&&off<now){nx=i;nv=j}
 }
 const list=[],many=hung.length>nx*nv,near=max(3,.6*hypot((b-a)/nx,(d-front)/nv)),r=min(WIDE,(b-a)/2-.05,(d-front)/2-.05)
 const above=(u,v)=>({u:min(max(u,a+r+.05),b-r-.05),v:min(max(v,front+r+.05),d-r-.05),y:top+EDGE,r})
 for(let j=0;j<nv;j++)for(let i=0;i<nx;i++){
   const u=a+(b-a)*(i+.5)/nx,v=front+(d-front)*(j+.5)/nv
   let best=null
   for(const o of hung)if(!list.some(p=>p.o===o)&&(!best||hypot(o.u-u,o.v-v)<hypot(best.u-u,best.v-v)))best=o
   if(best&&hypot(best.u-u,best.v-v)<near){
     const {light:[lu,ly,lv,own],bare}=best.o.row,c=cos(best.turn*RAD),e=sin(best.turn*RAD),U=best.u+lu*c+lv*e,V=best.v-lu*e+lv*c,y=best.y+ly
     list.push({o:best,...bare&&top-y<1.3?above(many?u:U,many?v:V):{u:U,v:V,y,r:own}})
   }else if(!hung.length)list.push(above(u,v))
 }
 // Of the whole floor what one can walk on counts: a lamp often hangs over an aisle.
 let sum=0,n=0
 const spread=[...Array(144).keys()].map(k=>[a+(b-a)*(k%12+.5)/12,front+(d-front)*(floor(k/12)+.5)/12]),free=spread.filter(([u,v])=>reached(u,v))
 for(const [u,v] of free.length>9?free:spread){
   for(const p of list){const h=p.y-TABLE,off=(p.u-u)**2+(p.v-v)**2,l2=off+h*h;if(h>0&&(p.y>top||p.o?.o.row.bare||off<(SHADE*h)**2))sum+=8*p.r*p.r*h/Math.sqrt(l2)/(l2+p.r*p.r)}
   n++
 }
 const random=rng(lotSeed(q.seed,0,0,544)),[ground,sides,over]=[kind.floor,kind.walls,kind.ceil].map(look=>reflects(surface(look,random)))
 const wall=2*top*(b-a+d-front),all=2*area+wall,p=[0,1,2].map(k=>SHARE*(area*(ground[k]+over[k])+wall*sides[k])/all)
 const listed=new Set(list.map(p=>p.o)),evenly=luxPerUnit/(1-lightness(p))/all,glass=evenly*hanging.reduce((n,o)=>n+glassOf(o.o.row,listed.has(o)),0)
 const panes=hall?.windows?.length?evenly*GLASS.tube*SHINES[13][0]*paneArea(kind.hall,hall.windows):0
 const sky=skyIn(room),{lux,day=lux}=uses[kind.use],given=max(lux-(OUTDOORS[0]+SIGNS*sky)*sky-glass,LEAST*lux-glass,lux/5),glow=glowOf(seen(kind.kelvin))
 const flux=list.reduce((n,p)=>n+32*PI*p.r*p.r*(p.y>top?.5*(1-EDGE/p.r):1),0),again=glow.map((g,k)=>g*flux*p[k]/(1-p[k])/all)
 const power=given/luxPerUnit/max(1e-6,sum/n+lightness(again)),noon=min(MOST,max(DIM,(day-OUTDOORS[1]*sky-glass-panes)/given))
 return {sky,fill:[...again.map(g=>g*power),noon],lamps:list.map(({o,u,v,y,r},i)=>{const [x,z]=outOf(q,u,v);return {o,lamp:[x,room.y+y,z,-6-(first+i)/64,r,...glow.map(k=>k*power),noon]}})}
}

// Draw them into A and say where they are.
export function buildRooms(A,box,plan,stats){
 const {cell,real,near,g,ground,climb,shops:{country}}=plan,rooms=[],spots=[],indoors=[],said=stats.rooms={near:near.length,built:0,things:0,solids:0}
 const start=A.length
 for(const {room,far,level,fine,clear} of near){
   const {q}=room;let light=null
   if(real.has(q)){
     const all=thingsOf(room,country)
     light=lampsOf(room,all,(cell.room===q.i||far<CLOSE?4:far<MIDDLE?2:1)*(all.hall?2:1),indoors.length)
     indoors.push(...light.lamps.map(p=>p.lamp))
     // A house on a hill counts its heights from its own floor.
     const up=q.lot.up,own={...room,y:room.y-up},put=up?(A,x,y,...rest)=>box(A,x,y+up,...rest):box,listed=A.loose?.length
     drawRoom(A,put,own,all,level,fine,country,new Map(light.lamps.map(p=>[p.o,p.lamp[3]])))
     if(all.hall)drawHall(A,put,own,all.hall,clear,cell.light)
     if(up)for(let i=listed;i<A.loose?.length;i++)A.loose[i].y+=up
     // Whoever walks in stands on its floor, as on the pavement before it.
     {
       const {a,b,d,y}=room,[x,z]=outOf(q,(a+b)/2,(d-.15)/2)
       raiseFloor(ground,x,z,(b-a)/2,(d+.15)/2,cos(q.yaw),sin(q.yaw),y-heightAt(g.ground,x,z))
     }
     said.built++;said.things+=all.items.length
     for(const p of all.spots){
       const [x,z]=outOf(q,p.u,p.v)
       spots.push({x,y:room.y+p.y,z,yaw:q.yaw+p.turn*RAD,act:p.act,kind:p.kind,key:lotSeed(p.seed,p.i,0,562),room:q.i})
     }
   }
   const {a,b,d,door,top}=room
   rooms.push({i:q.i,seed:q.seed,X:q.X,Z:q.Z,nx:q.nx,nz:q.nz,yaw:q.yaw,w:q.w,a,b,d,top,y:room.y??0,kind:q.interior,door:{u:door.u,half:door.half,tall:door.tall},way:room.way,iron:room.iron,leaf:leafOf(q),far,open:real.has(q),sky:light?.sky,fill:light?.fill,opening:[room.kind.hall?.glass?0:q.w,room.glass],up:planOf(climb,room)})
 }
 for(const c of climb)buildHouse(A,box,plan,c,{rooms,spots,indoors,said})
 said.solids=A.length-start
 return {rooms,spots,indoors}
}

// What the page has to know of a house to say on which storey somebody is.
const planOf=(climb,room)=>{const H=climb.find(c=>c.room===room)?.H;return H&&{A:H.A,B:H.B,D:H.D,c0:H.c0,n:H.n,lift:H.lift,floors:H.floors,ring:H.roof?H.lot.p:null,flats:[-1,1].filter((_,i)=>storeyOf(H,1).some(r=>r.flat===i&&r.use==='hall'))}}
// The stairs, the landings and the flats of one house.
function buildHouse(A,box,{g,ground,cell,seed,date,shops:{country}},{H,room,on,own,far,strips,landings,flats,bands,roof},{rooms,spots,indoors,said}){
 const fine=own||far<CLOSE,land=g.ground
 for(let j=max(0,(strips[0]??1)-1);j<=strips.at(-1)&&j<H.top;j++)if(own||!j)drawStairs(A,box,H,j,ground,land,fine)
 for(const b of bands)drawBand(A,box,b,b.j===on)
 if(H.lift)for(const j of [0,...strips])if(own||!j)drawShaft(A,box,H,j)
 if(roof){
   const {x,z,dx,dz,l,half}=hatchOf(H),{p}=H.lot
   drawShed(A,box,H,fine)
   drawThings(A,box,{q:room.q,y:H.deck,top:9},{items:furnishRoof(A,box,H,shedOf(H),country,/-0[5-9]-/.test(date))},()=>on>=H.n-1?2:0,new Map())
   ground.fields.push({p,b:boundsOf(p),top:H.deck-heightAt(land,x,z),cuts:[x,z,dx,dz,l,half]})
 }
 for(const room of [...landings,...flats.map(f=>f.room)]){
   const flat=flats.find(f=>f.room===room),level=flat?flat.fine:own?(room.storey===on?2:1):0,{q}=room
   const all=flat?room.things():thingsOf(room,country)
   // Its floor and walls are those of the people who live there.
   if(all.look)room.kind=all.look
   const light=lampsOf(room,all,flat?2:own?2:1,indoors.length)
   drawShell(A,box,room,fine&&(flat?level>0:room.storey===on))
   floorIn(H,room.plan,room.y,ground,land)
   const lit=new Map(light.lamps.map(p=>[p.o,p.lamp[3]]))
   drawThings(A,box,room,all,()=>level,lit)
   indoors.push(...light.lamps.map(p=>p.lamp))
   if(!flat){
     // Its doors are shut where the flat behind them is not built.
     for(const h of room.plan.holes)if(h.way&&!flats.some(f=>f.room.plan.use==='hall'&&f.room.storey===room.storey&&(f.room.plan.door.side==='left')===(h.side==='right')))drawShut(A,box,H,h,room.y,lotSeed(q.seed,h.side==='left'?0:1,0,1205))
     if(room.storey===H.top)drawGuard(A,box,H,room.storey)
   }else for(const p of all.spots){
     // Nobody lingers in a doorway, where whoever comes in would look into their face.
     if(hypot(p.u-room.door.u,p.v-.4)<1)continue
     const [x,z]=outOf(q,p.u,p.v)
     spots.push({x,y:room.y+p.y,z,yaw:q.yaw+p.turn*RAD,act:p.act,kind:p.kind,key:lotSeed(p.seed,p.i,0,562),room:q.i})
   }
   said.things+=all.items.length
   const entry=flat&&room.plan.use==='hall'
   rooms.push({i:q.i,seed:q.seed,X:q.X,Z:q.Z,nx:q.nx,nz:q.nz,yaw:q.yaw,w:q.w,a:room.a,b:room.b,d:room.d,top:room.top,y:room.y,kind:room.name,door:{u:room.door.u,half:room.door.half,tall:room.door.tall},way:entry?'hinge':'none',iron:0x26292b,leaf:entry?flatLeaf(lotSeed(landings.find(l=>l.storey===room.storey).q.seed,room.plan.door.side==='right'?0:1,0,1205)):null,far,open:true,above:true,sky:light.sky,fill:light.fill,opening:[0,0]})
 }
}
function drawRoom(A,box,room,all,levelAt,fine,country,lit){
 const {q,kind,a,b,d,top,y,bays,door}=room,{X,Z,nx,nz,yaw,w,high}=q,random=rng(lotSeed(q.seed,0,0,544))
 const first=A.length,C=cos(yaw),D=sin(yaw)
 // u to the right of whoever comes in, o out of the wall, as in fitShops().
 const put=(u,Y,o,W,H,L,type,...rest)=>box(A,X-nz*u+nx*o,Y,Z+nx*u+nz*o,type,W,H,L,yaw,...rest)
 const from=(u0,u1,y0,y1,o0,o1,cover,code=0)=>{if(u1-u0>.004&&y1-y0>.004&&o1-o0>.0005)put((u0+u1)/2,(y0+y1)/2,(o0+o1)/2,(u1-u0)/2,(y1-y0)/2,(o1-o0)/2,7,...cover,code)}
 const {face,sill,corner}=FRONT,{glass}=room,storey=room.lot.base+room.lot.rise,upper=room.lintel??storey

 // The shell. All measured from the floor.
 const floorCover=surface(kind.floor,random),wallCover=surface(kind.walls,random),ceilingCover=surface(kind.ceil,random),dado=kind.dado?.split(' '),dadoCover=dado&&surface(dado.slice(1).join(' '),random)
 const back=-d,line=-.17,t=.05,Y=y+top
 from(a-t,b+t,y-.1,y,back-t,-.12,floorCover)
 // Over the stairs of a house there is none.
 const open=room.house&&room.house.c1
 const shaft=room.house?.lift
 if(shaft){
   from(a-t,b+t,Y,Y+.05,-shaft.v0,line+.045,ceilingCover,SLAB);from(shaft.u1,b+t,Y,Y+.05,-shaft.v1,-shaft.v0,ceilingCover,SLAB)
   from(a-t,b+t,Y,Y+.05,open?-open:back-t,-shaft.v1,ceilingCover,SLAB)
 }else from(a-t,b+t,Y,Y+.05,open?-open:back-t,line+.045,ceilingCover,SLAB)
 if(open)drawWell(A,box,room.house,Y,kind,q.seed)
 from(a-t,a,y,Y,back-t,line+.045,wallCover)
 from(b,b+t,y,Y,back-t,line+.045,wallCover)
 from(a,b,y,Y,back-t,back,wallCover)
 // Beside and above the front, up to the ceiling.
 from(a,-w+.02,y,min(Y,glass),line,line+.045,wallCover)
 from(w-.02,b,y,min(Y,glass),line,line+.045,wallCover)
 from(a,b,glass,Y,line-.012,line+.045,wallCover)
 const band=dado?+dado[0]:.09,cover=dadoCover??finish(substanceId('painted-wood'),0xe4e0d6),proud=dado?.018:.014
 if(fine||dado){
   from(a,a+proud,y,y+band,back,line,cover)
   from(b-proud,b,y,y+band,back,line,cover)
   from(a+proud,b-proud,y,y+band,back,back+proud,cover)
   from(a+proud,-w+.02,y,y+band,line-proud,line,cover)
   from(w-.02,b-proud,y,y+band,line-proud,line,cover)
 }

 // The front in the line of the wall: posts, header, stall risers and panes. A
 // portal is an opening lined with stone, its frame is drawn with the house.
 if(q.over==='portal'){
   const stone=finish(substanceId('limestone'),null,.5)
   from(-w-.03,-w+.02,0,high,line,.1,stone)
   from(w-.02,w+.03,0,high,line,.1,stone)
   from(-w-.03,w+.03,high-.02,high+.03,line,.1,stone)
   from(-w,w,0,y+.004,line-.02,.12,finish(substanceId('granite-grey'),null,.4))
 }else{
   const paint=finish(substanceId(frame[country]??'aluminium'),q.paint),iron=finish(substanceId('aluminium'),room.iron)
   from(-w-.02,-w+corner,0,high,line,face,paint)
   from(w-corner,w+.02,0,high,line,face,paint)
   from(-w+corner,w-corner,glass,min(high,upper),line,.05,paint)
   from(-w-.02,w+.02,glass,high,.05,face,paint)
   for(const [i,p] of bays.entries()){
     const u0=p.u-p.wide/2,u1=p.u+p.wide/2
     if(!i)from(u1-.08,u1+.08,0,high-.5,.05,face+.06,paint)
     from(u0-.08,u0+.08,0,high-.5,line,face+.06,paint)
     if(p!==door&&p.door){
       // One more door, always shut.
       from(p.u-p.half,p.u+p.half,0,.1,-.1,-.06,iron)
       from(p.u-p.half,p.u+p.half,.1,p.tall,-.087,-.083,PANE)
       from(p.u-p.half,p.u+p.half,p.tall-.09,p.tall,-.11,-.06,iron)
       for(const k of [-1,0,1])from(p.u+k*p.half-.045,p.u+k*p.half+.045,0,p.tall,-.11,-.06,iron)
     }
     if(p.door){
       from(u0+.08,p.u-p.half,0,glass,line,face,paint)
       from(p.u+p.half,u1-.08,0,glass,line,face,paint)
       // The board above the leaves reaches down to them.
       from(p.u-p.half,p.u+p.half,p.tall,glass,-.11,face,paint)
       from(p.u-p.half,p.u+p.half,0,y+.004,line-.02,face+.03,finish(substanceId('granite-grey'),null,.4))
       continue
     }
     from(u0+.08,u1-.08,0,sill,line,face,paint)
     from(u0+.08,u1-.08,sill,glass,.063,.067,PANE)
     if(kind.privacy){
       const [low,high]=kind.privacy,l=max(sill,low),h=min(high,glass)
       from(u0+.08,u1-.08,l,h,.017,.021,finish(substanceId('linen'),0xe2d4bd))
       if(fine)for(const v of [l,h])from(u0+.08,u1-.08,v-.013,v+.013,.005,.032,cover)
     }
     if(fine){
       const f=.05
       from(u0+.08,u1-.08,sill,sill+f,.045,.085,iron)
       from(u0+.08,u1-.08,glass-f,glass,.045,.085,iron)
       from(u0+.08,u0+.08+f,sill+f,glass-f,.045,.085,iron)
       from(u1-.08-f,u1-.08,sill+f,glass-f,.045,.085,iron)
       // The board behind the pane.
       from(u0+.08,u1-.08,sill-.002,sill+.022,line-.03,.045,cover)
     }
   }
   if(room.way==='revolve')drum(A,box,q,y,door,iron)
 }
 for(let i=first;i<A.length;i++)A[i].instance=q.seed
 // The wall above a low front is a part of the house.
 if(upper>high+.02){from(-w-.02,w+.02,high,upper,-.1,.1,finish(room.lot.f.material,room.lot.f.colour,.5));A.at(-1).instance=room.lot.seed}

 drawThings(A,box,room,all,levelAt,lit)
}
// Its things. What hangs has a cord up to the ceiling.
function drawThings(A,box,room,all,levelAt,lit){
 const {q:{X,Z,yaw},y,top}=room,C=cos(yaw),D=sin(yaw),lamps=[]
 for(const o of all.items){
   const level=levelAt(o),n=A.length,[x,z]=[X+C*o.u+D*o.v,Z-D*o.u+C*o.v],at={x,y:y+o.y,z,yaw:yaw+o.turn*RAD,su:o.su,seed:o.seed,tint:rng(o.seed)()}
   for(const p of o.o.row.solids)if(drawnAt(p,level))setPart(A,box,p,at,o.f,lamps)
   if(o.cord>.02&&level)box(A,x,y+top-o.cord/2,z,7,.004,o.cord/2,.004,0,...finish(substanceId('rubber'),0x1a1a1a))
   // Glass that belongs to one of the lamps in the list is not counted twice.
   for(let i=n;i<A.length;i++){A[i].instance=o.address;if(A[i][3]===8&&lit.has(o))A[i][11]=lit.get(o)}
   if(A.length>n)A.loose?.push({id:o.address,row:nameOf(o.o.row),x,y:y+o.y,z,yaw:at.yaw,level,seed:o.seed,room:true,su:o.su,hung:o.cord>.02,colour:o.f?.colour,material:o.f?.material})
 }
}

// Columns, vaults and windows of a large room (dist/halls.js). Its looks are the
// words of its row: trim and column, or else limestone, and what the room has.
const NIGHT=[0x2a0c0e,0x0c2226,0x2a180a,0x260a18,0x0c1230,0x0a241c,0x262016]
function drawHall(A,box,room,hall,fine,day){
 const {q,kind,y}=room,random=rng(lotSeed(q.seed,0,0,546)),own=kind.hall,walls=rng(lotSeed(q.seed,0,0,544))
 surface(kind.floor,walls)
 const looks={walls:surface(kind.walls,walls),ceil:surface(kind.ceil,walls),trim:surface(own.trim??'limestone ~.5',random),column:surface(own.column??own.trim??'limestone ~.55',random),beam:surface(own.beam??'oak #4a3020',random),lead:finish(substanceId('cast-iron'),0x15171a)}
 const glass=hall.windows.length?glaze(room,hall,hall.windows,q.seed,fine,day):[],first=A.length
 for(const [u,Y,v,type,W,H,L,turn,lean,look,code=0] of [...hall.solids,...glass]){
   const [x,z]=outOf(q,u,v),cover=looks[look]??(look==='night'?finish(substanceId('glass-tinted'),NIGHT[code]):type===6?[.8,code]:type===8?[.2,0]:[0,0])
   box(A,x,y+Y,z,type,W,H,L,q.yaw+turn*RAD,...cover,look==='night'||type===8||type===13?0:type===6?1:code)
   if(lean){const o=A.at(-1);o[14]=sin(lean);o[15]=cos(lean)}
 }
 for(let i=first;i<A.length;i++)A[i].instance=q.seed
}

// What stands still of a revolving door: a wall of bent glass on both sides, its
// lid and the post in the middle, all inside the opening of the front.
function drum(A,box,q,y,{u,tall},iron){
 const high=min(tall,2.5),mid=y+high/2,H=high/2
 const put=(U,Y,V,type,W,H,L,turn,...rest)=>{const [x,z]=outOf(q,U,V);box(A,x,Y,z,type,W,H,L,q.yaw+turn,...rest)}
 // Half of a quarter circle to each side, so that there is an opening in front
 // and one at the back. Straight panes, one for every 25 degrees.
 for(const side of [-1,1])for(const t of [-25*RAD,0,25*RAD]){
   const along=atan2(-cos(t),-side*sin(t)),end=t*1.5
   put(u+side*DRUM*cos(t),mid,DRUM+DRUM*sin(t),7,DRUM*Math.tan(12.5*RAD),H,.005,along,...PANE)
   if(t)put(u+side*DRUM*cos(end),mid,DRUM+DRUM*sin(end),7,.02,H,.03,atan2(-cos(end),-side*sin(end)),...iron)
 }
 put(u,y+high+.06,DRUM,22,DRUM+.04,.06,DRUM+.04,0,...iron)
 put(u,y+.006,DRUM,22,DRUM-.02,.006,DRUM-.02,0,...finish(substanceId('rubber'),0x2a2b2c))
 put(u,mid,DRUM,22,.035,H,.035,0,...iron)
}

// The leaves of a door. They open for whoever comes near, so they stand in the
// tree of what moves. slide: apart, behind what is beside them. hinge: inward,
// one leaf up to 1.15 m. open: all day long, as in front of a market. revolve:
// four wings that turn with whoever walks around their post.
const OPEN=2.7,SHUT=4.4,LEAF=.045
// The cabin of its lift, for whoever stands near: a thing that moves, as a door is one.
export function cabinOf(r,eye){
 const solids=cabin(r,eye)
 if(!solids)return null
 const {u0,u1,v0,v1}=r.up.lift,[x,z]=outOf(r,(u0+u1)/2,(v0+v1)/2)
 return {form:THING_FORM,x,y:solids[0][1]+1.1,z,angle:0,r:1.1,solids}
}
export function doorOf(r,[ex,ey,ez]){
 const {X,Z,nx,nz,yaw,y,way,door:{u,half,tall}}=r,at=outOf(r,u,0),far=hypot(ex-at[0],ez-at[1])
 if(far>34||way==='none')return null
 // From another floor nobody opens it.
 const near=abs(ey-1.6-y)>1.4?0:min(1,max(0,(SHUT-far)/(SHUT-OPEN)))
 const t=way==='open'?1:near*near*(3-2*near),solids=[]
 const iron=finish(substanceId('aluminium'),r.iron),steel=finish(substanceId('stainless-steel'),null,.6)
 const foot=y+.012,high=way==='revolve'?min(tall,2.5)-.01:tall-.01,mid=(foot+high)/2,H=(high-foot)/2
 // A leaf, m to each side of its middle, that hangs at u,v and is turned away
 // from the line of the wall. w runs along it from its free edge to the hinge.
 const leaf=(U,V,side,turn,m,bars)=>{
   const C=cos(turn),S=sin(turn)
   const part=(w,Y,e,W,H,L,cover)=>{
     const a=-side*(2*m-w),[x,z]=outOf(r,U+a*C+e*S,V-a*S+e*C)
     solids.push([x,Y,z,7,W,H,L,cos(yaw+turn),sin(yaw+turn),...cover,0,0,0,0,1])
   }
   // A leaf of wood with three panels on both sides and a ring to pull.
   if(r.leaf){
     part(m,mid,0,m-.004,H-.004,.024,r.leaf)
     if(far<16)for(const e of [-.028,.028]){
       const wide=m-.13,rows=[.2,.2,.42]
       let at=foot+.14
       for(const k of rows){const tall=(high-foot-.14-.1*rows.length)*k/.82/2;part(m,at+tall,e,wide,tall-.02,.008,r.leaf);at+=2*tall+.1}
     }
     if(far<9)for(const e of [-.045,.045])part(.1,y+1.1,e,.012,.09,.012,finish(substanceId('bronze'),null,.5))
     return
   }
   part(m,mid,0,m-.004,H-.03,.004,PANE)
   part(LEAF/2+.004,mid,0,LEAF/2,H,.02,iron)
   part(2*m-LEAF/2-.002,mid,0,LEAF/2,H,.02,iron)
   if(far<16){
     part(m,foot+.05,0,m-LEAF,.05,.02,iron)
     part(m,high-LEAF/2,0,m-LEAF,LEAF/2,.02,iron)
     if(bars&&far<9)for(const e of [-.05,.05])part(LEAF+.03,y+1.05,e,.012,.16,.012,steel)
   }
 }
 if(way==='revolve'){
   // The wings keep ahead of whoever walks around the post and behind them.
   const [eu,ev]=within(r,ex,ez),turn=-atan2(ev-DRUM,eu-u)+PI/4
   for(let k=0;k<4;k++)leaf(u,DRUM,1,turn+k*PI/2,(DRUM-.04)/2,false)
 }else{
   const one=way==='hinge'&&half<.575,m=one?half:half/2
   for(const side of one?[1]:[-1,1])leaf(u+side*(half+(way==='slide'?t*(2*m-.08):0)),.085,side,way==='slide'?0:side*t*82*RAD,m,way!=='slide')
 }
 return {form:THING_FORM,x:at[0],y:mid,z:at[1],angle:0,r:H,solids}
}
