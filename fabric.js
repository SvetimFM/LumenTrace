// The built fabric of a mapped city: shells, roofs and shopfronts, from the
// facts of every building. survey() reads the map once. raise() spends the
// solids of one view: a box and its cap for what is hidden or tiny, then a few
// boxes, the true walls, the roof, and everything for what is near.
import {roofPlan,lotSeed,perWorld} from './architecture.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {complete,facadeOf,loops,signed} from './facts.js?v=a24778a34563'
import {finish,dress,solidsOf,setPart} from './parts.js?v=a24778a34563'
import {landmarksIn} from './landmarks.js?v=a24778a34563'
import {covers,coversPoint} from './famous.js?v=a24778a34563'
import {roofOver,circle} from './roofs.js?v=a24778a34563'
import {carriageways,onCarriageway} from './pavement.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
import {programOf} from './rooms.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {atriaOf,galleries} from './atria.js?v=a24778a34563'
import {openPassages,around,sides,inPassage} from './passages.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,put as keep,crossed,covering,away,corners} from './cells.js?v=a24778a34563'
import {blocksOf} from './blocks.js?v=a24778a34563'
import {terraces,openFloor} from './terraces.js?v=a24778a34563'
import {wallWord,turned} from './solids.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {formNamed} from './named-forms.js?v=a24778a34563'
import {landAt} from './earth-ground.js?v=a24778a34563'
import {levelAt} from './water-levels.js?v=a24778a34563'
import {lift,plinthOf} from './slopes.js?v=a24778a34563'
const {abs,min,max,sin,cos,hypot,atan2,sqrt,floor,ceil,round,PI}=Math

// All solids of a building part carry this number, whatever the detail.
export const lotKey=(world,{plan:{x,z},base,h,f})=>f.twin?lotSeed(f.id,f.twin,0,218):f.id??lotSeed(lotSeed(world,round(x*2),round(z*2),218),round(4*base),round(4*h),0)

