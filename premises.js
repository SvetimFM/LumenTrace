// The rooms behind the glass of a mapped city. Every front that dist/shops.js
// has found gets the free part of its own house, side by side with its
// neighbours, as large as its trade usually needs. What the map says of a place
// decides what kind of room it is (dist/interiors.js), the rest is assumed.
//
// A room has a frame of its own: the origin on the line of the wall in the
// middle of the front, u to the right of whoever comes in, v inward, in metres.
import {interiors,kindOf} from './interiors.js?v=a24778a34563'
import {weekFrom,openAt} from './hours.js?v=a24778a34563'
import {partsOf,stepsOf} from './gates.js?v=a24778a34563'
import {mapped,footprints} from './things.js?v=a24778a34563'
import {raisedWays,pierPlaces,overhead} from './pavement.js?v=a24778a34563'
import {BODY} from './furnish.js?v=a24778a34563'
import {lotSeed,perWorld} from './architecture.js?v=a24778a34563'
import {canopyPosts,parapet,isColumn} from './fabric.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {fitHall} from './storeys.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {around,boundsOf,cellAt,put,spread} from './cells.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
const {abs,min,max,sin,cos,hypot,atan2,ceil,floor,round,imul,fround}=Math

// Where the kernels put the panes and the door of a painted front: style 20 in
// optics/facade.py and frontAt() in optics/facade.wgsl. The real front has the
// same parts in the same places, so nobody sees one take the place of the other.
export const FRONT=Object.freeze({corner:.15,pier:.12,sill:.42,drop:.72,face:.165,back:.055,door:1.9,head:.55,tall:2.7})
// Half the way across a revolving door. It stands inside the front, and the
// front keeps its opening.
export const DRUM=.93
const hash=a=>{a=imul(a^a>>>16,0x7feb352d);a=imul(a^a>>>15,0x846ca68b);return (a^a>>>16)>>>0}
const share=a=>(hash(a)>>>8)/2**24
// How wide a bay should be, as fitShops() writes it into the wall.
export const bayWidth=w=>min(3.9,max(1.35,w>4?3.2:2*w/max(1,round(2*w/2))))
const bayRow=w=>{
 const half=fround(w),room=2*half-2*FRONT.corner,pitch=.125*min(31,round(8*bayWidth(w))),n=max(1,floor(room/pitch+.5))
 return {half,n,wide:room/n,every:min(n,3)}
}
// The number of a front says which of its first bays has the door, no more.
const doorBay=(k,half,every,seed)=>floor(every*share(imul(floor(fround(997*fround(k))),70423)+imul(floor(16*half),106013)+seed|0))
export function baysOf({w,high,k,over},seed){
 // A portal has its frame of stone, and all of its opening is the door.
 if(over==='portal')return [{u:0,half:w-.02,wide:2*w,door:true,tall:high-.02}]
 const {half,n,wide,every}=bayRow(w),door=doorBay(k,half,every,seed)
 const tall=min(high-FRONT.head,FRONT.tall),hw=.5*min(FRONT.door,wide-FRONT.pier)
 // Counted from the right end, as whoever stands before the front sees it.
 return Array.from({length:n},(_,i)=>({u:half-FRONT.corner-(i+.5)*wide,half:i%every===door?hw:.5*wide-.5*FRONT.pier,wide,door:i%every===door,tall}))
}
// The door that opens, when a front has several of them: the one with the best
// way to it.
export const doorIn=(q,world,bays=baysOf(q,world))=>bays.filter(p=>p.door).sort((a,b)=>abs(a.u-q.entry)-abs(b.u-q.entry))[0]
// When its painted lamps go on and off: lampSchedule() in optics/interior.wgsl
// for the tenant behind the first four bays.
export function paintedHours({w,k,nx,nz},seed){
 const key=(floor(fround(fround(k)*10007))+seed+imul(round(32*nx),5617)+imul(round(32*nz),3671)+imul(floor(16*fround(w)),2371))|0
 const tenant=share(key+2387),late=tenant>.74?1:0
 return tenant<.071?[0,24]:[5.86+4.6*tenant+5.8*late,17.57+5.4*tenant+2.1*late]
}
// The number of a front, which decides both: the door where somebody has mapped
// it and where nothing stands in its way, the lamps as the trade needs them.
function chooseNumber(q,seed,world,clear){
 const random=rng(lotSeed(seed,0,0,541)),[open,shut]=hoursOf(q),always=shut-open>=24
 // Forty numbers, but no more than three doors to look at.
 const at={w:q.w,high:q.high,over:q.over,nx:q.nx,nz:q.nz,k:0},{half,every}=bayRow(q.w),doors=[]
 let best=null
 for(let i=0;i<40;i++){
   const k=at.k=.001+.998*random(),[a,b]=paintedHours(at,world)
   const lamps=always?(b-a<24?12:0):b-a>=24?9:1.5*abs(b-min(shut,24.8))+.4*abs(a-max(6,open))
   const [way,u]=doors[doorBay(k,half,every,world)]??=baysOf(at,world).filter(p=>p.door).map(p=>[clear(p.u)+.05*abs(p.u),p.u]).sort((a,b)=>a[0]-b[0])[0],cost=lamps+way
   if(!best||cost<best.cost)best={cost,k,u,way}
   if(cost<.7)break
 }
 return best
}
// Everything that a front needs beside its place: the kind of room behind it,
// its number, and whether there is a way in at all. Worked out when it is seen
// for the first time. A door that would open on a wall, a tree or water stays
// shut, and so does one whose step nobody could take.
const BLOCKED=20
export function openFront(q,g,world,map,country){
 if(q.interior)return q
 q.interior=kindOf(q,country)
 const seen=beforeDoors(g,world,map),wet=(x,z)=>covered(seen.water,x,z,0)
 const nearby=(cells,r)=>around(cells,q.X,q.Z,NEAR,ceil((q.w+r)/NEAR))
 const doors=nearby(seen.doors,4).filter(p=>hypot(p[0]-q.X,p[1]-q.Z)<q.w+4).map(([x,z])=>inFrame(q,[x,z,x,z])).filter(([u,v])=>abs(u)<q.w+.3&&v>-3.5&&v<.6)
 const close=(b,m)=>q.X>b[0]-m&&q.X<b[2]+m&&q.Z>b[1]-m&&q.Z<b[3]+m
 const walls=around(map.cells,q.X,q.Z,map.cell).filter(e=>e!==q.wall&&e.low<=2.2&&!e.lot.f.open&&!sameLine(q,e)).map(e=>inFrame(q,[e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l]))
 for(const [b,line] of new Set(nearby(seen.fences,6)))if(close(b,q.w+6))walls.push(inFrame(q,line))
 const posts=nearby(seen.small,BROAD+6).concat(seen.broad).filter(p=>hypot(p[0]-q.X,p[1]-q.Z)<q.w+p[2]+p[3]+6),stairs=seen.stairs.filter(p=>hypot(p.x+p.dx*p.l/2-q.X,p.z+p.dz*p.l/2-q.Z)<q.w+p.l/2+p.half+6)
 // Nobody gets up there from the side.
 const above=(x,z)=>stairs.some(p=>{const dx=x-p.x,dz=z-p.z,v=dx*p.dx+dz*p.dz;return v>-.1&&v<p.l+.1&&abs(dx*p.dz-dz*p.dx)<p.half+BODY&&p.y0+(p.y1-p.y0)*min(1,max(0,v/p.l))>.3})
 const clear=u=>{
   let cost=doors.length?.7*min(...doors.map(([k])=>abs(u-k))):.12*abs(u)
   for(const v of [.8,1.8,2.6])if(wet(...outOf(q,u,-v)))cost+=BLOCKED
   // Two metres of free ground as wide as a person between the fronts of the
   // neighbours, or it stays shut. Some houses are on the map twice, with one
   // wall in the other.
   if(walls.some(p=>crosses(p,u-.57,u+.57,-2.2,.4))||above(...outOf(q,u-.95,-.45))||above(...outOf(q,u+.95,-.45)))cost+=BLOCKED
   for(const v of [.3,.75,1.2,1.65,-.5,-1.1]){const [x,z]=outOf(q,u,-v);if(posts.some(p=>beside(p,x,z)<.42)||above(x,z)){cost+=BLOCKED;break}}
   // Better a bay in which no post stands where its leaves swing.
   if(posts.some(p=>[-1,1].some(m=>[.15,.5,.9].some(v=>beside(p,...outOf(q,u+m*.9,v))<.16))))cost+=1.5
   return cost
 }
 // Whether the way goes on from there: three metres away from the house or four
 // along it.
 const leads=u=>{
   const S=.25,free=(i,j)=>{const [x,z]=outOf(q,u+i*S,j*S);return !walls.some(p=>apart(p,u+i*S,j*S)<BODY+.1)&&!posts.some(p=>beside(p,x,z)<BODY)&&!above(x,z)}
   let straight=true
   for(let j=9;j<=13&&straight;j++)straight=free(0,-j)
   if(straight)return true
   const seen=new Set([-6*64]),queue=[[0,-6]]
   for(const [i,j] of queue){
     if(j<-12||abs(i)>16)return true
     for(const [a,b] of [[i+1,j],[i-1,j],[i,j-1],[i,j+1]]){
       const k=b*64+a
       if(b>-3||seen.has(k))continue
       seen.add(k);if(free(a,b))queue.push([a,b])
     }
   }
   return false
 }
 const best=chooseNumber(q,q.seed,world,clear)
 q.k=best.k;q.entry=best.u;q.blocked=best.way>=BLOCKED/2||!leads(best.u)
 return q
}
// Some houses are on the map twice, one wall in the other: both open there.
export function sameLine(q,e){
 if(abs(e.nx*q.nx+e.nz*q.nz)<.998)return false
 const [u,v,U,V]=inFrame(q,[e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l])
 return abs(v)<.25&&abs(V)<.25&&u<q.w-.05&&U>.05-q.w
}
const NEAR=12,BROAD=3
const beforeDoors=perWorld((g,world,map)=>{
 const flat=footprints(mapped.kept(g,world)?.list??[]),posts=(g.things?.tree??[]).map(([x,z])=>[x,z,.2,.2,1,0])
 for(let i=0;i<flat.length;i+=6)posts.push(flat.slice(i,i+6))
 for(const lot of map.lots)if(lot.f.open)posts.push(...canopyPosts(lot).map(([x,z])=>[x,z,.09,.09,cos(lot.plan.a),sin(lot.plan.a)]))
 for(const [x,z,w,c,s] of pierPlaces(g,map))posts.push([x,z,w,w,c,s])
 const trees=g.things?.tree??[]
 // Walls, fences and hedges of the map stand in the way as a house does.
 const lines=(g.edges??[]).filter(([kind])=>!/^(?:kerb|tree_row|platform|pier)$/.test(kind)).flatMap(([,,p])=>Array.from({length:p.length/2-1},(_,i)=>p.slice(2*i,2*i+4))).map(p=>[boundsOf(p),p])
 // Every front asks what stands before it, so all but the broad things lie in
 // cells.
 const small=new Map(),broad=[],doors=new Map(),fences=new Map()
 for(const p of posts)if(p[2]+p[3]<BROAD)put(small,cellAt(p[0],p[1],NEAR),p);else broad.push(p)
 for(const p of g.things?.entrance??[])put(doors,cellAt(p[0],p[1],NEAR),p)
 for(const q of lines)spread(fences,...q[0],NEAR,q)
 return {water:polyBounds(g.water),doors,posts,small,broad,fences,trees,above:overhead(g,map),stairs:raisedWays(g,map).spans.filter(p=>max(p.y0,p.y1)>.3)}
})
// How far a point is from a thing on the ground: [x,z,half,half,cos,sin].
const beside=(p,x,z)=>{const dx=x-p[0],dz=z-p[1],c=p[4],s=p[5];return hypot(max(0,abs(dx*c-dz*s)-p[2]),max(0,abs(dx*s+dz*c)-p[3]))}

