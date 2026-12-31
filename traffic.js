// Metres, seconds and radians. Paths give free-flow positions. The contact
// solver owns the positions and velocities consumed by every rendering path.
import {floorAt} from './pavement.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {levelAt} from './water-levels.js?v=a24778a34563'
import {inPassage} from './passages.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,covering,put as file} from './cells.js?v=a24778a34563'
import {extents,inTheWay} from './solids.js?v=a24778a34563'
import {barriers} from './lettering.js?v=a24778a34563'
import {wallsOf,madeKey} from './made.js?v=a24778a34563'
import {halfSizes} from './stage.js?v=a24778a34563'
import {vehicles} from './vehicles.js?v=a24778a34563'
import {startWalk,walkOn} from './gait.js?v=a24778a34563'
import {startDog,goOn} from './dogs.js?v=a24778a34563'
import {gap,separate,overlap,around} from './contact.js?v=a24778a34563'
import {drive,place,seat,recall,record,pullOf,strip,LONG} from './driving.js?v=a24778a34563'
import {sway} from './sway.js?v=a24778a34563'
import {wayOf} from './ways.js?v=a24778a34563'
import {keepTo,through,lagOf,onLap,overRoad,placeOn,roomAt} from './footways.js?v=a24778a34563'
import {abreast,behind,farOf} from './company.js?v=a24778a34563'
import {shelterOf} from './weather.js?v=a24778a34563'
import {roadProfile} from './traffic-weather.js?v=a24778a34563'
import {tyreField,longBytes} from './tyre-tracks.js?v=a24778a34563'
import {afloat} from './wakes.js?v=a24778a34563'
import {seatLoad} from './bench.js?v=a24778a34563'
import {hullPressure} from './hull-pressure.js?v=a24778a34563'
import {roadsideKey,roadsideWalls} from './roadside.js?v=a24778a34563'
import {tapeOf,active,lay,outline,stands,ahead as onwards} from './driven.js?v=a24778a34563'
export {gap,separate}
const {abs,min,max,sqrt,hypot,floor,cos,sin,atan2,fround,PI}=Math
const mod=(t,n)=>t-floor(t/n)*n
const cell=x=>floor(x/6)
// Local contact grid, shared with the immutable travel chart. Keep the
// frequent cells in one dense index, with exact sparse addresses outside
// the resident square. Touched buckets are reused between substeps.
// The order inside a cell is part of the solver. Preserve moving bodies,
// then permanent walls, then authored obstacles, including at the edge.
const half=96,stride=2*half
function slot(grid,i,j,create){
 const local=i>=-half&&i<half&&j>=-half&&j<half
 const k=local?(i+half)*stride+j+half:i+','+j
 let c=local?grid.near[k]:grid.far.get(k)
 if(!c&&create){
   c={fixed:[],moving:[],props:[],road:[]}
   if(local)grid.near[k]=c
   else grid.far.set(k,c)
 }
 return c
}
function put(grid,i,j,o,kind='moving'){
 const c=slot(grid,i,j,true)
 if((kind==='moving'||kind==='props')&&!c.moving.length&&!c.props.length)grid.used.push(c)
 c[kind].push(o)
}
function box(grid,x,z,w,l,c,d,top=2,kind='props'){
 const body={x,z,w,l,c,d,top,stamp:0}
 const a=w*abs(c)+l*abs(d),b=l*abs(c)+w*abs(d)
 for(let i=cell(x-a);i<=cell(x+a);i++)for(let j=cell(z-b);j<=cell(z+b);j++)put(grid,i,j,body,kind)
}
function boundaries(city){
 const map={near:new Array(stride*stride),far:new Map(),used:[]},tree=city.static
 for(const path of city.routes??[])for(const e of path.tx){
   const c=cos(e.a),d=sin(e.a),l=e.l/2
   box(map,e.x+d*l,e.z+c*l,.56*(e.w??path.w),l+.3,c,d,0,'road')
 }
 for(const {box:b} of city.plan?.parked??[])box(map,b.x,b.z,b.w,b.l,b.c,b.d,2,'fixed')
 if(city.boundaries){
   const a=city.boundaries
   for(let i=0;i<a.length;i+=6)box(map,a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],2,'fixed')
   return map
 }
 for(let k=tree[1];k<tree.length;k+=16){
   // The tapered trunk is a type-9 volume rather than a box. Reserve
   // the low stem only. Elevated limbs and leaf volumes are passable.
   if(tree[k+3]===9&&tree[k+10]>=126&&tree[k+10]<=128){
     if(tree[k+1]+tree[k+5]<.26||tree[k+1]-tree[k+5]>1.8||tree[k+4]<.06)continue
     box(map,tree[k],tree[k+2],tree[k+4],tree[k+6],1,0,2,'fixed')
     continue
   }
   const [w,h,l]=extents(tree,k)
   if((tree[k+3]!==1&&!inTheWay(tree[k+3]))||tree[k+1]-h>2.2||tree[k+1]+h<.12)continue
   box(map,tree[k],tree[k+2],w,l,tree[k+7],tree[k+8],tree[k+1]+h,'fixed')
 }
 return map
}
// Kerbs, steps and squares of a mapped city lift whoever walks there. The
// solver knows nothing of it: a view lays its floor, and each foot stands on
// that one. map: where the land and the waters have heights of their own, whoever is on
// a bridge stands on that, and a boat lies as high as its water.
export function stand(floor,list,map,scene,live=false){
 const land=map?.ground?.y?map.ground:null
 const boats=[]
 for(const a of list)if(a.car){
   if(vehicles[a.kind].plan==='boat'){
     if(map?.canalLevel!=null)a.lift=map.canalLevel
     else if(land)a.lift=levelAt(map,a.x,a.z)??0
     a.trim=seatLoad(scene,a,vehicles[a.kind])
     boats.push(a)
   }
   else if(a.free&&land)stands(a,land)
 }else if(!(a.ground&&a.floor===floor)){
   a.floor=floor
   // The paint of a crossing and the deck of a bridge lie a little higher.
   // The goal can be a few steps ahead, and a restored checkpoint has
   // already charged this tick's delay to its clock. Use the position
   // actually reached on the path for the height in either case.
   const route=a.route??{},lap=route.lap
   const at=lap&&a.step?onLap(lap,a.step.p[a.i+20]):null
   const high=at?at[4]:route.high,over=at?at[3]:route.over,bridge=at?lap.route!=null&&over:route.bridge
   const least=bridge?.071:route.crossing?.045:.003
   // Steps and bridges are laid near the camera only. Further away their height is
   // that of the way over them.
   const paved=high?(x,z)=>{const y=floor?floorAt(floor,x,z,high+.45):0;return y>high-.5?y:high}:(x,z)=>max(least,floor?floorAt(floor,x,z):0)
   a.ground=!land?paved:bridge||over?(x,z)=>max(paved(x,z)+heightAt(land,x,z),heightAt(land,x,z,Infinity)):(x,z)=>paved(x,z)+heightAt(land,x,z)
 }
 if(boats.length)afloat(boats,boats[0].step?.time??0,hullPressure(scene),live)
 return list
}
// For each participant: seed, x, z, how far a vehicle has come on its way or how
// many seconds a walker is behind the clock, speed, both velocities and whether
// they are there (2: there was no room for a walker at the start, 3: a vehicle is
// out of the map), then ten numbers of its own kind: gait.js has those of whoever
// walks, driving.js those of whatever drives. The last two say how far somebody has
// turned a shoulder forward to get through a crowd, and how long they have waited at
// the kerb.
export const STRIDE=22
// Neither in a house nor in the water.
export function poolAt(city,x,z){
 for(const t of nearby(city.water,x,z))if(x>t.x&&x<t.X&&z>t.z&&z<t.Z&&inside(x,z,t.p))return t.level??0
}
export function dryAt(city,x,z,bridge){
 const over=t=>x>t.x&&x<t.X&&z>t.z&&z<t.Z&&inside(x,z,t.p)
 if(nearby(city.houses,x,z).some(t=>over(t)&&!inPassage(t,x,z)))return false
 return !!bridge||!nearby(city.water,x,z).some(over)
}
// Those of a list of outlines that may lie over a place. A plan asks a million times.
const outlines=new WeakMap(),PLOT=32,none=[],hold=v=>max(-2000,min(2000,v))
function nearby(list,x,z){
 if(!list)return none
 let cells=outlines.get(list)
 if(!cells){
   outlines.set(list,cells=new Map())
   for(const t of list)for(const k of covering(hold(t.x),hold(t.z),hold(t.X),hold(t.Z),PLOT))file(cells,k,t)
 }
 return cells.get(cellAt(hold(x),hold(z),PLOT))??none
}
// Does anything stand there for good? above: how high over the ground one walks, for
// what stands under a bridge is in nobody's way up there.
export function clearOf(city,x,z,radius,above=0){
 const bins=city.walls??=boundaries(city),p={x,z,radius},i1=cell(x+radius),j1=cell(z+radius)
 for(let i=cell(x-radius);i<=i1;i++)for(let j=cell(z-radius);j<=j1;j++)
   for(const b of slot(bins,i,j,false)?.fixed??[])if(b.top>above&&overlap(b,p))return false
 return true
}
// Is there nothing that stands for good where somebody wants to put a box? own: the
// thing that it belongs to.
export function boxFree(city,box,own){
 const bins=city.walls??=boundaries(city),u=box.w*abs(box.c)+box.l*abs(box.d),v=box.l*abs(box.c)+box.w*abs(box.d)
 for(let i=cell(box.x-u);i<=cell(box.x+u);i++)for(let j=cell(box.z-v);j<=cell(box.z+v);j++)
   for(const b of slot(bins,i,j,false)?.fixed??[])if(overlap(b,box)&&!(own&&abs(b.x-own.x)+abs(b.z-own.z)<1e-3))return false
 return true
}
// Between two kerbs?
export function onRoad(city,x,z){
 const list=slot(city.walls??=boundaries(city),cell(x),cell(z),false)?.road
 if(list)for(const b of list){
   const X=x-b.x,Z=z-b.z
   if(abs(X*b.c-Z*b.d)<b.w&&abs(X*b.d+Z*b.c)<b.l)return true
 }
 return false
}
// Is there room for somebody: dry, and nothing in the way?
export const roomFor=(city,x,z,radius,bridge)=>clearOf(city,x,z,radius)&&dryAt(city,x,z,bridge)
// How much slower people are in a crowd of so many on a square metre (Weidmann
// 1993).
const crowded=n=>n<.4?1:max(.05,1-Math.exp(-1.913*(1/n-1/5.4)))
// How far behind a goal that goes on at this speed somebody stays, after a step of an
// eighth of a second.
const lagAt=v=>max(0,v*v/4.8-v/8)
// How far ahead a goal has to be for somebody to go at this speed.
const ahead=v=>v*v/4.8
// The velocities among which somebody chooses whose way is not free, the cheapest
// first: how much of the speed to keep ahead and to the right, and what that costs.
// People rather go a little aside than slower, and on equal terms to the side that
// they keep to: the first list is for the right, the second for the left.
const wishes=[1,-1].map(side=>[0,.16,-.16,.35,-.35,.65,-.65,1.1,-1.1,1.6,-1.6].flatMap(turn=>[1,.72,.45,.2].map(pace=>{
 const u=pace*cos(turn),v=side*pace*sin(turn)
 return {u,v,turn,cost:hypot(1.5*(1-u),v)+(turn<0?.05:0)}
})).concat({u:0,v:0,turn:0,cost:1.5}).sort((a,b)=>a.cost-b.cost))
// What stands in the way, as one word. A step goes on from the last one only if it is the same.
export const obstaclesKey=s=>JSON.stringify([s.walker,s.objects,shelterOf(s),s.roadside?roadsideKey(s):madeKey(s)])
export function resolveTraffic(s,city,queue,trailBytes=0){
 if(!queue.length){s.transit=null;return city.bodies=[]}
 const bins=city.walls??=boundaries(city)
 for(const c of bins.used)c.moving.length=c.props.length=0
 bins.used.length=0
 const [cx,cy,cz]=s.walker??[0,Infinity,0]
 for(const o of s.objects){
   if(barriers(o,(...shape)=>box(bins,...shape)))continue
   const [w,h,l]=halfSizes(o)
   if(o.y-h<2.2&&o.y+h>.08)box(bins,o.x,o.z,w,l,cos(o.angle),sin(o.angle),o.y+h)
 }
 // What somebody has made stands in the way like anything else.
 if(s.roadside)roadsideWalls(s,(...shape)=>box(bins,...shape))
 else wallsOf(s,(...shape)=>box(bins,...shape))
 if(cy<2.4)put(bins,cell(cx),cell(cz),{x:cx,z:cz,c:1,d:0,w:.35,l:.35,radius:.35})
 const prev=s.transit,key=[s.key,s.seed,s.people,s.traffic].join('/')
 const tile=[city.view?.x,city.view?.z].join('/')
 const delta=prev?.key===key?s.time-prev.time:Infinity
 // In single precision: thirty micrometres at the edge of a map, and twice as many
 // checkpoints. Whoever is solved goes on from what is written here.
 // The worker transfers this buffer once, including any short motion histories.
 const count=queue.at(-1).id+1,bytes=count*STRIDE*4
 const surface=roadProfile(s)
 let extra=0
 if(trailBytes)for(const a of queue)if(a.car&&(surface.snowy||vehicles[a.kind??a.route?.kind]?.plan==='boat'))extra+=longBytes
 const buffer=new ArrayBuffer(bytes+count*trailBytes+extra),data=new Float32Array(buffer,0,count*STRIDE),cars=[],people=[],out=[],neighbors=[]
 let old=delta>=0&&delta<=.5?prev.data:null
 const dt=old?delta:0,reordered=old&&tile!==prev.tile
 // A new detail tile reorders streets by current distance. Match the
 // unchanged streams once on that boundary to preserve existing queues.
 if(reordered){
   const positions=new Map(),mapped=new Float32Array(data.length)
   for(let i=0;i<old.length;i+=STRIDE)if(old[i+7])positions.set(old[i],i)
   for(const a of queue){
     const i=positions.get(fround(a.seed))
     if(i!==undefined)mapped.set(old.subarray(i,i+STRIDE),a.id*STRIDE)
   }
   old=mapped
 }
 // Somebody has a place, with what they push or pull.
 function settle(a){
   const b=a.cart
   put(bins,cell(a.x),cell(a.z),a)
   if(b){b.vx=a.vx??0;b.vz=a.vz??0;b.speed=a.speed;put(bins,cell(b.x),cell(b.z),b)}
 }
 // Has somebody left the kerb? A crossing can lead over ground beside the streets
 // where vehicles turn.
 function away({x,z,route}){
   if(route?.way){
     const [[X,Z],[U,V]]=route.way,l=hypot(U-X,V-Z),t=((x-X)*(U-X)+(z-Z)*(V-Z))/l
     return t>.1&&t<l-.1
   }
   return !!route?.lap?.roads.length&&onRoad(city,x,z)
 }
 const obstacles=obstaclesKey(s)
 const replay=dt===0&&old&&!reordered&&obstacles===prev.obstacles,visitors=[]
 for(let i=0;i<queue.length;i++){
   const a=queue[i],j=a.id*STRIDE,seed=fround(a.seed)
   a.i=j;a.goalX=a.x;a.goalZ=a.z;a.cruise=a.speed
   a.hasPast=!!(old&&old[j]===seed&&old[j+7]===1)
   if(old&&old[j]===seed&&old[j+7]===2){data[j]=a.seed;data[j+7]=2;continue}
   // Somebody else has the wheel of this one.
   const tape=a.car&&s.drives?tapeOf(s,a.seed):null,driven=tape&&active(tape,s.time)
   if(replay&&!a.hasPast&&!driven)continue
   a.stamp=0
   if(driven){
     a.kind=tape.kind;a.row=vehicles[a.kind];a.line=null;a.free=true
     a.half=a.l=a.row.long/2+.08;a.w=a.row.wide/2+.12
     lay(a,tape,s.time);a.bodies=outline(a)
     a.hasPast=!active(tape,s.time)||active(tape,s.time-delta)
     data[j]=a.seed;data[j+1]=a.x;data[j+2]=a.z;data[j+3]=a.route.travel;data[j+7]=3;data[j+11]=s.time+9
     visitors.push(a)
     for(const b of a.bodies){b.car=b.free=true;b.stamp=0;b.speed=a.speed;b.vx=a.vx;b.vz=a.vz;spread(b)}
     // On foot people see for themselves how fast it comes. Only drivers keep out of
     // where it will be.
     const sweep=onwards(a)
     for(const b of sweep){b.sweep=sweep;b.car=b.free=b.skip=true;b.stamp=0;b.speed=a.speed;b.vx=a.vx;b.vz=a.vz;spread(b)}
     continue
   }
   if(a.car){
     a.kind??=a.route.kind??3
     a.row=vehicles[a.kind];a.line=wayOf(a.route)
     const {wide,long}=a.row
     a.half=long/2+.08;a.w=wide/2+.12;a.l=a.half;a.pull=pullOf(a.row)
     a.cruise=a.route.cruise??a.speed
     a.known=a.hasPast||!!(old&&old[j]===seed&&old[j+7]===3)
     recall(a,a.known?old:null,j)
     a.travel=a.known?old[j+3]:a.route.travel;a.there=a.hasPast;a.speed=a.known?old[j+4]:a.cruise
     if(a.there){
       seat(a)
       // Another map piece can have another way for the same number.
       if(reordered&&(abs(a.x-old[j+1])>2.25||abs(a.z-old[j+2])>2.25)){a.known=a.hasPast=a.there=false;a.travel=a.route.travel;a.speed=a.cruise}
     }
     cars.push(a)
   }else{
     a.c=cos(a.angle);a.d=sin(a.angle);a.person=true
     a.slim=a.hasPast?old[j+18]:0;a.wait=a.hasPast?old[j+19]:0
     // What somebody pushes or pulls is a body of its own on a line of fixed length,
     // `far` before them (or behind), and so is the front half of a dog.
     const w=a.route?.with,far=a.far=farOf(w),wide=w?.own??(shelterOf(s)>a.seed*13%1?.33:.281)
     a.w=a.l=a.radius=wide+(min(wide,.205)-wide)*a.slim
     a.late=a.route?.late??0;a.at=a.hasPast?old[j+20]:a.route?.q??0;a.aim=a.hasPast?old[j+21]:a.angle
     // Until it is their turn in this tick the others see how they went in the last one.
     if(a.hasPast){a.x=old[j+1];a.z=old[j+2];a.speed=old[j+4];a.vx=old[j+5];a.vz=old[j+6]}
     else{
       if(a.cruise)behindGoal(a)
       if(far>0){a.x-=far*a.d;a.z-=far*a.c}
     }
     a.cart=far?{of:a,person:true,stamp:0,x:a.x+far*sin(a.aim),z:a.z+far*cos(a.aim),radius:w.radius,w:w.radius,l:w.radius,c:1,d:0,speed:a.speed,vx:0,vz:0}:null
     a.road=away(a)||far>0&&away({x:a.cart.x,z:a.cart.z,route:a.route})
     people.push(a)
   }
   if(replay){
     a.vx=old[j+5];a.vz=old[j+6];a.speed=old[j+4]
     if(!a.car)a.angle=old[j+15]
     continue
   }
   if(a.hasPast&&!a.car)settle(a)
 }
 // Whoever walks is as far behind the goal as makes them go at its pace (step). So are
 // they at the start, or everybody would begin by slowing down.
 function behindGoal(a){
   const {lap}=a.route??{},back=lagAt(a.cruise)
   if(!lap){a.x-=back*a.d;a.z-=back*a.c;return}
   const [X,Z]=onLap(lap,a.at),x=a.x-X,z=a.z-Z,u=x*a.c-z*a.d
   a.at-=back
   const [U,V,h]=onLap(lap,a.at)
   a.angle=a.aim=h;a.c=cos(h);a.d=sin(h);a.x=U+u*a.c;a.z=V-u*a.d
 }
 // A solved tick emits the cars first, then pedestrians. Reinstating a
 // checkpoint must preserve that order, including ties in projected size.
 if(replay)return city.bodies=cars.concat(visitors,people)
 // Everybody meets the same street, including a track left by a
 // visitor. Build it before the first vehicle moves this tick.
 const tracks=(surface.wet||surface.snowy)&&dt>0&&!reordered&&prev.trail?tyreField(s,cars,visitors,prev,null,surface.snowy):null
 for(const a of cars){
   const road=a.row.plan==='boat'||a.row.plan==='tram'?null:
     surface(a.x,a.z,a.bridge?a.lift:undefined,a.route.high,a,tracks)
   a.conditions=road
   if(road){
     a.pull*=road.grip
     a.cruise=min(road.limit,a.cruise*road.pace)
     if(!a.known)a.speed=a.cruise
   }
 }
 let stamp=city.contactStamp||0
 const permits=[]
 // Whoever is on a round keeps to where there is room. Its map knows the walls.
 function collect(a,r,walls=!a.route?.lap){
   neighbors.length=permits.length=0;stamp++
   const i0=cell(a.x-r),i1=cell(a.x+r),j0=cell(a.z-r),j1=cell(a.z+r)
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
     const c=slot(bins,i,j,false)
     if(!c)continue
     const {moving,fixed,props}=c
     for(let k=0;k<moving.length;k++){
       const b=moving[k]
       if(b===a||b.of===a||b.stamp===stamp||b.skip||b.of?.skip)continue
       b.stamp=stamp
       if(b.permit)permits.push(b)
       else if(b.car||(a.x-b.x)**2+(a.z-b.z)**2<=r*r)neighbors.push(b)
     }
     if(walls)for(let k=0;k<fixed.length;k++){
       const b=fixed[k]
       if(b.stamp===stamp||b.top&&b.top<.2)continue
       b.stamp=stamp
       neighbors.push(b)
     }
     for(let k=0;k<props.length;k++){
       const b=props[k]
       if(b.stamp===stamp||b.top&&b.top<.2)continue
       b.stamp=stamp
       neighbors.push(b)
     }
   }
 }
 function keep(a){
   const j=a.i
   a.vx=a.speed*a.d;a.vz=a.speed*a.c
   if(a.hasPast){
     if(dt===0){a.vx=old[j+5];a.vz=old[j+6];a.speed=old[j+4]}
     else if(!a.car){
       a.vx=(a.x-old[j+1])/dt;a.vz=(a.z-old[j+2])/dt
       const speed=sqrt(a.vx*a.vx+a.vz*a.vz)
       if(speed>2.8){a.vx*=2.8/speed;a.vz*=2.8/speed}
       a.speed=min(speed,2.8)
     }else{a.vx=(a.x-old[j+1])/dt;a.vz=(a.z-old[j+2])/dt;sway(a,a.row,a,old[j+4],a,dt)}
   }
   data[j]=a.seed;data[j+1]=a.x;data[j+2]=a.z;data[j+3]=(a.car?a.travel:a.late)||0
   data[j+4]=a.speed;data[j+5]=a.vx;data[j+6]=a.vz;data[j+7]=1
   if(a.car){
     record(a,data,j);recall(a,data,j)
     a.travel=data[j+3];seat(a)
     for(const b of a.bodies){b.car=true;b.stamp=0;b.speed=a.speed;b.vx=a.vx;b.vz=a.vz;spread(b)}
     // Nobody steps in front of somebody who has the right to go there now.
     if(a.claim)for(const b of a.ahead){b.permit=b.car=true;b.by=a;b.stamp=0;spread(b)}
     // Nor when somebody has asked to be let through for longer than one waits.
     else if(a.request)for(const b of a.request){b.permit=b.car=true;b.by=a;b.turn=a.turn;b.stamp=0;spread(b)}
   }else{
     const {pet,lag,role}=a.route??{}
     if(!a.hasPast)pet?startDog(data,j,a.seed,a.x,a.z,a.aim,a.speed,pet,lag):startWalk(data,j,a.seed,a.x,a.z,a.angle,a.speed,role)
     else if(dt===0)for(let i=8;i<18;i++)data[j+i]=old[j+i]
     else{pet?goOn(data,j,old,pet,lag,a.aim,dt):walkOn(data,j,old,a.seed,a.angle,dt,a.far>0?a.aim:undefined,role);a.speed=data[j+4]}
     data[j+18]=a.slim;data[j+19]=a.wait;data[j+20]=a.at;data[j+21]=a.aim
     a.x=data[j+1];a.z=data[j+2];a.late=data[j+3];a.slim=data[j+18];a.wait=data[j+19];a.at=data[j+20];a.aim=data[j+21]
     // Where the body heads, which is not always where its way leads.
     a.angle=data[j+15]
   }
   a.speed=data[j+4];a.vx=data[j+5];a.vz=data[j+6]
   if(!a.car)settle(a)
   out.push(a)
 }
 function spread(b){
   const u=b.w*abs(b.c)+b.l*abs(b.d),v=b.l*abs(b.c)+b.w*abs(b.d)
   for(let i=cell(b.x-u);i<=cell(b.x+u);i++)for(let k=cell(b.z-v);k<=cell(b.z+v);k++)put(bins,i,k,b)
 }
 // People and loose things near a place, for whoever drives there. Walls stand
 // beside the way.
 function crowd(x,z,r){
   const list=[],i0=cell(x-r),i1=cell(x+r),j0=cell(z-r),j1=cell(z+r)
   stamp++
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
     const c=slot(bins,i,j,false)
     if(!c)continue
     for(const kind of [c.moving,c.props])for(const b of kind){
       if(b.stamp===stamp||b.car&&!b.free||b.top&&b.top<.2)continue
       b.stamp=stamp;list.push(b)
     }
   }
   return list
 }
 if(old&&dt>0){
   place(cars.filter(a=>!a.known),s.time,crowd,cars.filter(a=>a.there))
   drive(cars,s.time,dt,crowd)
 }else if(!old)place(cars,s.time,crowd)
 for(const a of cars){
   if(a.there)keep(a)
   else{
     const j=a.i
     data[j]=a.seed;data[j+3]=a.travel;data[j+7]=3;record(a,data,j)
   }
 }
 out.push(...visitors)
 // Whoever is with somebody goes where that one is by now, beside them or behind.
 const side=city.left?-1:1
 const wide=(lap,q)=>{const r=roomAt(lap,q);return side>0?abreast(r[1],r[0]):abreast(r[0],r[1])}
 // How far to the right of the way somebody walks who is with others.
 function beside({lap,member=0,size=1,pet},q){
   if(size<2)return 0
   const [shift,apart]=wide(lap,q)
   // A dog has the other side of whoever leads it.
   if(pet)return -side*min(.5+shift,roomAt(lap,q)[side>0?0:1])
   return side*((member&1?apart:0)-shift)
 }
 // Has somebody come to a stand, not at a kerb, because one of their own is before them?
 // They may still shift from one foot to the other. Before them is where they want to
 // go next, which round a post is not where the way leads.
 function barred(a,b){
   if(!a.hasPast||a.speed>.3&&a.slim<.9||a.wait||a.waits>.5)return false
   const [d,c]=a.next??[a.d,a.c]
   return [a,a.cart].some(p=>p&&[b,b.cart].some(q=>{
     if(!q)return false
     const x=q.x-p.x,z=q.z-p.z,v=x*d+z*c
     return v>0&&v<1.1&&abs(x*c-z*d)<p.radius+q.radius+.1
   }))
 }
 // Whoever turns something round needs room behind them. Who stands so close that they
 // get no further makes a step back: the way from the one to the other, but never on to
 // where they want to go.
 function pressed(a){
   for(const b of neighbors)if(b.cart&&b!==a&&b.hasPast&&b.cruise&&b.speed<.05&&!b.wait&&!(b.waits>.5))
     for(const p of [b,b.cart])for(const q of [a,a.cart])if(q){
       const x=q.x-p.x,z=q.z-p.z,l=hypot(x,z)
       if(!(l>1e-6&&l<p.radius+q.radius+.06))continue
       const [d,c]=b.next??[b.d,b.c],on=max(0,(x*d+z*c)/l+.5),X=x/l-on*d,Z=z/l-on*c,L=max(1e-6,hypot(X,Z))
       return [X/L,Z/L]
     }
   return null
 }
 function follow(a,b){
   const {lap,member,pet}=a.route,at=b.at-max(0,b.far)
   // A dog runs ahead, but not over the kerb while the others wait.
   a.route.q=pet?at+min(1,b.speed)*(abs(beside(a.route,at))>.3?.5:.9)+.1:at-behind(member,wide(lap,at)[1])+lagAt(b.speed)
   // Who has got ahead of the others goes on, slowly, until there is room for them to
   // catch up. To stand would be to stand in their way. Further on they wait.
   const far=a.hasPast?lagOf(lap,a.route.q,a.at):0
   a.early=a.hasPast&&far<.4
   if(b.cruise&&a.early&&(far<-.4&&far>-3||barred(b,a)))a.route.q+=(barred(b,a)?ahead(b.cruise):.12)-far
   a.idle=abs(far)<.4
   const [x,z,h,bridge,high]=onLap(lap,a.route.q),off=beside(a.route,a.route.q)
   a.goalX=x+cos(h)*off;a.goalZ=z-sin(h)*off;a.c=cos(h);a.d=sin(h);a.route.over=bridge;a.route.high=high
   a.cruise=b.cruise&&max(.9,b.cruise);a.after=b
   if(!a.hasPast){
     a.x=a.goalX;a.z=a.goalZ;a.angle=a.aim=h;a.speed=b.speed;a.at=a.route.q
     if(!pet)behindGoal(a)
     if(a.cart){
       // What goes ahead is in its place, and whoever follows it comes behind.
       if(a.far>0){a.x-=a.far*a.d;a.z-=a.far*a.c}
       a.cart.x=a.x+a.far*a.d;a.cart.z=a.z+a.far*a.c
     }
   }
 }
 // Some of them may not be there at all.
 const known=new Map(people.map(a=>[a.id,a]))
 for(const a of people){
   const {lap,member,size=1}=a.route??{},first=member&&known.get(a.id-member),alone=!first||first.skip
   if(!alone)follow(a,first)
   // A dog does not go out by itself.
   else if(a.route?.pet&&!a.hasPast){a.skip=true;if(old===null){data[a.i]=a.seed;data[a.i+7]=2}continue}
   // Nobody leaves the others behind. Who has got ahead is not waited for.
   a.waits=0;a.begun=false
   if(!member&&a.hasPast&&!a.road)for(let k=1;k<size;k++){
     const b=known.get(a.id+k);a.begun||=!!b?.road&&!b.skip
     const d=b?.hasPast&&lagOf(lap,a.at,old[b.i+20])>0?hypot(b.x-a.x,b.z-a.z)-.5*k:0
     if(d<30)a.waits=max(a.waits,min(1,(d-1.5)/1.5))
   }
   collect(a,5)
   // Nobody waits for the others where they themselves or one of them is in the way of a
   // vehicle.
   if(a.waits&&bars(together(a)))a.waits=0
   // Who only waits for the one they go with is in nobody's way: where others behind
   // them get no further, or a vehicle does not, they go on.
   if(a.early&&(bars([a,a.cart])||neighbors.some(b=>b.goalX!==undefined&&b.cruise&&b.c*a.c+b.d*a.d>.3&&barred(b,a))))a.route.q=a.at+ahead(a.cruise)
   a.back=pressed(a)
   // What goes ahead finds the way, and whoever pushes it comes after.
   if(a.far>0)swap(a)
   const x0=a.x,z0=a.z,moves=a.hasPast&&dt>0
   if(moves)step(a,old[a.i+5],old[a.i+6])
   let valid=false
   for(let iter=0;iter<6;iter++){
     let touched=!!lap&&keepTo(lap,a.at,a)
     for(const b of neighbors)if(aside(a,b))touched=true
     if(!touched){valid=true;break}
     if(iter===1||iter===3)collect(a,4.2)
   }
   if(valid&&a.cart)valid=trail(a)
   if(!valid||!lap&&!dryAt(city,a.x,a.z,a.route?.bridge)){
     // Whoever finds no place stays where they are. The others have kept clear
     // of it. Who has none to start with is not there at all.
     if(!a.hasPast){a.skip=true;if(a.far>0)swap(a);if(old===null){data[a.i]=a.seed;data[a.i+7]=2}continue}
     a.x=x0;a.z=z0
   }
   if(lap)a.at=placeOn(lap,a.at,a)[0]
   // Who gets no further in a crowd turns sideways, and back when there is room.
   if(moves){
     const near=neighbors.reduce((d,b)=>b.person?min(d,(b.x-a.x)**2+(b.z-a.z)**2):d,Infinity)
     // Two who have come to a stand before one another are still an arm's length apart.
     // A planned pause to regroup is not a failed attempt to squeeze
     // through the crowd. Otherwise each pause narrows the leader's
     // shoulders, which itself releases the pause on the next tick.
     // Even a waiting companion can be pressed by a cart. Turn a
     // shoulder to let it through without walking away from the group.
     if(near<1.44&&a.cruise&&!a.route?.pausing&&(!a.idle||a.back)&&!a.kept&&a.waits<.5&&hypot(a.x-x0,a.z-z0)<.3*dt)a.slim=min(1,a.slim+.8*dt)
     else if(near>.64)a.slim=max(0,a.slim-.8*dt)
   }
   // Being held up makes everything later that somebody is going to do, and who
   // has got ahead again makes up for it. Beside the way is not behind.
   if(moves&&a.cruise&&alone){
     const x=a.goalX-a.x,z=a.goalZ-a.z,ahead=lap?lagOf(lap,a.route.q,a.at):x*a.d+z*a.c
     const behind=(lap?ahead:max(ahead,min(hypot(x,z)-1.2,2)))-a.cruise*a.cruise/4.8-.3
     if(a.route?.hurry&&!a.route.pausing)a.late=max(0,a.late-dt*a.route.hurry)
     if(behind>0)a.late+=behind/a.cruise
     else if(ahead<-.15&&a.late>0)a.late=max(0,a.late+(ahead+.15)/a.cruise)
   }
   if(a.far>0)swap(a)
   if(a.cart)a.aim=atan2(a.cart.x-a.x,a.cart.z-a.z)+(a.far<0?PI:0)
   keep(a)
 }
 // Out of one another, and nearly as far again: between two that hold them they come to
 // a place that suits both in a few steps, and do not creep up to it for ever.
 function aside(a,b){
   const {x,z}=a
   if(!separate(a,b))return false
   a.x+=.9*(a.x-x);a.z+=.9*(a.z-z)
   return true
 }
 // Everybody who goes with somebody, and what they push or lead.
 function together(a){
   const {member=0,size=1}=a.route??{},out=[]
   for(let k=0;k<size;k++){const b=k===member?a:known.get(a.id-member+k);if(b&&!b.skip)out.push(b,...b.cart?[b.cart]:[])}
   return out
 }
 // Somebody and what they push change places.
 function swap(a){
   const b=a.cart,{x,z,radius}=a
   a.x=b.x;a.z=b.z;a.radius=b.radius;b.x=x;b.z=z;b.radius=radius
 }
 // The second body follows the first one like a trailer. If there is no room for it,
 // neither of them goes on. In a sharp bend it swings out over the edge of the round:
 // there it only has to miss what really stands there. What can go no further stays,
 // against a wall say, and whoever holds it goes round it at the length of their arm.
 // Of these two the one counts that brings them further.
 function trail(a){
   const b=a.cart,l=abs(a.far),{lap}=a.route,{x,z}=a
   let best=null
   for(const round of lap?[true,false]:[false]){
     const p={x:b.x,z:b.z,radius:b.radius}
     a.x=x;a.z=z
     if(lap&&!round)collect(a,5,true)
     for(let k=0;k<8;k++){
       const dx=p.x-a.x,dz=p.z-a.z,d=max(1e-6,hypot(dx,dz))
       p.x=a.x+dx*l/d;p.z=a.z+dz*l/d
       let touched=round&&keepTo(lap,a.at-l,p)
       for(const n of neighbors)if(aside(p,n))touched=true
       if(!touched&&(k<4||!hold({x:a.x,z:a.z,radius:a.radius}))){
         const lost=hypot(a.x-x,a.z-z)
         if((!best||lost<best[0])&&!(k>3&&reserved(a,a.x,a.z)&&!reserved(a,x,z)))best=[lost,a.x,a.z,p.x,p.z]
         break
       }
       if(k<3)continue
       const X=a.x-p.x,Z=a.z-p.z,D=max(1e-6,hypot(X,Z))
       a.x=p.x+X*l/D;a.z=p.z+Z*l/D
       hold(a)
     }
     if(best?.[0]<.02)break
   }
   if(best)[,a.x,a.z,b.x,b.z]=best
   return !!best
   // Out of whatever holds the first body.
   function hold(q){
     let touched=!!lap&&keepTo(lap,a.at,q)
     for(const n of neighbors)if(aside(q,n))touched=true
     return touched
   }
 }
 // Whose permit it is, or who has asked for one: does that vehicle stand, and does it
 // stand because of another one that stands? Then whoever has waited for long goes over
 // in front of it, and whoever is on the road already goes on. They are over there before
 // it can go, and those who wait for the ones on the road wait for nobody else.
 function stands(b){return b.by.speed<.05}
 // Is one of these where a vehicle has the right to go, or has asked to, so that it has
 // to stand?
 function bars(who){return permits.some(b=>stands(b)&&who.some(p=>p&&overlap(b,p)))}
 function stuck(b){return stands(b)&&!!b.by.next?.car&&b.by.next.speed<.05}
 // Would somebody stand there where a vehicle has the right to go?
 function reserved(a,x,z){return permits.some(b=>b.turn===undefined&&!(a.road&&stuck(b))&&overlap(b,{x,z,radius:a.radius+.1}))}
 // Does a vehicle have the right to go over this strip of road, or has one waited
 // for it longer?
 function rights(p,wait,out){
   const u=p.w*abs(p.c)+p.l*abs(p.d),v=p.l*abs(p.c)+p.w*abs(p.d)
   for(let i=cell(p.x-u);i<=cell(p.x+u);i++)for(let j=cell(p.z-v);j<=cell(p.z+v);j++)
     for(const b of slot(bins,i,j,false)?.moving??[])if(b.permit&&!(wait>LONG&&stuck(b))&&(b.turn===undefined?!(out&&stands(b)):b.turn>wait)&&overlap(b,p))return true
   return false
 }
 // How long until somebody who walks on like this touches one of the others, at
 // most `far` seconds. Two who walk both give way, each of them by half. But nobody has
 // eyes in the back: who comes from behind has to do it alone. If both did, a crowd that
 // goes one way would only ever get slower. And nobody treads on the heels of who goes
 // ahead: where there is room they stay more than half a second behind.
 function touch(a,x,z,vx,vz,far){
   const pace=hypot(x,z),most=far
   for(const b of neighbors){
     const X=b.x-a.x,Z=b.z-a.z
     let wx=x-(b.vx??0),wz=z-(b.vz??0),t
     if(b.radius){
       if(b.person&&b.speed>.2){
         const ahead=x*X+z*Z
         if(pace>.2&&ahead<0)continue
         if(b.vx*X+b.vz*Z<=0){wx+=x-vx;wz+=z-vz}
         else if(ahead>0&&abs(x*Z-z*X)<.4*pace)far=min(far,most*max(0,ahead/pace-a.radius-b.radius)/(a.apart*pace))
       }
       const R=a.radius+b.radius+.03,c=X*X+Z*Z-R*R,k=X*wx+Z*wz
       if(k<=0)continue
       if(c<0){if(k*k>.02*(wx*wx+wz*wz)*(c+R*R))return 0;continue}
       const w=wx*wx+wz*wz,D=k*k-w*c
       if(D<=0)continue
       t=(k-sqrt(D))/w
     }else{
       if(b.car&&b.speed>.3)continue
       const u=-X*b.c+Z*b.d,v=-X*b.d-Z*b.c,U=wx*b.c-wz*b.d,V=wx*b.d+wz*b.c,W=b.w+a.radius+.04,L=b.l+a.radius+.04
       const p=abs(U)<1e-6?(abs(u)<W?-Infinity:Infinity):(-W*Math.sign(U)-u)/U,q=abs(V)<1e-6?(abs(v)<L?-Infinity:Infinity):(-L*Math.sign(V)-v)/V
       t=max(p,q)
       if(t>=far)continue
       const P=abs(U)<1e-6?Infinity:(W*Math.sign(U)-u)/U,Q=abs(V)<1e-6?Infinity:(L*Math.sign(V)-v)/V
       if(min(P,Q)<=max(t,0))continue
       // Inside the margin already: only away from it.
       if(t<0){if(W-abs(u)<L-abs(v)?u*U>=0:v*V>=0)continue;return 0}
     }
     if(t<far)far=t
   }
   return far
 }
 // At the far kerb people settle into a queue facing the next green.
 // Leave a shoulder's width on the side of an approaching through
 // pedestrian. Use their pavement tangent even if they have had to
 // turn away. The target stays on this side of the kerb, and still
 // goes through the velocity and contact tests below.
 function letPass(a){
   let x=0,z=0,weight=0
   for(const b of neighbors){
     if(!b.route?.lap||!b.cruise||b.road||b.skip||!b.hasPast)continue
     const X=a.goalX-b.x,Z=a.goalZ-b.z
     if(X*X+Z*Z>5)continue
     const yaw=onLap(b.route.lap,b.at+.42)[2],c=cos(yaw),d=sin(yaw)
     const along=X*d+Z*c,side=X*c-Z*d
     const space=a.radius+b.radius+.18-abs(side)
     if(space<=0||along<-.78||along>1.86)continue
     const w=min(1,(along+.78)/.6,(1.86-along)/.92),step=(side>0?1:-1)*space*w
     x+=step*c;z-=step*d;weight+=w
   }
   if(!weight)return
   const [[u,v],[U,V]]=a.route.way,l=hypot(U-u,V-v)
   const d=(U-u)/l,c=(V-v)/l
   x/=max(1,weight);z/=max(1,weight)
   const gap=(a.goalX+x-U)*d+(a.goalZ+z-V)*c
   const back=max(0,a.radius+.18-gap)
   a.goalX+=x+back*d;a.goalZ+=z+back*c
 }
 // One step towards the goal, which goes ahead at its own pace: as fast as one
 // can still brake before it, no faster than the crowd lets one, and gently.
 function step(a,vx,vz){
   a.kept=false;a.next=null
   const road=surface(a.x,a.z,undefined,a.route?.high)
   const {lap,q,way}=a.route??{}
   if(a.route?.scramble&&!a.cruise&&s.time>a.route.turn+2)letPass(a)
   let x=a.goalX-a.x,z=a.goalZ-a.z,far=hypot(x,z),crowd=1,detour=false,aside=0,next=null
   if(lap){
     // Along the round, wherever it leads, and not straight to the goal. Whoever
     // has gone too far aside, or gets no further, goes back to it first.
     const [at,off]=placeOn(lap,a.at,a)
     far=max(0,lagOf(lap,q,at));aside=off
     // On the inner side of a sharp bend the next metre of it is no way off, so who
     // is late looks further ahead there.
     let to=at+(off>.05?.3:max(.8,min(1.4,far))*(1-.65*a.slim)),X,Z,l
     // Beside the others only where there is room on the way there as well.
     const here=beside(a.route,at+.3)
     for(let n=0;n<5;n++,to+=.5){
       const [u,v,h]=onLap(lap,to),there=beside(a.route,to),own=abs(here)<abs(there)?here:there
       X=u+own*cos(h)-a.x;Z=v-own*sin(h)-a.z;l=max(.01,hypot(X,Z))
       if(l>.6||off>.05||to+.5>at+far)break
     }
     x=X*far/l;z=Z*far/l;next=[to,a.x+X,a.z+Z]
   }
   // Around whatever stands between here and a place behind the goal.
   if(a.cruise||far>.4)for(const b of neighbors){
     if(b.radius||b.w+b.l<.4||b.car&&b.speed>.3||(b.x-a.x)**2+(b.z-a.z)**2>(b.w+b.l+far+4)**2)continue
     let k=.7
     while(k<9&&overlap(b,{x:a.goalX+k*a.d,z:a.goalZ+k*a.c,radius:a.radius+.12}))k+=.7
     const at=around(a.x,a.z,a.goalX+k*a.d,a.goalZ+k*a.c,b,a.radius+.06)
     if(!at)continue
     const X=at[0]-a.x,Z=at[1]-a.z,l=hypot(X,Z)
     if(detour&&l>far)continue
     x=X;z=Z;far=l;detour=true
   }
   for(const b of neighbors)if(b.person&&(b.x-a.x)**2+(b.z-a.z)**2<2.56)crowd++
   // Who is late hurries, but not in a crowd.
   const dense=crowded(crowd/8.04),hurry=max(.7,a.cruise)*(dense+1.5*max(0,dense-.8))
   // Keep the goal and crossing clock. A shorter stride leaves the walker
   // behind it and that delay travels with them to the next signal.
   const giveWay=a.slim*(1-a.waits)
   // The group's pace is a target, not a hard limit. A companion
   // following a detour needs a little spare speed to draw level again.
   // The same snow and rain slow both the target and this correction.
   const catchUp=a.after&&!a.route.pet?min(.4,max(0,.55*(far-.25-lagAt(a.cruise)))):0
   const most=a.route?.pausing?0:(a.cruise?road?min(hurry,(a.cruise+catchUp)*road.walk):hurry:.9)*(1-a.waits*(1-giveWay))
   a.apart=(.6+(road?.delay??0)*.35)*dense*dense
   const speed=detour?min(most,.4+2*far):far<(a.cruise?.02:.12)?0:min(most,sqrt(4.8*far),far/dt)
   x*=speed/max(far,1e-6);z*=speed/max(far,1e-6)
   if(next&&!detour&&speed){const [X,Z,on]=through(lap,a.at,a,...next,speed*dt);x=(X-a.x)/dt;z=(Z-a.z)/dt;a.at=on}
   if(speed){const l=max(1e-6,hypot(x,z));a.next=[x/l,z/l]}
   if(a.back){x=.6*a.back[0];z=.6*a.back[1]}
   // A horn right behind one: out of its way, to the side that is nearer.
   let startled=false
   for(const v of visitors)if(v.loud){
     const X=a.x-v.x,Z=a.z-v.z,d=sin(v.angle),c=cos(v.angle),on=(X*d+Z*c)*(v.back?-1:1),off=X*c-Z*d
     if(on<0||on>v.l+13||abs(off)>v.w+.75)continue
     const to=off<0?-2.5:2.5
     x=to*c;z=-to*d;startled=true
   }
   // Where nobody gets past anybody, now one and now another steps back and to that
   // side.
   if(a.cruise&&a.slim>.9&&(s.time*.4+a.seed*7.7)%1<.36){const u=x,v=city.left?-.34:.34;x=-.3*u+v*z;z=-.3*z-v*u}
   // Among a few velocities the one that is nearest to the one that one would like
   // and touches nobody soon. On equal terms people pass on their side, and who has
   // stood in a crowd for some seconds takes smaller gaps.
   const horizon=aside>.05?.5:2.4-2*a.slim
   const dose=speed&&!startled&&!a.back&&!a.road&&surface.exposure?.(a.x,a.z,a.route?.high)
   const exposed=dose&&dose(x,z)>.04
   if(exposed&&!detour){
     // Rejoin the route beyond the spray. A goal only one stride in
     // front would pull the walker back across the jet at every step.
     const X=x+a.d*speed,Z=z+a.c*speed,r=speed/max(.01,hypot(X,Z))
     x=X*r;z=Z*r
   }
   if((speed||startled)&&(exposed||neighbors.length&&touch(a,x,z,vx,vz,horizon)<horizon)){
     let best=Infinity,X=0,Z=0
     for(const w of wishes[+!!city.left]){
       if(w.cost>=best)break
       const p=x*w.u+z*w.v,o=z*w.u-x*w.v,t=touch(a,p,o,vx,vz,horizon)
       // Who has got no further for a while rather goes aside than to stand on.
       let cost=w.cost+(t<horizon?.7*(horizon/max(t,.12)-1):0)+(w.u||w.v?0:.4*a.slim)
       if(exposed)cost+=dose(p,o)*(1-.85*a.slim)+.26*hypot(p-vx,o-vz)
       if(cost>=best)continue
       // Not where there is no room.
       if(w.turn&&lap&&keepTo(lap,a.at,{x:a.x+p*.7,z:a.z+o*.7}))cost+=.8
       if(cost<best){best=cost;X=p;Z=o}
     }
     x=X;z=Z
   }
   const ax=x-vx,az=z-vz,push=hypot(ax,az),share=min(1,(startled?9:3.6)*(road?.pace??1)*dt/max(push,1e-6))
   x=(vx+share*ax)*dt;z=(vz+share*az)*dt
   // Whoever is about to step off the kerb looks for what comes, over the whole
   // width of the road, and waits while somebody else has the right to go there.
   // Out on the road one goes on, but never in front of one who has it.
   const kerb=!a.road
   if(kerb&&a.cruise&&(way||lap?.roads.length)){
     let free=true,near=Infinity
     // Whoever stands in the way of a vehicle that has waited goes in its turn, and
     // so that somebody behind them gets off the road before all others. So does who
     // comes after somebody they belong to, or before.
     let turn=a.after?.road||a.begun?Infinity:a.wait
     // Who is where a vehicle has the right to go, or has asked to, so that it has to
     // stand, gets out of its way: in front of those that stand. So do all who are
     // together, with what they have with them: if one of them is in the way, they all go.
     const all=together(a),out=bars(all)
     for(const b of permits)if(b.turn>turn&&all.some(p=>overlap(b,p)))turn=b.turn
     if(neighbors.some(b=>b.road&&b.speed<.1&&(b.x-a.x)**2+(b.z-a.z)**2<1.2))turn=Infinity
     const look=(...piece)=>{near=piece[5]??0;free&&=!rights(strip(...piece),turn,out)}
     if(way)look(a.x,a.z,...way[1])
     else overRoad(lap,a.at,1,look)
     // Their turn lasts until they are on the road.
     a.wait=near===Infinity?0:free?a.wait:a.wait+dt
     a.kept=!free&&near<.45
     if(a.kept)x=z=0
   }
   // Anticipate moving cars near the kerb. Never block an exit from a lane. One
   // that stands is walked around like anything else.
   for(const b of neighbors)if(b.car&&b.speed>.3){
     const u=(a.x+x-b.x)*b.c-(a.z+z-b.z)*b.d
     const v=(a.x+x-b.x)*b.d+(a.z+z-b.z)*b.c
     const old=(a.x-b.x)*b.c-(a.z-b.z)*b.d
     const gap=kerb?.8+(road?.delay??0)+b.speed/(7*(road?.grip??1)):.55
     if(abs(u)<b.w+a.radius+.18&&abs(u)<abs(old)&&v> -b.l-.3&&v<b.l+.52+gap*b.speed){x=0;z=0;break}
   }
   if(permits.length&&reserved(a,a.x+x,a.z+z)&&!reserved(a,a.x,a.z))x=z=0
   a.x+=x;a.z+=z
 }
 city.contactStamp=stamp
 s.transit={key,tile,time:s.time,data,obstacles}
 if(surface.snowy)s.transit.snowy=true
 return city.bodies=out
}
// A walking camera stays clear of agents. Only an explicitly simulated
// walker can block a lane. Moving the entrance pupil cannot move a car.
export function moveThroughTraffic(p,city){
 if(!city?.bodies||p[1]>2.4)return
 const player={x:p[0],z:p[2],radius:.33}
 // In a station one meets who is there, and in the street who is there.
 const deep=city.floor?.deep,away=a=>deep&&abs((a.spot?.floor??0)-p[1]+1.6)>2.4
 for(let iter=0;iter<3;iter++)for(const a of city.bodies){
   if(away(a))continue
   for(const b of a.bodies??[a])if(abs(b.x-player.x)<b.w+b.l+4&&abs(b.z-player.z)<b.w+b.l+4)separate(player,b)
 }
 p[0]=player.x;p[2]=player.z
}
// What stands for good near a place, for whoever drives there by hand.
export function solidsNear(city,x,z,r){
 const bins=city.walls??=boundaries(city),out=new Set()
 for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
   const c=slot(bins,i,j,false)
   if(c)for(const list of [c.fixed,c.props])for(const b of list)if(!(b.top&&b.top<.2))out.add(b)
 }
 return out
}