// A hall that the map lets float a step above its own podium stands on it. So
// does a tower whose foot is a count of floors, on the part with that many.
function footing(parts,foot,{x,z,area},f){
 if(!f.of||!(foot>1)||area<100||f.open)return foot
 let under=0
 for(const [h,p,low=0,,,o] of parts)if((h>foot-1.5||f.counted&&(h>.7*foot||o.floors>=f.minFloor))&&low<foot-.05&&h>under&&inside(x,z,p))under=h
 return under&&under<foot?under:foot
}
// A bell tower is a closed shaft that opens around its bells. In one that is
// mapped in parts they hang in a part of their own. How high its shaft reaches,
// 0 for all other houses.
const bells=new Set(['tower','bell_tower','campanile'])
function shaftOf(f,h,base,eave,{x,z,w,l},parts){
 if(!bells.has(f.use)||f.windows!=null||base>2.2||eave-base<5*max(w,l))return 0
 if(parts?.some(([,p,low=0])=>low>h-1.6&&inside(x,z,p)))return eave
 return eave-min(7.8,max(3,.2*(eave-base)))
}
const surveys=new WeakMap()
export function survey(g){
 if(surveys.has(g.buildings))return surveys.get(g.buildings)
 complete(g)
 const culture=cultureAt(g.lat,g.lon),edges=[],cells=new Map(),cell=9,rows=[],from=[0]
 const wholes=new Map()
 for(const b of g.buildings)if(b[5].of)keep(wholes,b[5].of,b)
 const lots=g.buildings.map((b,i)=>{
   // The map builds some bridges as roofs. The deck lies a centimetre above such
   // a one, so that the two never share a plane.
   const f=b[5],h=f.open&&f.layer>0?b[0]-.012:b[0],p=b[1],foot=b[2]===undefined?0:b[2],plan=roofPlan(p),base=footing(wholes.get(f.of),foot,f.counted?.area?f.counted:plan,f),left=signed(p)>0?1:-1,look=facadeOf(f,culture)
   let reach=0
   for(let j=0;j<p.length;j+=2)reach=max(reach,hypot(p[j]-plan.x,p[j+1]-plan.z))
   // A roof begins no lower than the part that carries it.
   const cap=max(0,min(f.roofHeight||0,h-base)),eave=h-cap
   const shaft=shaftOf(f,h,base,eave,plan,wholes.get(f.of))
   // Floors count from the street, also in a part that begins above it.
   const rise=min(7.9,max(2.2,shaft>0&&shaft<eave?eave-shaft:look.kind==='church'?max(5,(eave-base)/2):(eave-(f.minFloor?0:base))/max(1,f.floors??1)))
   // up: how high above the pin a house on a hill stands. Its own heights count from there.
   const lot={i,up:f.up||0,h,p,base,f,plan,left,eave,rise:eave-base<3.2?max(2.2,min(7.9,eave-base)):rise,reach,X:plan.x,Z:plan.z,kind:look.kind,style:look.style,pitch:look.pitch,edges:[],
     round:null,shaft,top:{roof:f.roof,roofHeight:cap,direction:f.direction,across:f.across},snug:0,seed:f.id!==undefined?lotSeed(f.id,0,0,217):lotSeed(lotSeed(217,round(plan.x*2),round(plan.z*2),0),round(4*base),round(4*h),0)}
   lot.round=circle(p)
   for(const ring of loops(p))for(let j=0;j<ring.length;j+=2){
     const k=(j+2)%ring.length
     let x=ring[j],z=ring[j+1],X=ring[k],Z=ring[k+1]
     const l=hypot(X-x,Z-z)
     if(l<.12)continue
     // Outside is on the right of a ring that runs left.
     const edge={lot,x,z,dx:(X-x)/l,dz:(Z-z)/l,l,nx:left*(Z-z)/l,nz:-left*(X-x)/l,low:base,n:0}
     lot.edges.push(edge);edges.push(edge)
     for(const c of along(edge,cell)){
       let own=cells.get(c)
       if(!own){cells.set(c,own=[]);own.n=cells.size-1}
       own.push(edge);rows.push(own.n)
     }
     from.push(rows.length)
   }
   return lot
 })
 // Whoever asks for the house gets it with all its wings.
 for(const lot of lots)if(lot.f.block)for(let k=lot.f.block.many;k--;)lots[lot.f.block.first+k].house=lot.house=lot
 // Where two buildings touch, the lower one hides the foot of the other wall.
 // Each is held against all that share a cell with it, half a million pairs of
 // which few face each other. So all that takes lies in one flat array. Nobody
 // stands before a wall in an open house. The corners that a laser found lie on a
 // grid of a decimetre, so a short wall of such a house stands a little askew.
 const seen=new Int32Array(edges.length),flat=new Float64Array(11*edges.length)
 for(let i=0,k=0;i<edges.length;i++){
   const {lot,x,z,nx,nz,dx,dz,l}=edges[i]
   flat[k++]=x;flat[k++]=z;flat[k++]=nx;flat[k++]=nz;flat[k++]=dx;flat[k++]=dz;flat[k++]=l
   flat[k++]=lot.f.open?-1:lot.i;flat[k++]=lot.base+lot.up;flat[k++]=lot.eave+lot.up;flat[k++]=lot.house?lot.house.i:-1
 }
 // The walls by the number of their cell, one cell after the other.
 const begin=new Int32Array(cells.size+1),members=new Int32Array(rows.length)
 for(const c of rows)begin[c+1]++
 for(let c=0;c<cells.size;c++)begin[c+1]+=begin[c]
 for(let i=0,at=begin.slice();i<edges.length;i++)for(let k=from[i];k<from[i+1];k++)members[at[rows[k]]++]=i
 // What stands before a wall: from, to, foot and top of each, in one row.
 const cover=[]
 for(let i=0;i<edges.length;i++){
   const e=edges[i],{x,z,nx,nz,dx,dz,l}=e,own=e.lot.i,up=e.lot.up,house=e.lot.house?.i??-1
   cover.length=0
   for(let c=from[i];c<from[i+1];c++){
     const n=rows[c]
     for(let j=begin[n];j<begin[n+1];j++){
       const m=members[j],k=11*m,facing=flat[k+2]*nx+flat[k+3]*nz
       if(facing>-.96||seen[m]===i+1||flat[k+7]<0||flat[k+7]===own)continue
       const X=flat[k]-x,Z=flat[k+1]-z,far=X*nx+Z*nz,measured=house>=0||flat[k+10]>=0
       if(!measured&&(facing>-.9994||abs(far)>.16))continue
       seen[m]=i+1
       const u=X*dx+Z*dz,L=flat[k+6],v=u+L*(flat[k+4]*dx+flat[k+5]*dz),a=max(0,min(u,v)),b=min(l,max(u,v)),kin=house>=0&&flat[k+10]===house
       if(b-a<=(kin?.06:.25))continue
       // How far it stands before the middle of what both share.
       if(measured&&abs(far+((a+b)/2-u)/(v-u)*L*(flat[k+4]*nx+flat[k+5]*nz))>(kin?.3:.16))continue
       cover.push(a,b,flat[k+8]-up,flat[k+9]-up)
     }
   }
   if(!cover.length){e.runs=[[0,l,e.low]];continue}
   e.runs=pieces(e,cover)
   // A wall that a neighbour of about this height leans on.
   let side=0
   for(let c=0;c<cover.length;c+=4)if(cover[c+2]<3&&cover[c+3]>.5*e.lot.eave)side+=cover[c+1]-cover[c]
   if(side>.7*l)(e.lot.party??=[]).push(x,z,x+dx*l,z+dz*l)
 }
 // Roofs run on over party walls, unless the map says which way they fall.
 for(const lot of lots){
   const {f,party,plan:{a}}=lot,mapped=f.from.includes('roof')
   if(!party||lot.base>2||!(f.roof==='mansard'||f.roof==='gambrel'||f.direction==null&&f.across==null&&(f.roof==='gabled'||!mapped&&(f.roof==='hipped'||f.roof==='saltbox'))))continue
   // A gable on the map has its ridge along the longer side. Only in a terrace,
   // between two neighbours, it runs from one to the other for certain.
   if(mapped&&f.roof==='gabled'&&(party.length!==8||hypot(party[0]-party[6],party[1]-party[7])<.4||hypot(party[2]-party[4],party[3]-party[5])<.4))continue
   lot.top.party=party
   for(let i=0;i<party.length;i+=4){
     const x=party[i+2]-party[i],z=party[i+3]-party[i+1]
     lot.snug|=abs(x*cos(a)-z*sin(a))<abs(x*sin(a)+z*cos(a))?1:2
   }
 }
 const map={lots,culture,edges,cells,cell,courts:atriaOf(g,lots)}
 openPassages(g,map)
 if(g.laser)within(map)
 if(g.laser?.roofs)load(g.laser.roofs,map)
 for(const lot of lots)if(lot.f.use==='bridge'&&lot.base>2.2)columns(g,map,lot)
 else if(lot.f.open&&lot.base<.5&&min(lot.plan.w,lot.plan.l)>.8)posts(g,lot)
 // A slim shaft is an obelisk where a monument of that name stands.
 for(const kind of ['memorial','artwork','statue'])for(const [x,z,q] of g.things?.[kind]??[])if((q?.is??formNamed(q?.name))==='obelisk')
   for(const lot of lots){const {plan:{w,l},h,base,edges}=lot,wide=max(w,l);if(hypot(lot.X-x,lot.Z-z)<6&&edges.length===4&&wide<2.6&&h-base>7*wide)lot.needle=true}
 surveys.set(g.buildings,map)
 terraces(g,map)
 return map
}
// Every third wall of a measured city stands between two parts of one house, where
// the higher one hides it. Nobody looks for it, so it leaves the map. What comes out
// above the lower part begins there. Where two of them stand before it, the grid of
// the laser leaves a crack between them, and one at a corner. Those are no walls.
function within(map){
 for(const e of map.edges)if(e.lot.house){
   for(let i=e.runs.length-2;i>0;i--){
     const [[,,p],q,[,,n]]=e.runs.slice(i-1,i+2)
     if(q[1]-q[0]<.25&&q[2]<min(p,n)){e.runs[i-1][1]=q[1];e.runs.splice(i,1)}
   }
   const wide=e.runs.filter(q=>q[1]-q[0]>=.25)
   e.low=max(e.low,min(...(wide.length?wide:e.runs).map(q=>q[2])))
   if(e.low>=e.lot.eave-.3)e.n=-1
 }
 // In place, because there are fifty thousand entries.
 const left=list=>{let n=0;for(let i=0;i<list.length;i++)if(list[i].n>=0)list[n++]=list[i];list.length=n}
 for(const list of map.cells.values())left(list)
 left(map.edges)
}
// What the laser saw on the roofs belongs to the house it stands on: boxes
// [x, z, half along, half across, yaw, foot, top]. Most roofs are too far away
// to show them, so a house looks for its own when somebody asks.
function load(list,map){
 map.roofs=new Map()
 let x=0,z=0
 for(let i=0;i<list.length;i+=7){
   x+=list[i];z+=list[i+1]
   keep(map.roofs,cellAt(x/10,z/10,12),[x/10,z/10,list[i+2]/10,list[i+3]/10,list[i+4]*PI/180,list[i+5]/10,list[i+6]/10,i])
 }
}
export function thingsOn(map,lot){
 if(lot.of)return lot.things??=thingsOn(map,lot.of)
 if(!lot.things){
   const {X,Z,reach}=lot,found=lot.things=[]
   if(map.roofs)for(const k of covering(X-reach,Z-reach,X+reach,Z+reach,12))for(const q of map.roofs.get(k)??[])if(isIn(lot,q[0],q[1])&&partAt(map,q[0],q[1])?.i===lot.i)found.push(q)
   found.sort((a,b)=>a[7]-b[7])
 }
 return lot.things
}
// A canopy has a post at each corner that is not on a street.
function posts(g,lot){
 const {x,z,a}=lot.plan,w=lot.plan.w-.35,l=lot.plan.l-.35,c=cos(a),d=sin(a)
 lot.columns=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([u,v])=>[x+u*c+v*d,z+v*c-u*d]).filter(([X,Z])=>!onStreet(g,X,Z,.4))
}
export const onStreet=(g,x,z,m)=>g.roads.some(([w,p,,bridge])=>!bridge&&away(p,x,z)<.56*w+m)
// A bridge between two houses rests on them. A deck that no house holds stands
// on columns, and those stand beside the street.
function columns(g,{cells,cell},lot){
 const {plan:{x,z,w,l,a},base,p}=lot,c=cos(a),d=sin(a)
 let held=0
 for(const e of lot.edges)for(let u=.5;u<e.l;u++){
   const X=e.x+e.dx*u,Z=e.z+e.dz*u
   held+=covering(X-3,Z-3,X+3,Z+3,cell).some(k=>(cells.get(k)??[]).some(o=>{
     const t=min(o.l,max(0,(X-o.x)*o.dx+(Z-o.z)*o.dz))
     return o.lot!==lot&&o.lot.base<base&&o.lot.h>base+.3&&hypot(o.x+t*o.dx-X,o.z+t*o.dz-Z)<3
   }))
 }
 if(held>2)return
 const n=max(1,round(2*w/9)),m=max(1,round(2*l/9)),free=(X,Z)=>[[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]].every(([u,v])=>inside(X+u,Z+v,p))&&!onStreet(g,X,Z,.9)
 lot.columns=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const u=(2*i/n-1)*(w-1.3),v=(2*j/m-1)*(l-1.3),X=x+c*u+d*v,Z=z-d*u+c*v
   if(free(X,Z))lot.columns.push([X,Z])
 }
}
// The house at a place, unless a passage leads through it there. A house that a
// laser found in steps has its doors in the outer walls: whoever asks inside of
// one step gets the step whose wall on the street is closest.
export const houseAt=(map,x,z)=>{
 const lot=partAt(map,x,z)
 if(!lot?.house)return lot
 const {first,many}=lot.house.f.block,near=[]
 for(const q of [lot.house,...map.lots.slice(first,first+many)])if(!q.f.open&&q.h>2.6)for(const e of q.edges){
   if(e.low>.6||e.l<1.8||(x-e.x)*e.nx+(z-e.z)*e.nz>3.2)continue
   const v=min(e.l-.6,max(.6,(x-e.x)*e.dx+(z-e.z)*e.dz))
   near.push({q,e,v,d:hypot(e.x+e.dx*v-x,e.z+e.dz*v-z)})
 }
 // The way to a wall can only get longer by what stands before it.
 near.sort((a,b)=>a.d-b.d)
 let best=lot,least=Infinity
 for(const {q,e,v,d} of near){
   if(d>=least)break
   if(!e.runs.some(([a,b,low])=>v>=a&&v<=b&&low<e.low+.4))continue
   const open=wallAhead(map,e.x+e.dx*v+e.nx*.2,e.z+e.dz*v+e.nz*.2,e.nx,e.nz,5),far=d+(open<1.2?20:open<2.6?6:open<5?2:0)
   if(far<least){least=far;best=q}
 }
 return best
}
// The very part of a house that is over a place.
export const partAt=(map,x,z)=>lotsOver(map,x,z).find(q=>isIn(q,x,z))
// And all of them, where the map has a house and its parts one in the other.
export const partsAt=(map,x,z)=>lotsOver(map,x,z).filter(q=>isIn(q,x,z))
// The same without roofs on posts, under which one stands in the open.
export const indoorsAt=(map,x,z)=>lotsOver(map,x,z).some(q=>!q.f.open&&isIn(q,x,z))
const isIn=(q,x,z)=>hypot(q.X-x,q.Z-z)<=q.reach&&inside(x,z,q.p)&&!inPassage(q,x,z)
const lotsOver=(map,x,z)=>(map.places??=lotCells(map.lots)).get(cellAt(x,z,12))??[]
// Keep only the footprints close enough to obstruct one of these views.
// A worker can send this subset to the camera without sending the whole
// survey (including roof plans, neighbours and wall construction). Both
// sides use the same indoorsAt test, including the mouths of passages.
export function nearbyFootprints(map,sites){
 const found=new Set(),lots=[]
 for(const {x,z,range} of sites){
   const places=map.places??=lotCells(map.lots)
   for(const k of covering(x-range,z-range,x+range,z+range,12))for(const q of places.get(k)??[]){
     if(found.has(q)||hypot(x-q.X,z-q.Z)>q.reach+range)continue
     found.add(q)
     const {X,Z,reach,p,base,f,ways}=q
     lots.push({X,Z,reach,p,base,f:{open:f.open},ways:ways?.map(({x,z,dx,dz,l,left,right,first,last})=>({x,z,dx,dz,l,left,right,first,last}))})
   }
 }
 return {lots}
}
// How high the houses over a place are, 0 out of doors.
export const roofAt=(map,x,z)=>lotsOver(map,x,z).reduce((h,q)=>q.h>h&&isIn(q,x,z)?q.h:h,0)
// The houses that a walk along these streets runs into, as plain outlines with
// their passages: nobody stands inside, where no camera can see them. The
// streets of a map do not change, so once is enough.
export const housesBeside=(map,routes,sample)=>map.beside??=beside(map,routes,sample)
function beside(map,routes,sample){
 const found=new Set()
 for(const t of routes)for(let d=.5;d<t.d;d++)for(const side of [0,-.8,.8,-2,2]){
   const [x,z]=sample(t,d,side&&side+Math.sign(side)*t.w*.56),q=partAt(map,x,z)
   if(q)found.add(q)
 }
 return [...found].map(({p,X,Z,reach,ways})=>({p,x:X-reach,X:X+reach,z:Z-reach,Z:Z+reach,ways:(ways??[]).map(({x,z,dx,dz,l,left,right})=>({x,z,dx,dz,l,left,right}))}))
}
// Walls at the height of people, open where a passage begins. A list of its
// own for everybody who adds to it.
export const lowWalls=map=>(map.low??=low(map)).slice()
const underside=({base,eave,plan})=>max(base,eave-min(.6,.2+.012*sqrt(plan.area)))
const postRadius=low=>max(.09,.022*low)
function low(map){
 const out=[]
 for(const {lot,x,z,dx,dz,l,gaps} of map.edges)if(!lot.f.open&&lot.base<=2.2&&lot.h>=.12&&l>=.2){
   if(!gaps){out.push(x+dx*l/2,z+dz*l/2,l/2+.035,.105,dx,-dz);continue}
   for(const [u,v,foot] of around([0,l,0],gaps,lot.h))
     if(foot<1)out.push(x+dx*(u+v)/2,z+dz*(u+v)/2,(v-u)/2+.035,.105,dx,-dz)
 }
 for(const lot of map.lots)if(!lot.f.open&&lot.ways&&lot.base<=2.2)for(const [x,z,l,dx,dz] of sides(lot))out.push(x,z,l,.1,dx,-dz)
 // Only the supports of an open roof reach the street. A
 // bridge whose steps climb through that footprint must remain usable.
 for(const lot of map.lots){
   if(lot.f.open){
     const r=postRadius(underside(lot)),a=lot.plan.a
     for(const [x,z] of canopyPosts(lot))out.push(x,z,r,r,cos(a),sin(a))
   }else for(const [x,z] of lot.columns??[])out.push(x,z,COLUMN,COLUMN,1,0)
 }
 return out
}
function lotCells(lots){
 const cells=new Map()
 for(const q of lots)if(q.base<2.2&&!q.f.open)for(const k of covering(q.X-q.reach,q.Z-q.reach,q.X+q.reach,q.Z+q.reach,12))keep(cells,k,q)
 return cells
}
// How far the next wall stands from a point in a direction, up to `reach`.
export function wallAhead({cells,cell},x,z,nx,nz,reach){
 let best=reach
 for(const c of along({x,z,dx:nx,dz:nz,l:reach},cell))for(const e of cells.get(c)??[]){
   if(e.low>2.2)continue
   const D=nx*e.dz-nz*e.dx
   if(abs(D)<1e-6)continue
   const u=((e.x-x)*e.dz-(e.z-z)*e.dx)/D,v=((e.x-x)*nz-(e.z-z)*nx)/D
   if(u>=0&&u<best&&v>=-.01&&v<=e.l+.01)best=u
 }
 return best
}
// How far one sees from a place on a wall. Some maps draw a house and its parts one
// in the other. Where another house stands right before the wall one sees nothing.
export function openBefore(map,e,at,reach=30){
 const x=e.x+e.dx*at,z=e.z+e.dz*at
 return indoorsAt(map,x+e.nx*.4,z+e.nz*.4)?0:wallAhead(map,x+e.nx*.2,z+e.nz*.2,e.nx,e.nz,reach)
}
// The part of a run around such a place up to where a house stands before the wall.
export function openRun(map,e,[a,b,low],at){
 const free=v=>openBefore(map,e,v,1.3)>=1.2
 if(free(a+.3)&&free(b-.3))return [a,b,low]
 let u=at,v=at
 while(u-.2>a&&free(u-.2))u-=.2
 while(v+.2<b&&free(v+.2))v+=.2
 return [u-.2>a?u:a,v+.2<b?v:b,low]
}
const along=({x,z,dx,dz,l},cell)=>crossed(x,z,dx,dz,l,cell)
// [from, to, where the wall comes out], without what stands behind neighbours.
function pieces(e,cover){
 const at=[0,e.l],out=[]
 let p=null
 for(let c=0;c<cover.length;c+=c%4?3:1){
   const v=cover[c]
   let i=at.length
   for(;i>0&&at[i-1]>v;i--)at[i]=at[i-1]
   at[i]=v
 }
 for(let i=1;i<at.length;i++){
   const a=at[i-1],b=at[i]
   if(a===b)continue
   if(b-a<.05&&p){p[1]=b;continue}
   let low=e.low
   for(let again=true;again;){
     again=false
     for(let c=0;c<cover.length;c+=4)if(cover[c]<=a+.03&&cover[c+1]>=b-.03&&cover[c+2]<=low+.35&&cover[c+3]>low+.05){low=cover[c+3];again=true}
   }
   if(p&&abs(p[2]-low)<.4){p[1]=b;p[2]=min(p[2],low)}else out.push(p=[a,b,low])
 }
 return out
}