// Opening hours: as the map has them for this door, or else usual ones of the
// trade in that country, with half an hour to and fro.
function usual(q){
 const {hours,closed}=interiors[q.interior],shift=.5*(floor(3*rng(lotSeed(q.seed,0,0,542))())-1)
 const span=hours[1]-hours[0]>=24?[0,24]:[hours[0]+shift,hours[1]+shift]
 return Array.from({length:7},(_,day)=>span[1]-span[0]<24&&closed?.includes(day)?[]:[span])
}
const weekOf=q=>q.week??=weekFrom(q.facts?.hours)??usual(q)
// From when to when on a day in the middle of the week, on a clock that runs on
// after midnight.
export function hoursOf(q){
 const week=weekOf(q),day=week[3].length?week[3]:week.find(list=>list.length)
 return day?[day[0][0],Math.max(...day.map(span=>span[1]))]:[0,0]
}
export const isOpen=(q,hour,weekday)=>openAt(weekOf(q),hour,weekday)

// A front with a door in it, not a plate beside one or a sign upstairs.
export const hasDoor=q=>q.over==='fascia'||q.over==='canopy'||q.over==='portal'
const LINE=.17 // from the line of a wall to the plaster inside
// Half of a wall and a little more: plaster nearer to its line than that has the
// outside of the house showing through. A wall right beside the glass may stand
// at a slant, and the plaster gives way to it as far as there is no glass.
const FACE=.106,GIVE=[0,.04,.08,.12]
// What a room keeps from the middle of a tree. Under a way that runs lower than
// STEPS above the street there is no room at all, under a higher one a lower one.
const TRUNK=.55,STEPS=2.5
// The free part of a house behind each of its fronts. `fronts` and `of` know a house
// that a laser found in steps as one.
export const settleRooms=perWorld((g,world,map,shops)=>{
 const {country}=shops,fronts=new Map(),done=new Map()
 for(const q of shops.every)if(q.wall&&hasDoor(q)){
   const house=q.lot.house??q.lot,own=fronts.get(house)
   if(own)own.push(q);else fronts.set(house,[q])
 }
 const of=lot=>{
   const house=lot.house??lot
   if(!done.has(house))done.set(house,allot(map,world,house,fronts,q=>openFront(q,g,world,map,country),country,beforeDoors(g,world,map),of))
   return done.get(house)
 }
 return {fronts,country,of}
})
function allot(map,world,house,every,opened,country,{posts,trees,above},of){
 const lines=[],line=(...a)=>lines.push(a),fronts=(every.get(house)??[]).map(opened).sort((a,b)=>!!b.facts?.house-!!a.facts?.house)
 if(!fronts.length)return []
 // The nave of a church goes through all parts of its building, and any other room
 // through the steps of its house. What stands between two of them is no wall.
 const nave=fronts.find(q=>q.gate?.whole),doors=[...new Set(fronts.map(q=>q.lot))]
 const all=nave?[...new Set([...(nave.parts??partsOf(map,nave.lot)),...doors])]:stepsOf(map,doors[0],doors),within=(x,z)=>all.some(p=>inside(x,z,p.p))
 const close=(x,z,r)=>all.some(p=>hypot(x-p.X,z-p.Z)<p.reach+r)
 for(const p of all)for(const e of p.edges)for(const [from,to] of outward(e,p,all))line(e.x+e.dx*from,e.z+e.dz*from,e.x+e.dx*to,e.z+e.dz*to)
 // Shops in the other parts keep their rooms.
 for(const p of new Set(all.map(p=>p.house??p)))if(p!==house){
   const others=(every.get(p)??[]).map(opened),whole=others.some(q=>q.gate?.whole)
   if(!whole)for(const {q,a,b,d} of of(p))ring(line,[[a-.1,.5],[b+.1,.5],[b+.1,d+.1],[a-.1,d+.1]].map(([u,v])=>outOf(q,u,v)))
   else for(const q of others)if(!q.gate||q.i<fronts[0].i){
     const w=q.w+.4,deep=q.gate?9:interiors[q.interior].size[2]
     ring(line,[[-w,.5],[w,.5],[w,deep],[-w,deep]].map(([u,v])=>outOf(q,u,v)))
   }
 }
 for(const p of all)for(const {x,z,dx,dz,l,left,right} of p.ways??[])ring(line,[[0,-left],[l,-left],[l,right],[0,right]].map(([a,b])=>[x+dx*a+dz*b,z+dz*a-dx*b]))
 // Nor is there a tree in it, a turret, or a flight of steps that the map leads
 // through the house.
 for(const [x,z] of trees)if(close(x,z,9))ring(line,box(x,z,1,0,TRUNK,TRUNK))
 for(const p of all)if(isColumn(p))for(const e of p.edges)line(e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l)
 const over=above.filter(q=>close(q.x+q.dx*q.l/2,q.z+q.dz*q.l/2,q.l/2+q.half+9))
 for(const q of over)if(q.low<STEPS)ring(line,box(q.x+q.dx*q.l/2,q.z+q.dz*q.l/2,q.dx,q.dz,q.l/2,q.half))
 const near=new Set(all.flatMap(p=>[...around(map.cells,p.X,p.Z,map.cell,ceil(p.reach/map.cell))]))
 for(const e of near)if(!all.includes(e.lot)&&e.lot.base<3&&!e.lot.f.open)line(e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l)
 const rooms=fronts.map(q=>{
   // The leaves of a portal need the wall beside them when they stand open.
   const kind=interiors[q.interior],random=rng(lotSeed(q.seed,0,0,543)),[w0,w1,d0,d1]=kind.size,half=q.w+(q.over==='portal'?.12:-.02)
   const room={q,kind,x:q.X,z:q.Z,yaw:atan2(-q.nx,-q.nz),a:-half,b:half,d:0,want:[w0+(w1-w0)*random(),d0+(d1-d0)*random()]}
   room.local=lines.map(p=>inFrame(q,p)).filter(p=>max(p[1],p[3])>.07)
   return room
 })
 const holds=({q,a,b,d},x,z)=>{const X=x-q.X,Z=z-q.Z,u=-q.nz*X+q.nx*Z,v=-q.nx*X-q.nz*Z;return u>a-LINE&&u<b+LINE&&v>0&&v<d+LINE}
 // First everybody gets what lies right behind the own glass.
 const others=room=>rooms.filter(o=>o!==room&&o.d>0).flatMap(o=>{
   const c=[[o.a,.45],[o.b,.45],[o.b,o.d],[o.a,o.d]].map(([u,v])=>outOf(o.q,u,v)),out=[]
   ring((...p)=>out.push(inFrame(room.q,p)),c)
   return out
 })
 // How deep a room can be with its side walls at a and b. Beside a front the
 // next shop begins at once, further on there is a wall between the two.
 const depth=(room,near,a,b)=>{
   const {q,local}=room
   // Nor does it begin behind the wall of another room, whose door is around the corner.
   for(const u of [a+.27,(a+b)/2,b-.27]){const p=outOf(q,u,.6);if(!within(...p)||rooms.some(o=>o!==room&&o.d&&holds(o,...p)))return 0}
   // Beside the own front the wall may stand back a little, and shows as well.
   const half=q.w-.02
   return min(free(local,a-FACE,b+FACE),free(local,a-FACE,-half,.07),free(local,half,b+FACE,.07),free(near,a<-q.w-.13?a-LINE:a,b>q.w+.13?b+LINE:b))-LINE
 }
 for(const room of rooms){
   const {a,b}=room,near=others(room);let best=0
   for(const l of GIVE)for(const r of GIVE){
     const d=min(4,depth(room,near,a+l,b-r)),worth=d-2*(l+r)
     if(d>=2.6&&worth>best){best=worth;room.a=a+l;room.b=b-r;room.d=d}
   }
 }
 // Then the rooms grow, by turns to both sides, as far as the trade wants.
 for(const room of rooms)if(room.d){
   const near=others(room),own=room.d,wide=room.b-room.a,step=.4
   let deep=min(room.want[1],depth(room,near,room.a,room.b)),left=true,right=true
   for(let i=0;i<60&&(left||right)&&room.b-room.a<room.want[0];i++){
     const side=i%2?left:right
     if(!side)continue
     const a=room.a-(i%2?step:0),b=room.b+(i%2?0:step),d=min(room.want[1],depth(room,near,a,b))
     if(d>=max(3,.75*deep)){room.a=a;room.b=b;deep=d}
     else if(i%2)left=false;else right=false
   }
   room.d=room.b-room.a>wide?deep:max(own,deep)
 }
 return rooms.filter(room=>{
   if(room.d&&room.q.facts?.house){
     const {q}=room
     fitHall(room,q.lot.edges.map(e=>inFrame(q,[e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l])))
   }
   room.through=all.length>1&&room.d?between(room,all):[]
   if(!finish(room,world,country,over))return false
   // Nobody comes in where a shaft of the map stands right behind the door.
   const u=room.door?.u??0,way=.35
   return (room.standing=standingIn(room,posts)).every(r=>r[0]>u+way||r[1]<u-way||r[2]>1.4)
 })
}
// The pieces of a wall behind which a house ends: [from, to]. Its parts stand side by
// side, or one in the other. Between two of them can be a crack as wide as a hand.
function outward(e,own,all){
 if(all.length<2)return [[0,e.l]]
 const x=e.x+e.nx*.3,z=e.z+e.nz*.3,at=[0,e.l],out=[]
 for(const o of all)if(o!==own)for(const k of o.edges){
   const D=e.dx*k.dz-e.dz*k.dx
   if(abs(D)<1e-9)continue
   const u=((k.x-x)*k.dz-(k.z-z)*k.dx)/D,v=((k.x-x)*e.dz-(k.z-z)*e.dx)/D
   if(u>0&&u<e.l&&v>=0&&v<=k.l)at.push(u)
 }
 at.sort((a,b)=>a-b)
 for(let i=1;i<at.length;i++){
   const a=at[i-1],b=at[i],m=(a+b)/2
   if(b-a<1e-6||all.some(o=>o!==own&&inside(x+e.dx*m,z+e.dz*m,o.p)))continue
   if(out.length&&out.at(-1)[1]>a-1e-6)out.at(-1)[1]=b;else out.push([a,b])
 }
 return out.filter(([a,b])=>b-a>.2)
}
// What the map has inside of the room, such as a lift: [from, to, from, to] in the
// frame of the room.
const standingIn=({q,a,b,d},posts)=>posts.filter(p=>hypot(p[0]-q.X,p[1]-q.Z)<40).map(([X,Z,w,l,c,s])=>{
 const at=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([i,j])=>[X+i*c+j*s-q.X,Z-i*s+j*c-q.Z]),u=at.map(([x,z])=>-q.nz*x+q.nx*z),v=at.map(([x,z])=>-(q.nx*x+q.nz*z))
 return [min(...u),max(...u),min(...v),max(...v)]
}).filter(r=>r[1]>a&&r[0]<b&&r[3]>.2&&r[2]<d)
// The walls between the parts of a building that a hall takes away: [part, number
// of the wall, from, to].
function between({q,a,b,d},all){
 const out=[]
 for(const p of all)for(const [i,e] of p.edges.entries()){
   const x=e.x-q.X,z=e.z-q.Z,u=-q.nz*x+q.nx*z,v=-(q.nx*x+q.nz*z),U=-q.nz*e.dx+q.nx*e.dz,V=-(q.nx*e.dx+q.nz*e.dz)
   let from=0,to=e.l
   for(const [at,go,least,most] of [[u,U,a-.1,b+.1],[v,V,.2,d+.1]]){
     if(abs(go)<1e-6){if(at<least||at>most)to=-1;continue}
     const k=(least-at)/go,m=(most-at)/go
     from=max(from,min(k,m));to=min(to,max(k,m))
   }
   if(to-from>.1)out.push([p,i,from,to])
 }
 return out
}
// The inner faces of the walls, the ceiling and the door.
function finish(room,world,country,over){
 const {q,kind}=room,{lot}=q
 if(!room.d||room.b-room.a<2)return false
 room.lot=lot;room.seed=q.seed
 // A hall goes up to the roof, other rooms to the next floor. A flat roof lies
 // lower than the top of its walls. The lowest part of the house over a room
 // decides, and a wall that only touches its side is over none of it.
 const parts=new Set([lot,...room.through.filter(([p,i,from,to])=>{
   const e=p.edges[i],[u,v]=within(q,e.x+e.dx*(from+to)/2,e.z+e.dz*(from+to)/2)
   return u>room.a+.15&&u<room.b-.15&&v<room.d-.15
 }).map(([p])=>p)])
 // In a high storey the front is high too, and nobody hangs a ceiling across its glass.
 // A front that is higher than the storeys above it has a higher storey behind it.
 room.glass=q.over==='portal'?q.high:q.high-FRONT.drop
 room.top=kind.tall?kind.ceiling:min(max(kind.ceiling,room.glass-.3),max(lot.rise-.22,q.high-.3))
 for(const p of parts)room.top=min(room.top,p.eave-p.base-max(kind.tall?.4:.3,p.h-p.base>3?parapet(p)+.12:0))
 for(const p of over)if(crossing(room,p))room.top=min(room.top,p.low-lot.base-.08)
 if(room.top<max(2.25,room.glass-.35))return false
 room.bays=baysOf(q,world)
 room.door=doorIn(q,world,room.bays)
 // Two paints of the frames, by the number of the front as in the kernels.
 room.iron=share(imul(floor(fround(997*fround(q.k))),70423)+imul(3,106013)+world|0)<.4?0x24392c:0x26292b
 room.way=wayOf(room,country)
 if(room.way==='revolve')room.door.deep=2*DRUM+.9
 return room.door.half>=.42
}
// How a door opens: what the kind of place says, everywhere or by country, or
// what is usual there. A drum needs its full width and room behind it.
function wayOf({kind,door,d},country){
 const said=typeof kind.door==='string'?kind.door:kind.door?.[country]??kind.door?.else,way=said??(country==='jp'?'slide':'hinge')
 return way!=='revolve'||door.half>=DRUM+.01&&door.tall>=2.3&&d>=2*DRUM+3?way:'slide'
}
// The corners of a rectangle along (dx,dz).
const box=(x,z,dx,dz,l,w)=>[[-l,-w],[l,-w],[l,w],[-l,w]].map(([a,b])=>[x+dx*a+dz*b,z+dz*a-dx*b])
// Whether something of that plan crosses the floor of a room, by more than `m`.
export function crossing({q,a,b,d},{x,z,dx,dz,l,half},m=0){
 const at=box(x+dx*l/2,z+dz*l/2,dx,dz,l/2,half).map(([X,Z])=>within(q,X,Z)),u=at.map(p=>p[0]),v=at.map(p=>p[1])
 if(max(...u)<a+m||min(...u)>b-m||max(...v)<.17+m||min(...v)>d-m)return false
 const [X,Z]=outOf(q,(a+b)/2,(d+.17)/2),along=(X-x)*dx+(Z-z)*dz-l/2,aside=(X-x)*dz-(Z-z)*dx,c=abs(dx*q.nx+dz*q.nz),s=abs(dx*q.nz-dz*q.nx),w=(b-a)/2-m,h=(d-.17)/2-m
 return abs(along)<l/2+c*h+s*w&&abs(aside)<half+s*h+c*w
}
const ring=(line,c)=>c.forEach(([x,z],i)=>{const [X,Z]=c[(i+1)%c.length];line(x,z,X,Z)})
const inFrame=({X,Z,nx,nz},line)=>{
 const ax=line[0],az=line[1],bx=line[2],bz=line[3],u=-nz*(ax-X)+nx*(az-Z),v=-(nx*(ax-X)+nz*(az-Z)),U=-nz*(bx-X)+nx*(bz-Z),V=-(nx*(bx-X)+nz*(bz-Z))
 return u>U?[U,V,u,v]:[u,v,U,V]
}
export const outOf=({X,Z,nx,nz},u,v)=>[X-nz*u-nx*v,Z+nx*u-nz*v]
// The place of a point in the frame of a room.
export const within=({X,Z,nx,nz},x,z)=>[-nz*(x-X)+nx*(z-Z),-(nx*(x-X)+nz*(z-Z))]
// How far a point is from a line.
const apart=(line,u,v)=>{const a=line[0],b=line[1],x=line[2]-a,y=line[3]-b,t=min(1,max(0,((u-a)*x+(v-b)*y)/(x*x+y*y||1)));return hypot(a+x*t-u,b+y*t-v)}
// The part of a line within a strip from a to b: its least and its most v.
function clipped(line,a,b){
 let u=line[0],v=line[1],U=line[2],V=line[3]
 if(U<=a||u>=b)return null
 if(u<a){v+=(V-v)*(a-u)/(U-u);u=a}
 if(U>b)V=v+(V-v)*(b-u)/(U-u)
 return v<V?[v,V]:[V,v]
}
const crosses=(line,a,b,from,to)=>{const p=clipped(line,a,b);return !!p&&p[1]>from&&p[0]<to}
// How deep a strip from a to b is before the first line that crosses it, apart
// from what lies in the wall of the front.
function free(lines,a,b,front=.45){
 let deep=60
 if(b>a)for(const line of lines){
   // As clipped() has it, without a pair for each of them.
   const U=line[2]
   let u=line[0],v=line[1],V=line[3]
   if(U<=a||u>=b)continue
   if(u<a){v+=(V-v)*(a-u)/(U-u);u=a}
   if(U>b)V=v+(V-v)*(b-u)/(U-u)
   if(max(v,V)>=front)deep=min(deep,max(0,min(v,V)))
 }
 return deep
}
