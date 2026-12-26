// Vehicles that stand: along the kerbs, where a street has room beside its lanes,
// and in the car parks of the map. They belong to the map like its walls: nobody is
// in them, they cost nothing while somebody looks, and everybody goes round them.
// Where there is room is measured. That somebody parks there is assumed, as often
// as `kerb` and `bays` of the place say (fleets.js). Metres and radians.
import {rng} from './world.js?v=1f299a82ae99'
import {lotSeed} from './architecture.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {widthAt} from './junctions.js?v=1f299a82ae99'
import {drivePose,laneOffset} from './lanes.js?v=1f299a82ae99'
import {boxFree} from './traffic.js?v=1f299a82ae99'
import {overlap} from './contact.js?v=1f299a82ae99'
import {vehicles,templateOf,lettersOf,setVehicle,levelOf,nearSide} from './vehicles.js?v=1f299a82ae99'
import {fleetAt,vehicleFor,landOf} from './fleets.js?v=1f299a82ae99'
const {abs,min,max,sin,cos,round,hypot,atan2,PI}=Math
const wrap=a=>a-2*PI*round(a/(2*PI))
// Taxis, buses and whoever is on duty do not stand about. A carrier waits with the cart.
const idle=row=>(!row.wears||row.waits)&&row.plan!=='cycle',light=row=>row.plan==='cycle'&&!row.top
// Whoever stands at a kerb leaves so much of the street that somebody else gets past, also
// where others stand across from them. Assumed.
export const PASS=3
// Nobody parks right before the door of a shop: so many metres stay free there. Assumed.
const STEP=2.1
const boxOf=(x,z,a,w,l)=>({x,z,w,l,c:cos(a),d:sin(a)})
// All that stands on a map, and the lines between the bays of its car parks.
// used(box, more): do any of the ways need this ground, or lies a crossing within so
// many metres of it?
export function planParking(city,{lines,laps},used){
 const {routes,left,crosses,fleet,map,doors=[]}=city,place=fleetAt(fleet),out=[],bays=[],roads=[],zebras=[]
 if(!map?.roads||!place?.kinds)return {parked:out,bays}
 // Mouths of side streets, also of those that nobody drives through here.
 for(const [w,p,,bridge] of map.roads)if(!bridge)for(let i=2;i<p.length;i+=2){
   const x=p[i]-p[i-2],z=p[i+1]-p[i-1],l=hypot(x,z)
   if(l>.1&&hypot(p[i],p[i+1])<420)roads.push(boxOf(p[i-2]+x/2,p[i-1]+z/2,atan2(x,z),.56*w+1.2,l/2+1.2))
 }
 // Where somebody on foot steps on a road: at a crossing, or on a round over it.
 for(const {x,z,a,w} of crosses)zebras.push(boxOf(x,z,a,w,5.5))
 for(const {xz,along,roads:over} of laps)for(let i=0;i<(over?.length??0);i+=2)for(let k=0;k<along.length;k++)
   if(along[k]>=over[i]-.6&&along[k]<=over[i+1]+.6)zebras.push({x:xz[2*k],z:xz[2*k+1],radius:2.4})
 const steps=doors.map(({X,Z,nx,nz,w})=>boxOf(X+nx*STEP/2,Z+nz*STEP/2,atan2(nx,nz),w,STEP/2))
 const free=(box,mine)=>!used(box,5)&&!steps.some(b=>overlap(box,b))&&!zebras.some(b=>overlap(box,b))&&boxFree(city,box)&&
   !roads.some(b=>(mine===null||abs(b.c*mine.c+b.d*mine.d)<.95)&&overlap(box,b))&&!out.some(o=>overlap(box,o.box))
 const add=(who,x,z,angle,seed)=>{
   const {wide,long}=vehicles[who.kind],box=boxOf(x,z,angle,wide/2+.06,long/2+.06)
   out.push({...who,x,z,angle,seed,box})
 }
 for(const path of routes){
   if(path.circuit||path.ring)continue
   // From the middle to the kerb, where the street is narrowest between two places.
   const half=(from,to)=>{let w=widthAt(path,to);for(let t=from;t<to;t++)w=min(w,widthAt(path,t));return .56*w}
   // Who stands on either side already, from where to where and how far from the middle.
   const stand=[],passes=(m,from,to,inner)=>inner+stand.reduce((n,q)=>q.m!==m&&q.from<to+1&&q.to>from-1?min(n,q.inner):n,half(from,to))>=PASS
   for(const m of [1,-1]){
     const r=rng(lotSeed(path.seed,m,0,806)),way=path.one?1:m*(left?-1:1)
     // Buses pull in here, and nobody stands close to a crossing.
     const keep=[...(path.stops??[]).filter(k=>k.m===way).map(k=>[way>0?k.at:path.d-k.at,20,9]),...painted(path,map.things?.crossing).map(at=>[at,7.5,7.5])]
     r()
     for(let s=3+3*r();s<path.d-4;){
       const pick=r(),taken=r()<place.kerb,seed=r(),bay=r()<place.bays,nudge=r()
       if(!taken){s+=5.4;continue}
       const e=path.tx.find(t=>t.d+t.l>=s)??path.tx.at(-1)
       // Side by side, their front wheels to the kerb.
       if(bay){
         const n=3+round(3*pick),long=.85*n,[x,z,a]=drivePose(path,s+long/2),u=m*(half(s,s+long)-1.22),inner=abs(u)-1.1
         if(!e.bridge&&passes(m,s,s+long,inner)&&!keep.some(([at,a,b])=>s+long>at-a&&s<at+b)&&free(boxOf(x+cos(a)*u,z-sin(a)*u,a,1.1,long/2),{c:cos(a),d:sin(a)})){
           for(let k=0;k<n;k++){
             const who=vehicleFor(fleet,(seed+k*.6180339887)%1,'kinds',light),v=(k-(n-1)/2)*.85
             if(who)add(who,x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v,a+m*(PI/2-.34*way),(seed+k*.113)%1)
           }
           stand.push({m,from:s,to:s+long,inner})
           s+=long+.6;continue
         }
       }
       const who=vehicleFor(fleet,pick,'kinds',idle)
       if(!who){s+=5;continue}
       const {long,wide}=vehicles[who.kind],mid=s+long/2,[x,z,a]=drivePose(path,mid),[,,b]=drivePose(path,mid+long/2),[,,c]=drivePose(path,mid-long/2)
       const u=m*(half(s,s+long)-.14-.1*nudge-wide/2),inner=abs(u)-wide/2
       if(mid+long/2<path.d-3&&!e.bridge&&abs(wrap(b-c))<.05&&passes(m,s,s+long,inner)&&!keep.some(([at,a,b])=>mid+long/2>at-a&&mid-long/2<at+b)&&free(boxOf(x+cos(a)*u,z-sin(a)*u,a,wide/2+.1,long/2+.25),{c:cos(a),d:sin(a)})){
         add(who,x+cos(a)*u,z-sin(a)*u,a+(way<0?PI:0)+.02*(nudge-.5),seed)
         stand.push({m,from:s,to:s+long,inner})
         s+=long+.55+.8*nudge
       }else s+=1.7
     }
   }
 }
 // A car park: rows of bays along its longest side, five metres deep, with six
 // metres between every second one.
 for(const [kind,p] of map.areas??[])if(kind==='parking'){
   let k=0,best=0,X=0,Z=0
   const n=p.length
   for(let i=0;i<n;i+=2){
     const l=hypot(p[(i+2)%n]-p[i],p[(i+3)%n]-p[i+1])
     if(l>best){best=l;k=i}
     X+=2*p[i]/n;Z+=2*p[i+1]/n
   }
   if(hypot(X,Z)>420)continue
   const x0=p[k],z0=p[k+1],a=atan2(p[(k+2)%n]-x0,p[(k+3)%n]-z0),c=cos(a),d=sin(a),side=(X-x0)*c-(Z-z0)*d>0?1:-1
   const r=rng(lotSeed(round(x0*10),round(z0*10),n,807))
   r()
   for(let row=0,v=2.75;v<90;v+=row++%2?5.1:11)for(let u=1.6;u<best-1.2;u+=2.5){
     const taken=r()<.68,pick=r(),seed=r(),turn=r(),[X,Z]=[x0+d*u+c*v*side,z0+c*u-d*v*side],bay=boxOf(X,Z,a+PI/2,1.25,2.5)
     // A bay lies on the car park as a whole, or there is none.
     if(![-1,1].every(i=>[-1,0,1].every(j=>inside(X+i*bay.w*bay.c+j*bay.l*bay.d,Z-i*bay.w*bay.d+j*bay.l*bay.c,p)))||!boxFree(city,bay)||roads.some(b=>overlap(bay,b)))continue
     for(const i of [-1,1])if(!bays.some(b=>abs(b.x-X-1.25*i*d)+abs(b.z-Z-1.25*i*c)<.1))bays.push({x:X+1.25*i*d,z:Z+1.25*i*c,a:a+PI/2})
     if(!taken)continue
     const who=vehicleFor(fleet,pick,'kinds',row=>idle(row)&&row.long<5.3&&row.high<2.3)
     if(!who)continue
     const {wide,long}=vehicles[who.kind],angle=a+PI/2+(turn<.5?PI:0)+.03*(turn*7%1-.5)
     if(free(boxOf(X,Z,angle,wide/2+.1,long/2+.1),null))add(who,X,Z,angle,seed)
   }
 }
 return {parked:out,bays}
}
// Where along a street the crossings of the map lie.
const painted=(path,list=[])=>list.flatMap(([x,z])=>{
 for(const e of path.tx){
   const s=sin(e.a),c=cos(e.a),v=(x-e.x)*s+(z-e.z)*c
   if(v>-1&&v<e.l+1&&abs((x-e.x)*c-(z-e.z)*s)<3)return [e.d+v]
 }
 return []
})
// Draws them into A, the nearest first and in the greatest detail. room: for so many
// solids.
const one=new Float32Array(16*4096),still={paint:1,paint2:1,way:0,steer:0,night:false,brake:false,turn:0,back:false,beacon:0}
export function placeParked(A,city,{parked,bays},view,room,stats){
 const {country,hand}=landOf(city),seen=parked.map(q=>({q,d:hypot(nearSide(vehicles[q.kind],q.x-view.x,q.z-view.z,cos(q.angle),sin(q.angle)),view.altitude||0)})).filter(o=>o.d<(view.altitude?420:260)).sort((a,b)=>a.d-b.d)
 const kits=seen.map(({q})=>templateOf(q.kind,country,hand))
 let least=kits.reduce((n,t)=>n+t.counts[0],0),shown=0
 seen.forEach(({q,d},i)=>{
   const t=kits[i]
   let level=min(3,levelOf(view.pixels/max(2,d)))
   least-=t.counts[0]
   while(level&&t.counts[level]>room-least)level--
   if(t.counts[level]>room)return
   Object.assign(still,{paint:q.paint,paint2:q.paint2,way:q.seed*2,steer:.5*(q.seed*7%1-.5)*(q.seed*31%1<.3)})
   const frame={x:q.x,y:q.y,z:q.z,c:cos(q.angle),d:sin(q.angle)}
   let n=setVehicle(one,0,t,level,frame,still)
   if(d<9)n=setVehicle(one,n,lettersOf(t,q.seed),4,frame,still)
   for(let k=0;k<n;k++){
     const solid=Array.from(one.subarray(16*k,16*k+16))
     solid.instance=lotSeed(2,round(q.x*50),round(q.z*50),808)
     A.push(solid)
   }
   A.loose?.push({id:A.at(-1).instance,car:q.kind,x:q.x,y:q.y??0,z:q.z,yaw:q.angle,level:d<9?4:level,seed:q.seed,paint:q.paint,paint2:q.paint2,country,hand})
   room-=n;shown++
 })
 for(const {x,z,a} of bays)if(room>0&&hypot(x-view.x,z-view.z)<70){A.push([x,.026,z,16,.05,.004,2.4,cos(a),sin(a),.3,0,0,0,0,0,1]);room--}
 stats.parked={shown,stands:parked.length}
}