const put=(A,box,key,...args)=>{box(A,...args);const q=A[A.length-1];q.instance=key;return q}
const facet=(A,key,[a,b,c],y,[tone,theme],type=21)=>{
 const q=[a[0],y+a[2],a[1],type,b[0],y+b[2],b[1],0,c[0],tone,theme,0,y+c[2],c[1],0,0]
 q.instance=key;A.push(q)
}
// What a lot costs, by detail: 0 a box and a cap, 1 a few of them, 2 its true
// walls and a cap, 3 a plain roof, 4 everything. With or without its passages.
function parts(lot,level,open){
 if(lot.needle)return 12
 lot.costs??=[]
 const known=open?5+level:level
 if(lot.costs[known]!==undefined)return lot.costs[known]
 const {f,plan}=lot
 let n=0
 if(f.open)n=level>1&&f.roof==='flat'&&plan.error>=.07*plan.area?4+2*roofOver(lot.p,bare).facets.length+lot.edges.length:level>1&&f.roof!=='flat'?4+roofOver(lot.p,lot.top,true).facets.length:5
 else if(lot.round&&lot.round.r<3.2)n=2
 else if(level<2)n=(level?blocks(lot).length:1)*(lot.shaft?2:1)*(1+capSize(f))
 else{
   const r=level<3?roofOver(lot.p,bare):roofOver(lot.p,lot.top,level<4),top=level<3&&!capped(lot)?lot.h:lot.eave
   n=(lot.shaft?2:1)*(square(lot)&&!open&&!lot.shed?1:lot.edges.reduce((a,e)=>a+e.runs.reduce((n,q)=>n+(q[2]<top-.3?around(q,open||lot.deck?e.gaps:null,top).length:0),0),0))+(open?lot.ways.length+sides(lot).length:0)+r.facets.length+r.gables.length+r.turned.length
   if(lot.shed)for(const e of lot.edges)if(e.bands)n+=(lot.shaft?2:1)*3*e.bands.length
   if(level<3&&capped(lot))n+=capSize(f)
   if(level>2)n+=lot.things?.length??0
 }
 if(lot.deck&&level>1)n+=2*lot.deck.floor.length+lot.deck.shaft.length
 return lot.costs[known]=n+(f.open?0:lot.columns?.length??0)
}
const COLUMN=.36
const blocks=lot=>lot.blocks??=blocksOf(lot.p,lot.plan)
// Every box that may stand for a house which is far away.
export const coarse=lot=>[lot.plan,...blocks(lot)]
const bare={roof:'flat'},capSize=({roof})=>roof==='pyramidal'||roof==='cone'?4:['flat','mansard','dome','onion'].includes(roof)?1:2
const square=lot=>lot.edges.length===4&&lot.plan.error<.02*lot.plan.area+.3
// A block stands for the roof of a plan that is about a rectangle.
const capped=({f,plan})=>f.roof!=='flat'&&plan.error<.3*plan.area

// The one box of a lot, and whether it would stand in water or on a street
// where the house itself does not. Such a lot always gets its true walls.
const shrunk=({area,w,l})=>max(.72,min(1,sqrt(area/(4*w*l)))),fitted=lot=>square(lot)?1:shrunk(lot.plan)
const strays=new WeakMap()
// Asked for a lot when it is large enough in a picture, and answered once.
function strayed(g,map){
 if(strays.has(map))return strays.get(map)
 const water=polyBounds(g.water),known=new Int8Array(map.lots.length).fill(-1)
 // Include elevated rails where an approximate footprint would fill a
 // notch beside a viaduct. The rail check also applies to hidden groups,
 // since the camera can be riding on the viaduct.
 const rails=(g.rails??[]).filter(([,p,f])=>f?.top>0&&!f.service).map(([,p])=>[3.3,p,true])
 const roads=carriageways([...g.roads.filter(r=>!r[3]).map(([w,p])=>[w,p,false]),...rails].map(([w,p,rail])=>({w,rail,tx:Array.from({length:p.length/2-1},(_,i)=>{
   const x=p[2*i],z=p[2*i+1],dx=p[2*i+2]-x,dz=p[2*i+3]-z
   return {x,z,a:atan2(dx,dz),l:hypot(dx,dz)}
 })})))
 // Whether a place within a box lies in water or on a street, or null where
 // there is neither.
 const under=({x,z,w,l,a},track=false)=>{
   const c=cos(a),d=sin(a),r=hypot(w,l),wet=track?[]:water.filter(q=>q.x<x+r&&q.X>x-r&&q.z<z+r&&q.Z>z-r),near=new Set()
   // Only the streets that reach into the box can lie under it.
   for(const k of covering(x-r,z-r,x+r,z+r,roads.size))for(const q of roads.cells.get(k)??[]){
     if(track&&!q.path.rail)continue
     const X=x-q.x,Z=z-q.z,u=abs(X*q.dz-Z*q.dx)-w*abs(c*q.dz+d*q.dx)-l*abs(d*q.dz-c*q.dx),v=X*q.dx+Z*q.dz,m=w*abs(c*q.dx-d*q.dz)+l*abs(d*q.dx+c*q.dz)
     if(u<q.h&&v>-q.lead-m&&v<q.l+q.tail+m)near.add(q)
   }
   if(!wet.length&&!near.size)return null
   // Where two pieces join, the grid says whether a place belongs to one.
   const list=[...near],on=(X,Z)=>list.some(q=>{
     const u=X-q.x,e=Z-q.z,v=u*q.dx+e*q.dz
     return v>-q.lead&&v<q.l+q.tail&&abs(u*q.dz-e*q.dx)<q.h&&(v>=0&&v<=q.l||!!onCarriageway(roads,X,Z))
   })
   return (X,Z)=>on(X,Z)||covered(wet,X,Z,0)
 }
 const astray=(p,plan,fit)=>{
   const lies=under(plan)
   if(!lies)return false
   const {x,z,w,l,a}=plan,c=cos(a),d=sin(a),n=min(12,max(3,ceil(w/2.5))),m=min(12,max(3,ceil(l/2.5)))
   let wrong=0
   for(let i=-n;i<=n&&wrong<2;i++)for(let j=-m;j<=m&&wrong<2;j++){
     const u=i/n*.97*w*fit,v=j/m*.97*l*fit,X=x+c*u+d*v,Z=z-d*u+c*v
     if(lies(X,Z)&&!inside(X,Z,p))wrong++
   }
   return wrong>1
 }
 const of=lot=>{
   if(known[lot.i]<0){
     const {base,p,plan}=lot
     // A roof in the air that is bent around a square must not lie over it as a plate.
     known[lot.i]=base>2.2?+(plan.error>.5*plan.area):plan.error<.04*plan.area?0:+astray(p,plan,fitted(lot))
   }
   return known[lot.i]
 }
 of.box=(p,plan)=>astray(p,plan,1)
 of.rails=plan=>rails.length>0&&!!under(plan,true)
 // The walls of a plainer outline that cross a notch of the true one.
 of.walls=({base,p,plan},walls)=>{
   const lies=base>2.2||!walls.length?null:under(plan)
   return !!lies&&walls.some(({x,z,dx,dz,l})=>{
     const n=2*ceil(l/5)+1
     for(let i=0;i<n;i++){const v=(i+.5)*l/n,X=x+v*dx,Z=z+v*dz;if(lies(X,Z)&&!inside(X,Z,p))return true}
   })
 }
 strays.set(map,of)
 return of
}

// What is known of the famous buildings of a map and is not on it.
// Is this part of the map a step of one of the round bars that a row draws? It
// has the colour of the bar then. What the wheel runs through has another.
function stepOf(q,{x,z,to,instead},bars){
 const a=to*PI/180,dx=q.X-x,dz=q.Z-z,u=dx*cos(a)-dz*sin(a),v=dx*sin(a)+dz*cos(a),y=(q.h+q.base)/2
 return bars.some(p=>{
   const s=[sin(p.turn)*cos(p.tilt),-sin(p.tilt),cos(p.turn)*cos(p.tilt)],d=[u-p.u,y-p.y,v-p.v],t=max(-p.h,min(p.h,d[0]*s[0]+d[1]*s[1]+d[2]*s[2]))
   return p.shape==='log'&&p.colour===q.f.colour&&hypot(d[0]-t*s[0],d[1]-t*s[1],d[2]-t*s[2])<p.w+instead
 })
}
export const landmarksOf=perWorld((g,world,map)=>landmarksIn(g).map(row=>{
 const lots=map.lots.filter(q=>q.f.name===row.name&&hypot(q.X-row.x,q.Z-row.z)<280)
 const sets=[row,...row.also??[]].filter(q=>q.parts).map(({copies=[[0,0,0]],parts})=>({copies,solids:solidsOf(parts)})),solids=sets.flatMap(q=>q.solids)
 return {...row,lots,sets,solids,redrawn:row.instead?map.lots.filter(q=>q.f.windows===0&&stepOf(q,row,solids)):[],seed:lotSeed(lots[0]?lotKey(world,lots[0]):world,round(row.x),round(row.z),979)}
}).filter(row=>(row.lots.length||row.far||row.whole)&&row.solids.length&&!coversPoint(g,row.x,row.z)))
function adorn(A,box,s,g,map,view,sight,room){
 const end=A.length+room
 for(const {x,z,to,sets,solids:all,lots,seed,instead,far,whole} of landmarksOf(g,s.seed,map)){
   const reach=max(20,...lots.map(q=>hypot(q.X-x,q.Z-z)+q.reach)),first=A.length
   // Fronts are what it adorns: from above little is left of them. Of what it
   // draws from the ground up, all is.
   const upright=instead||whole
   const run=max(0,hypot(x-view.x,z-view.z)-reach),d=max(4,hypot(run,view.altitude||0)),ppm=view.pixels/d*(upright||!view.altitude?1:max(.25,run/d))
   if(ppm<1.6&&!upright||(far||whole)&&sight&&!sight.clear(x,z,all.reduce((m,p)=>max(m,p.y+p.h),0),far||whole))continue
   // As much of it as there is room for: with less detail, but never cut off.
   const yaw=(to??0)*PI/180,c=cos(yaw),e=sin(yaw),cost=level=>sets.reduce((n,q)=>n+q.copies.length*q.solids.filter(p=>p.level<=level).length,0)
   const level=[1,.5,0].find(level=>ppm>[0,upright?1.2:3,8][2*level]&&A.length+cost(level)<=end)??0
   for(const {copies,solids} of sets)for(const [u,v,turn] of copies)for(const p of solids)if(p.level<=level)
     setPart(A,box,p,{x:x+c*u+e*v,y:0,z:z-e*u+c*v,yaw:yaw+turn*PI/180},{},[])
   for(let i=first;i<A.length;i++)A[i].instance=seed
   if(g.ground?.graded)lift(A,first,lots[0]?.up??landAt(g,x,z))
 }
}

// Columns, chimneys and turrets are one turned solid each.
export const isColumn=({round,f})=>!!round&&(round.r<3.2||f.windows===0)
// How far a flat roof lies below the top of its walls, as measured or else as is usual.
export const parapet=lot=>lot.f.parapet??min(.9,.22*lot.rise)

// From afar nobody misses a corner that moves its wall by less than seven pixels.
// The town houses of a map have seventy corners, and each of them is a wall and a
// piece of a roof. So a measured city has plainer outlines of its houses, and
// where there is no room for them, rougher ones before a mere box. None of their
// walls stands in water or on a street.
const SLACK=[8,5.6,4,2.8,2,1.4,1,.7,.5,.35,.25,.175,.125,.09]
const slackOf=(ppm,bank=false)=>SLACK.findIndex((m,k)=>k>4&&(bank||k<=9)&&m*ppm<(bank?3.5:7))
function plain(map,lot,k){
 if(!(k>=0)||lot.p.length<10||lot.round||lot.ways||lot.shed)return lot
 // Next to a yard no wall moves by more than two metres.
 if(k<4&&loops(lot.p).length>1)k=4
 const known=lot.plain??=[]
 if(!known[k]){
   const out=straightened(lot,SLACK[k])
   known[k]=out!==lot&&strays.get(map).walls(lot,out.cut)?lot:out
 }
 return known[k]
}
function straightened(lot,slack){
 const {p,left,base}=lot,keep=corners(p,slack),n=p.length/2,m=keep.length
 if(m<3||m===n)return lot
 const ring=keep.flatMap(k=>[p[2*k],p[2*k+1]]),edges=[],own=[],cut=loops(p).length>1
 // The wall on each side of the ring. A seam has none, and behind it they come in
 // another order.
 for(let i=0,k=0;i<n;i++){
   const j=(i+1)%n,x=p[2*i],z=p[2*i+1],X=p[2*j],Z=p[2*j+1]
   own.push(hypot(X-x,Z-z)<.12?null:cut?lot.edges.find(e=>e.x===x&&e.z===z&&hypot(x+e.l*e.dx-X,z+e.l*e.dz-Z)<.1):lot.edges[k++])
 }
 const out={...lot,p:ring,plan:roofPlan(ring),edges,of:lot,off:0,cut:[],costs:undefined,walls:undefined,blocks:undefined,things:undefined}
 for(let k=0;k<m;k++){
   const i=keep[k],j=keep[(k+1)%m],x=p[2*i],z=p[2*i+1],l=hypot(p[2*j]-x,p[2*j+1]-z),dx=(p[2*j]-x)/l,dz=(p[2*j+1]-z)/l,runs=[]
   // The ground between the two outlines.
   let off=0
   for(let e=i;e!==j;e=(e+1)%n){const f=(e+1)%n;off+=(p[2*e]-x)*(p[2*f+1]-z)-(p[2*f]-x)*(p[2*e+1]-z)}
   out.off+=abs(off)/2
   if(l<.12||(i+1)%n===j&&own[i]===undefined)continue
   // What stands before the walls of old stands before the one in their place.
   let at=0
   for(let e=i;e!==j;e=(e+1)%n)if(own[e])for(const [from,to,low] of own[e].runs){
     const o=own[e],u=(o.x-x)*dx+(o.z-z)*dz,way=o.dx*dx+o.dz*dz,b=min(l,max(u+way*from,u+way*to)),last=runs.at(-1)
     if(b-max(at,min(u+way*from,u+way*to))<.1)continue
     if(last&&abs(last[2]-low)<.5){last[1]=b;last[2]=min(last[2],low)}else runs.push([at,b,low])
     at=b
   }
   if(runs.length)runs.at(-1)[1]=l
   else runs.push([0,l,base])
   edges.push({lot:out,x,z,dx,dz,l,nx:left*dz,nz:-left*dx,low:min(...runs.map(q=>q[2])),runs})
   if((i+1)%n!==j)out.cut.push(edges.at(-1))
 }
 return out
}
// A laser finds three times as many parts in a city as the map has houses. If
// all of them got a box, and then their true walls, nothing would be left for
// the roofs of the near ones. So a solid goes where it corrects most of the
// picture, whatever it is. Every house has a ladder of forms, from one box up to
// all that is known of it, without those that correct less for a solid than the
// next one does. What a form takes is guessed first, because most roofs never
// get their turn.
function about(lot,level,open){
 const {f,things,edges,shaft,eave}=lot,n=edges.length
 if(f.open)return level>1?5+2*n:5
 if(level<2||lot.shed||lot.round&&lot.round.r<3.2)return parts(lot,level,open)
 lot.walls??=square(lot)?1:edges.reduce((a,e)=>a+(e.low<eave-.3?e.runs.length:0),0)
 return (shaft?2:1)*lot.walls+n-2+(f.roof==='flat'?0:level<3?capSize(f):n)+(level>2?things?.length??0:0)
}
const gain=(a,b)=>(a.wrong-b.wrong)/max(.5,b.cost-a.cost)
function ladder(forms){
 const out=[]
 for(const f of forms.sort((a,b)=>a.cost-b.cost||a.wrong-b.wrong)){
   if(out.length&&f.wrong>=out.at(-1).wrong)continue
   while(out.length>1&&gain(out.at(-1),f)>=gain(out.at(-2),out.at(-1)))out.pop()
   out.push(f)
 }
 return out
}
// The share of its place in the picture that a lot has wrong under a plain deck:
// its slopes, what stands on it, and a tenth for the last parapets.
function bald(q){
 if(q.bald===undefined){
   const {f,plan}=q.lot,things=max(q.want,q.level)>2?q.lot.things:[]
   q.bald=.1+(f.roof==='flat'?.02:.4)+min(.4,things.reduce((a,[,,w,l])=>a+4*w*l,0)/plan.area)
 }
 return q.bald
}
function climb(map,q,rich){
 const {lot,want,level:least,open,size,slack}=q,{f,plan:{area,error}}=lot,deck=bald(q),forms=[]
 const add=(lot,level,wrong)=>forms.push({cost:about(lot,level,open),wrong:wrong*size*size,q,level,lot})
 for(let level=rich?max(want,least):least;level<=max(want,least);level++){
   if(level===1&&least<1&&(square(lot)||f.open||lot.round))continue
   add(lot,level,level<2?.05+deck+(level?blocks(lot).error:error)/area:[deck,.1,0][level-2])
 }
 // What a rougher outline has wrong counts three times, because walls stand there.
 if(want>1&&!rich&&!q.track&&lot.edges.length>6)for(const k of [slack-3,slack-6]){
   const own=lot.of??lot,rough=plain(map,own,k)
   if(rough===own||rough.off>.25*area)continue
   if(max(want,least)>2)thingsOn(map,rough)
   for(let level=max(2,least);level<=want;level++)add(rough,level,[deck,.1,0][level-2]+.05+3*rough.off/area)
 }
 return ladder(forms)
}
// Parts of about one height that fill a box together can stand as that box from
// afar. So the parts of a house are joined two by two, each time those that lose
// least by it, until one block is left. What they lose is the ground that the
// box covers and they do not, twice the walls that get higher or lower, and half
// of the roofs that get the colour of the largest one.
function kin(lots,{a}){
 const c=cos(a),s=sin(a)
 let pairs=[]
 let left=lots.map(({p,plan:{area},h,eave,base},n)=>{
   let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity
   for(let i=0;i<p.length;i+=2){const x=p[i]*c-p[i+1]*s,z=p[i]*s+p[i+1]*c;u=min(u,x);v=min(v,z);U=max(U,x);V=max(V,z)}
   return {u,v,U,V,area,top:(h+eave)/2,base,all:[n],lead:n,lost:0}
 })
 const walls=lots.map(q=>sqrt(q.plan.area)),tops=left.map(q=>q.top),hues=lots.map(({f})=>f.roofMaterial+'/'+f.roofColour)
 const join=(one,two,touch=.5)=>{
   if(one.u>two.U+touch||two.u>one.U+touch||one.v>two.V+touch||two.v>one.V+touch)return
   const u=min(one.u,two.u),v=min(one.v,two.v),U=max(one.U,two.U),V=max(one.V,two.V),area=one.area+two.area,all=[...one.all,...two.all]
   const top=(one.area*one.top+two.area*two.top)/area,base=min(one.base,two.base),gap=max(0,(U-u)*(V-v)-area),lead=walls[one.lead]<walls[two.lead]?two.lead:one.lead
   const lost=gap+all.reduce((sum,n)=>sum+2*(abs(tops[n]-top)+lots[n].base-base)*walls[n]+(hues[n]===hues[lead]?0:.5*walls[n]**2),0)
   pairs.push({one,two,u,v,U,V,area,top,base,gap,all,lead,lost,more:lost-one.lost-two.lost})
 }
 const meet=touch=>left.forEach((q,i)=>{for(let k=0;k<i;k++)join(left[k],q,touch)})
 meet()
 while(left.length>1){
   // What touches nobody comes last.
   if(!pairs.length)meet(Infinity)
   const best=pairs.reduce((a,b)=>b.more<a.more?b:a),{one,two,u,v,U,V,area}=best,gone=q=>q===one||q===two
   // Like the box of a single part it is as large as what stands in it.
   const m=(u+U)/2,n=(v+V)/2,k=max(.72,min(1,sqrt(area/((U-u)*(V-v)))))
   best.plan={x:c*m+s*n,z:c*n-s*m,w:(U-u)/2*k,l:(V-v)/2*k,a}
   pairs=pairs.filter(q=>!gone(q.one)&&!gone(q.two))
   left=left.filter(q=>!gone(q))
   for(const q of left)join(q,best)
   left.push(best)
 }
 return left[0]
}
// Two that stand side by side climb in turns, first where it helps most.
function together(one,two){
 const out=[]
 for(let i=0,k=0;;){
   const a=one[i],b=two[k]
   out.push({cost:a.cost+b.cost,wrong:a.wrong+b.wrong,one:a,two:b})
   if(i+1<one.length&&(k+1===two.length||gain(a,one[i+1])>=gain(b,two[k+1])))i++
   else if(k+1<two.length)k++
   else return out
 }
}
function rungs(map,all,box,free,rich){
 if(!box.one)return climb(map,all[box.all[0]],rich)
 const own=box.all.map(n=>all[n]),forms=together(rungs(map,all,box.one,free,rich),rungs(map,all,box.two,free,rich))
 const wrong=own.reduce((a,q)=>a+q.size*q.size*(box.lost/box.area+.15+bald(q)),0)
 return ladder(own.some(q=>q.level)||rich&&wrong>forms.at(-1).wrong||!free(box)?forms:[{cost:BOX,wrong,own,box,lead:all[box.lead]},...forms])
}
const BOX=2,takes=f=>f.takes??=f.one?takes(f.one)+takes(f.two):f.box?BOX:parts(f.lot,f.level,f.q.open)
function settle(f){
 if(f.one){settle(f.one);settle(f.two)}
 else if(f.box)for(const q of f.own){q.level=-1;if(q===f.lead)q.box=f.box}
 else{f.q.level=f.level;f.q.lot=f.lot}
}
// In most streets there is room for the best form of every house, and then nobody
// has to know the others. That is a guess too. Whoever ends up with more than
// there is room for begins again and compares them.
// apart: houses that no box stands for, because it would reach into an open room.
function share(map,list,all,aerial,stray,apart,rich=!aerial&&list.reduce((n,q)=>n+about(q.lot,max(q.want,q.level),q.open),0)<all){
 const at=new Map(list.map(q=>[q.lot.i,q])),houses=[],steps=[]
 let room=all
 for(const q of list)if(q.lot.f.block){
   const {block}=q.lot.f,own=[q]
   for(let k=0;k<block.many;k++)own.push(at.get(block.first+k))
   // Unless a landmark draws one of them.
   if(!own.every(p=>p))continue
   const plan=block.plan??=roofPlan(block.p),k=shrunk(plan),hidden=own.every(p=>!p.size)
   for(const p of own)p.told=true
   // From the street a box has to fill its place, and nowhere may it stand in
   // water or on a street where the house does not.
   const free=box=>!apart?.has(q.lot.house)&&!(q.d<170&&q.ppm>4&&(box.rail??=stray.rails(box.plan)))&&(!(q.ppm>1.4)||(aerial||hidden||box.gap<.04*box.area)&&!(box.astray??=stray.box(block.p,box.plan)))
   if(hidden&&!own.some(q=>q.lot.shed)){
     const box=block.box??={plan:{...plan,w:plan.w*k,l:plan.l*k},top:block.top,base:q.lot.base,gap:plan.error}
     if(free(box)){houses.push({q,forms:[{cost:BOX,wrong:0,own,box,lead:q}]});continue}
   }
   houses.push({q,forms:rungs(map,own,block.kin??=kin(own.map(p=>map.lots[p.lot.i]),plan),free,rich)})
 }
 for(const q of list)if(!q.told)houses.push({q,forms:climb(map,q,rich)})
 for(const h of houses){
   const {forms}=h
   h.form=forms[0];room-=takes(h.form)
   for(let k=1;k<forms.length;k++)steps.push([gain(forms[k-1],forms[k]),h,forms[k]])
 }
 steps.sort((a,b)=>b[0]-a[0]||a[1].q.d-b[1].q.d||a[1].q.lot.i-b[1].q.lot.i)
 for(const [,h,form] of steps){
   if(room<8)break
   const more=takes(form)-takes(h.form)
   if(more<=room){room-=more;h.form=form}
 }
 if(rich&&room<0)share(map,list,all,aerial,stray,apart,false)
 else for(const {form} of houses)settle(form)
}
// Raise the lots of a map into A, with at most `room` solids.
// opened: houses that a view has with more openings than the map knows.
export function raise(A,box,s,g,view,sight,room,stats,opened,stationShell,{lamps=[],seats=[],keep}={}){
 const map=survey(g),{lots,culture}=map,aerial=view.altitude||0,stray=strayed(g,map),first=A.length
 adorn(A,box,s,g,map,view,sight,min(1200,floor(room*.12)))
 const redrawn=new Set(landmarksOf(g,s.seed,map).flatMap(m=>m.redrawn))
 stats.landmarks=A.length-first
 room-=stats.landmarks
 const glazed=new Map(),arcade=new Set()
 // Budget the entire courtyard as one unit. A view cannot receive
 // half a gallery, or the opaque shell over the transmitting roof.
 if(!aerial)for(const court of map.courts){
   const {roof,wings}=court
   if(hypot(roof.X-view.x,roof.Z-view.z)-roof.reach>38||room<9600)continue
   const gallery=galleries(court,lotKey(s.seed,roof))
   if(gallery.solids.length>room*.23)continue
   room-=gallery.solids.length
   glazed.set(roof,gallery)
   for(const lot of wings)arcade.add(lot)
 }
 const hills=g.ground?.graded?(x,z)=>landAt(g,x,z):null
 if(hills)room=floor(.86*room)
 // The size of the picture that a lot makes, in pixels across.
 const list=lots.filter(lot=>!redrawn.has(lot)&&!covers(g,lot)).map(own=>{
   let lot=opened?.get(own)??own
   const d=max(1,hypot(lot.X-view.x,lot.Z-view.z)-lot.reach),up=max(0,aerial-lot.h*.7)
   const ppm=view.pixels/hypot(d,up)
   const track=ppm>4&&d<170&&!square(lot)&&(lot.besideTrack??=stray.rails(lot.plan))
   if(stationShell&&ppm>4&&d<170&&lot.f.use==='train_station')lot=stationShell(lot,g)
   // From above little is left of the height of an opening. There a house
   // shows its passages with its true walls, and walls are bought by worth.
   const tall=ppm*d/hypot(d,up),open=lot.ways!==undefined&&tall>6,wrong=ppm>1.4?stray(lot):0
   // Whoever stands within reach of the camera is never taken for hidden.
   return {lot,d,ppm,open,track,size:sight?max(sight.size[lot.i],d<36?60:0):ppm*sqrt(lot.plan.area+.3*(lot.h-lot.base)*lot.reach),level:lot.exact?3:keep?.has(own)||arcade.has(own)||track||wrong||open&&tall>(aerial?16:0)?2:0}
 }).sort((a,b)=>b.size-a.size||a.d-b.d||a.lot.i-b.lot.i)
 for(const q of list){
   const {size,ppm,d,lot}=q
   q.want=size<(aerial?9:5)?0:ppm>9&&d<170?4:size>16&&ppm>.8?3:2
   // A slope of five metres is four pixels wide from .8 on. A corner that is missing shows from about seven pixels in the square.
   if(q.want<4&&lot.plan.error*ppm*ppm<(q.want>2?20:50))q.want=q.want>2&&lot.f.roof!=='flat'&&size>30?3:0
   // Reuse the measured-city corner test across a canal. Hold the
   // near bank fixed and bound the shift to half the usual image error.
   const bank=!g.laser&&aerial&&g.canalLevel!=null&&!lot.exact&&d>80
   if((g.laser||bank)&&q.want&&q.want<4&&!q.open&&!q.track)q.lot=plain(map,lot,q.slack=slackOf(ppm,bank))
   // A room or a neighbour can require an exact roof on a house out
   // of sight. Count its equipment before even estimating the cost of
   // this view. A survey visited earlier may already know those units.
   if(g.laser&&max(q.want,q.level)>2)thingsOn(map,q.lot)
 }
 // Everything stands first. Then the true walls, the roofs and the rest, each
 // where a solid corrects most of the picture.
 const missing=({lot,level,box})=>level>1?lot.off??0:level>0?blocks(lot).error:level<0?box?.gap??0:lot.plan.error
 // A whole wall and a wing made of boxes compete for the same space.
 // Weigh the error in metres by the length of the outline in the image.
 // With a long lens this still leaves enough for the houses behind the
 // nearest row. Only stop at a wing when the second improvement costs
 // more per metre than the first one.
 function fitOutlines(){
   const bids=[]
   for(const q of list){
     const {lot,level,want,open,size}=q
     const cost=parts(lot,level,open)
     room-=cost
     if(level>=2||!want)continue
     const {area,error}=lot.plan,weight=size/sqrt(area),whole=parts(lot,2,open)
     let from=cost,wrong=error+.01*area
     if(!square(lot)&&!lot.f.open&&!lot.round){
       const wing=parts(lot,1,open),gap=blocks(lot).error+.01*area
       const benefit=(wrong-gap)/max(1,wing-from)
       if(wing<whole&&benefit>gap/max(1,whole-wing)){
         bids.push([benefit*weight,q,1,wing])
         from=wing;wrong=gap
       }
     }
     bids.push([wrong*weight/max(1,whole-from),q,2,whole])
   }
   bids.sort((a,b)=>b[0]-a[0]||a[1].d-b[1].d||a[1].lot.i-b[1].lot.i||a[2]-b[2])
   for(const [,q,level,cost] of bids){
     const more=cost-parts(q.lot,q.level,q.open)
     if(more<=room){room-=more;q.level=level}
   }
 }
 if(g.laser)share(map,list,room,aerial,stray,opened?.apart)
 else fitOutlines()
 if(!g.laser)for(let level=3;level<5;level++){
   const next=[]
   for(const q of list)if(q.want>=level&&q.level<level){
     const change=level===4?1:q.lot.f.roof==='flat'?.02:.4
     const more=parts(q.lot,level,q.open)-parts(q.lot,q.level,q.open)
     next.push([change*q.size*q.size/max(1,more),q])
   }
   next.sort((a,b)=>b[0]-a[0]||a[1].d-b[1].d||a[1].lot.i-b[1].lot.i)
   for(const [,q] of next){
     const more=parts(q.lot,level,q.open)-parts(q.lot,q.level,q.open)
     if(more<=room){room-=more;q.level=level}
   }
 }
 let wrong=0,area=0
 for(const q of list){
   const before=A.length,{plan,f}=q.lot,seen=q.size>0?plan.area:0
   if(glazed.has(q.lot)){
     const key=lotKey(s.seed,q.lot)
     const gallery=glazed.get(q.lot)
     seats.push(...gallery.seats)
     for(const piece of gallery.solids){
       piece.instance=key
       if(piece.lamp){
         piece[11]=-9-lamps.length
         lamps.push([piece[0],piece[1],piece[2],piece[11]])
       }
       A.push(piece)
     }
   }else shell(A,box,s,q,culture)
   if(hills){lift(A,before,q.lot.up);plinth(A,box,s,q,hills,g)}
   for(let i=before;i<A.length;i++)stats.roofs+=A[i][10]===200+f.roofMaterial
   stats[q.level>3?'detailed':q.level>0?'footprints':'distant']++
   area+=seen
   wrong+=min(seen,missing(q))
 }
 // The share of the built area in sight that stands on its true outline.
 stats.outline=area?1-wrong/area:1
 // Decorative solids are allocated after the district and its routes.
 // Return only built slopes so a simplified, flat roof never grows windows.
 if(!aerial&&!hills)return list.filter(q=>q.level>=3&&q.lot.f.roof==='mansard'&&q.d<180)
   .map(({lot,level})=>({lot,level,key:lotKey(s.seed,lot.of??lot),program:paintOf(lot).program}))
}
// Where the posts of a roof without walls stand: at its corners, if it stands on
// the ground.
export const canopyPosts=({posts,columns})=>posts??columns??[]
// The numbers of a painted wall that belong to the house, and one of its pieces as
// the 16 words that the kernels read. Whoever builds a storey behind it asks for them
// (dist/upstairs.js).
function paintOf(lot){
 const {f}=lot,r=rng(lot.seed),[tone,theme]=dress(f.material,f.colour,r()),cover=dress(f.roofMaterial,f.roofColour,r()),behind=programOf(f.use,lot.kind)
 return {tone,theme,cover,ink:f.colour==null?0:tone,program:behind.id+64*(f.empty?0:min(7,round(8*behind.lit))),word:wallWord(f.material,lot.style,lot.rise,lot.pitch),k:.001+.998*r(),skin:.012*r()}
}
export function paintedWall(lot,e,[from,to]){
 const {ink,program,word,k,skin}=paintOf(lot),m=(from+to)/2,yaw=atan2(-e.dz,e.dx),y0=lot.base,y1=lot.eave
 return [e.x+e.dx*m+e.nx*skin,(y0+y1)/2,e.z+e.dz*m+e.nz*skin,1,(to-from)/2+.035,(y1-y0)/2,.105,cos(yaw),sin(yaw),k,program,5,0,0,ink,word]
}
// A piece of wall without the storeys that are built in earnest: [from, to, foot, top,
// and by how much the painted wall goes on at both ends].
function unbuilt(list,bands){
 let out=list
 for(const {u0,u1,y0,y1} of bands)out=out.flatMap(p=>{
   const [u,v,y,Y,pier]=p
   if(pier||u1<=u+.01||u0>=v-.01||y1<=y+.01||y0>=Y-.01)return [p]
   return [[u,v,y,y0,pier],[u,v,y1,Y,pier],[u,u0,max(y,y0),min(Y,y1),pier,1],[u1,v,max(y,y0),min(Y,y1),pier,1]].filter(q=>q[1]-q[0]>.05&&q[3]-q[2]>.05)
 })
 return out
}
// What a house on a hill stands on: one block below a far one, walls below those of a
// near one, open where one goes in.
function plinth(A,box,s,{lot,level,size},land,g){
 const {base,f,plan,up,seed}=lot
 if(base>.5||f.open||size<3)return
 const cover=dress(f.material,f.colour,rng(seed)()),key=lotKey(s.seed,lot.of??lot),wet=(x,z)=>levelAt(g,x,z)
 if(level<2){
   const foot=min(...lot.edges.flatMap(e=>plinthOf(e,up,land,wet).map(q=>q[2])))
   if(foot<up)put(A,box,key,plan.x,(foot+up)/2+.02,plan.z,7,plan.w*fitted(lot),(up-foot)/2+.02,plan.l*fitted(lot),plan.a,...cover)
   return
 }
 for(const e of lot.edges)for(const [a,b,foot] of plinthOf(e,up,land,wet)){
   let at=a
   const wall=to=>{if(to-at>.05){const m=(at+to)/2;put(A,box,key,e.x+e.dx*m+.012*e.nx,(foot+up)/2,e.z+e.dz*m+.012*e.nz,7,(to-at)/2+.035,(up-foot)/2,.11,atan2(-e.dz,e.dx),...cover)}}
   for(const [from,to] of e.gaps??[])if(to>at&&from<b){wall(from);at=max(at,to)}
   wall(b)
 }
}
function shell(A,box,s,{lot,level,open:pass,box:whole},culture){
 // One box stands for several parts of a house.
 if(level<0&&!whole)return
 const {h,p,base,f,plan,eave}=lot
 const key=lotKey(s.seed,level<0?lot.house:lot.of??lot)
 const {tone,theme,cover,ink,program,word,k,skin}=paintOf(lot)
 const fit=fitted(lot)
 // Fronts in one line overlap a little at the party wall. A few millimetres
 // decide which one is seen there, not the order in which a ray meets them (skin).
 const blank=wallWord(f.material,0,lot.rise,lot.pitch)
 const wall=(x,y,z,w,H,l,a,face=word)=>{
   if(H<.03)return
   const closed=face===word?min(2*H,lot.shaft-y+H):0
   if(closed>.06){
     wall(x,y-H+closed/2,z,w,closed/2,l,a,blank)
     y+=closed/2;H-=closed/2
     if(H<.03)return
   }
   const q=put(A,box,key,x,y,z,1,w,H,l,a,k,program,5)
   q[14]=ink;q[15]=face
 }
 if(level<0){
   const {top,base:foot,plan:{x,z,w,l,a}}=whole
   wall(x,(foot+top)/2,z,w,(top-foot)/2,l,a)
   put(A,box,key,x,top+.03,z,7,w*.97,.05,l*.97,a,...cover)
   return
 }
 if(!f.open)for(const [x,z] of lot.columns??[])put(A,box,key,x,base/2,z,22,COLUMN,base/2,COLUMN,0,tone,theme)
 if(f.open){
   // A canopy: its deck, and posts where people do not walk into them.
   const low=underside(lot)
   if(level<2||f.roof==='flat'&&plan.error<.07*plan.area&&!lot.deck)put(A,box,key,plan.x,(low+h)/2,plan.z,7,plan.w,(h-low)/2,plan.l,plan.a,...cover)
   else if(f.roof==='flat'){
     // Its own outline: a deck, its underside and the edge between them.
     if(lot.deck)terraceFloor(A,box,key,lot,cover)
     else for(const q of roofOver(p,bare).facets){facet(A,key,q,h,cover);facet(A,key,[q[0],q[2],q[1]],low,cover)}
     for(const e of lot.edges)put(A,box,key,e.x+e.dx*e.l/2,(low+h)/2,e.z+e.dz*e.l/2,7,e.l/2,(h-low)/2-.004,.05,atan2(-e.dz,e.dx),...cover)
   }
   else{
     const made=roofOver(p,lot.top,true)
     for(const q of made.facets)facet(A,key,q,eave,cover)
     for(const q of made.turned)revolved(A,box,key,q,eave,cover)
     for(const q of made.gables)facet(A,key,q,eave,[tone,theme])
   }
   // The higher it lies the more they carry.
   const post=postRadius(low)
   if(level>1)for(const [x,z] of canopyPosts(lot))put(A,box,key,x,low/2,z,7,post,low/2,post,plan.a,.4,226)
   return
 }
 if(lot.needle){
   // Four faces that lean inwards, and a point.
   const {x,z,w,l,a}=plan,c=cos(a),d=sin(a),tip=min(.12*(h-base),2.4*min(w,l)),ring=(k,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*i*k*w+d*j*k*l,z-d*i*k*w+c*j*k*l,y]),foot=ring(1,base),top=ring(.66,h-tip),look=dress(f.colour==null?substanceId('granite-grey'):f.material,f.colour,.5)
   for(let i=0;i<4;i++){const j=(i+1)%4;facet(A,key,[foot[i],foot[j],top[j]],0,look);facet(A,key,[foot[i],top[j],top[i]],0,look);facet(A,key,[top[i],top[j],[x,z,h]],0,look)}
   return
 }
 if(isColumn(lot)){
   const {x,z,r:R}=lot.round
   put(A,box,key,x,(base+eave)/2,z,22,R,(eave-base)/2,R,0,tone,theme)
   if(h>eave+.05){
     const made=roofOver(p,lot.top)
     if(made.turned.length)for(const q of made.turned)revolved(A,box,key,q,eave,cover)
     else for(const q of made.facets)facet(A,key,q,eave,cover)
   }else if(level>1||f.roofMaterial!==f.material)put(A,box,key,x,h+.012,z,22,R*.94,.02,R*.94,0,...cover)
   return
 }
 if(level<2){
   const list=level?blocks(lot):[{...plan,w:plan.w*fit,l:plan.l*fit}],widest=max(...list.map(b=>min(b.w,b.l)))
   for(const b of list){
     wall(b.x,(base+eave)/2,b.z,b.w+skin,(eave-base)/2,b.l+skin,b.a)
     // A narrow wing carries a lower ridge.
     cap(A,box,key,lot,cover,b,f.roof==='flat'||f.roof==='mansard'?1:max(.35,min(b.w,b.l)/widest))
   }
   return
 }
 // Far away a block on a level deck stands for the roof.
 const rough=level<3&&f.roof!=='flat',block=rough&&capped(lot)
 const made=rough?roofOver(p,bare):roofOver(p,lot.top,level<4),deck=rough||f.roof==='flat'||made.failed
 // A flat roof lies behind its parapet.
 const open=()=>lot.edges.reduce((a,e)=>a+e.runs.reduce((n,[u,v,low])=>n+(low<h-.3?v-u:0),0),0)>.4*lot.edges.reduce((a,e)=>a+e.l,0)
 const drop=!deck||lot.deck?0:lot.level!==undefined?h-lot.level:level<4?0:f.parapet??(min(plan.w,plan.l)>2.2&&h-base>3&&open()?parapet(lot):0),top=deck&&!block?h:eave
 if(square(lot)&&!drop&&!pass&&!lot.deck&&!lot.banded)wall(plan.x,(base+top)/2,plan.z,plan.w+.03+skin,(top-base)/2,plan.l+.03+skin,plan.a)
 else for(const e of lot.edges)for(const [from,to,low] of e.runs){
   if(low>top-.3)continue
   // Storeys count from the foot of the building, also above a neighbour.
   const foot=low>base+.01?base+lot.rise*floor((low-base)/lot.rise+.001):base
   const pieces=around([from,to,foot],pass||lot.deck?e.gaps:null,top)
   for(const [u,v,y,Y,pier,cut] of e.bands?unbuilt(pieces,e.bands):pieces){
     if(v-u<.12&&!cut)continue
     const m=(u+v)/2,back=(pier?.135:0)-skin
     wall(e.x+e.dx*m-e.nx*back,(y+Y)/2,e.z+e.dz*m-e.nz*back,(v-u)/2+(pier||cut?0:.035),(Y-y)/2,pier?.24:.105,atan2(-e.dz,e.dx),pier?blank:word)
   }
 }
 if(pass){
   const foot=base>2.2?base:0
   // Under a terrace its floor is the ceiling, and steps lead up through it.
   for(const [x,z,l,dx,dz,own] of sides(lot)){const high=lot.deck?h-lot.deck.thick:own;wall(x,(foot+high)/2,z,l,(high-foot)/2,.1,atan2(-dz,dx),blank)}
   if(!lot.deck)for(const {x,z,dx,dz,l,left,right,high} of lot.ways){
     const m=(right-left)/2
     put(A,box,key,x+dx*l/2+dz*m,high-.14,z+dz*l/2-dx*m,7,(left+right)/2,.13,max(.1,l/2-.07),atan2(dx,dz),...finish(9,null,.45))
   }
 }
 // A deck covers the top of its walls by a centimetre, so that the two never
 // lie in one plane.
 if(base>2&&level>3)for(const q of roofOver(p,bare).facets)facet(A,key,[q[0],q[2],q[1]],base-.008,[tone,theme])
 if(lot.deck)terraceFloor(A,box,key,lot,cover)
 else if(deck)for(const q of lot.hatch?openFloor(p,[lot.hatch]):made.facets)facet(A,key,q,top-(drop||-.01),cover)
 else{
   for(const q of made.facets)facet(A,key,q,eave,cover)
   for(const q of made.gables)facet(A,key,q,eave,[ink||tone,theme])
   for(const q of made.turned)revolved(A,box,key,q,eave,cover)
 }
 if(block)cap(A,box,key,lot,cover,{...plan,w:plan.w*fit,l:plan.l*fit})
 if(level>2)for(const [x,z,w,l,a,foot,top] of lot.things??[])put(A,box,key,x,(foot+top)/2-.1,z,7,w,(top-foot)/2+.1,l,a,tone,theme)
}
// The floor of a roof that one walks on, with an opening where steps come up.
function terraceFloor(A,box,key,{h,deck},cover){
 const {thick}=deck
 for(const q of deck.floor){facet(A,key,q,h,cover);facet(A,key,[q[0],q[2],q[1]],h-thick,cover)}
 for(const [x,z,dx,dz,l,from,to] of deck.shaft)put(A,box,key,x,(from+to)/2,z,7,.03,(to-from)/2-.004,l,atan2(dx,dz),...cover)
}
function revolved(A,box,key,{x,z,y,r,h,kind},eave,cover){
 if(kind==='ball')put(A,box,key,x,eave+y,z,9,r,h,r,0,...cover)
 else put(A,box,key,x,eave+y,z,22,r,h,r,0,...cover,turned(0,1))
}
// The roof of a building that is far, or of one of its blocks: a slab, two
// slopes, a block or a dome.
function cap(A,box,key,lot,cover,{x,z,w,l,a},share=1){
 const {f,eave}=lot,rise=(lot.h-eave)*share
 if(f.roof==='flat'||rise<.25){put(A,box,key,x,eave+rise+.03,z,7,w*.97,.05,l*.97,a,...cover);return}
 if(f.roof==='mansard'){put(A,box,key,x,eave+rise/2,z,7,w-(lot.snug&1?0:min(.9,.12*w)),rise/2,l-(lot.snug&2?0:min(.9,.12*l)),a,...cover);return}
 if(f.roof==='dome'||f.roof==='onion'){const r=min(w,l);put(A,box,key,x,eave,z,9,r,rise,r,a,...cover);return}
 const c=cos(a),d=sin(a)
 if(f.roof==='pyramidal'||f.roof==='cone'){
   const q=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([u,v])=>[x+u*c+v*d,z+v*c-u*d,0]),top=[x,z,rise]
   for(let i=0;i<4;i++)facet(A,key,[q[i],q[(i+1)%4],top],eave,cover)
   return
 }
 // Two slabs that meet under the ridge, along the longer side.
 const across=l>w?w:l,along=l>w?l:w,yaw=l>w?a+PI/2:a,C=cos(yaw),D=sin(yaw)
 const slope=atan2(rise,across),thick=.09,half=hypot(rise,across)/2
 for(const side of [-1,1]){
   const v=side*(across/2),q=put(A,box,key,x+v*D,eave+rise/2-thick/2,z+v*C,7,along,thick,half,yaw,...cover)
   q[14]=side*sin(slope);q[15]=cos(slope)
 }
}
