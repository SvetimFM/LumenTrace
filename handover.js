// Whoever is in the street goes on there when the map under them changes (stream.js).
// Every map has its own rounds and lanes, cut where the map ends, and its own people on
// them. So at a change those near the camera are taken over: each of them gets the round
// or the lane of the new map that lies where their old one lay, with their pace, their
// clothes, their company and both feet where they are. Of the people of the new map only
// those come who are too far away to be missed or noticed. From then on the solver knows
// one crowd, and nothing here is asked again.
import {STRIDE} from './traffic.js?v=e4181a4310c5'
import {circulate} from './circulation.js?v=e4181a4310c5'
import {onLap,lagOf} from './footways.js?v=e4181a4310c5'
import {lateAt} from './junctions.js?v=e4181a4310c5'
import {along,rides,wayOf} from './ways.js?v=e4181a4310c5'
import {vehicles} from './vehicles.js?v=e4181a4310c5'
const {abs,min,max,hypot,cos,atan2,fround}=Math,hz=8
// How far from the camera everybody is taken over, on foot and on wheels.
export const NEAR=170,FAR=300
// The places among the numbers that the solver keeps of whoever walks (gait.js, dogs.js).
const feet=[9,12,16],paws=[9,11,13,16]
// The place on one of many lines that lies nearest to somebody who heads there, and goes
// on to where they would have gone. points: the next places of their old way.
function match(ways,[x,z,a],points,near,at){
 let best=null
 for(const [i,w] of ways.entries()){
   if(!w||x<w.x-near||x>w.X+near||z<w.z-near||z>w.Z+near)continue
   const p=w.p
   let d=near,s=null
   for(let k=3;k<p.length;k+=3){
     const X=p[k]-p[k-3],Z=p[k+1]-p[k-2],l=X*X+Z*Z
     if(l<1e-8)continue
     const t=min(1,max(0,((x-p[k-3])*X+(z-p[k-2])*Z)/l)),q=hypot(p[k-3]+t*X-x,p[k-2]+t*Z-z)
     if(q<d&&cos(atan2(X,Z)-a)>.75){d=q;s=p[k-1]+t*(p[k+2]-p[k-1])}
   }
   if(s===null)continue
   let off=2*d
   for(const [m,X,Z] of points){const q=at(i,s+m);off+=q?min(9,hypot(q[0]-X,q[1]-Z)):9}
   if(!best||off<best.off)best={i,s,off,d}
 }
 return best
}
function bounded(p){
 const w={p,x:Infinity,z:Infinity,X:-Infinity,Z:-Infinity}
 for(let k=0;k<p.length;k+=3){w.x=min(w.x,p[k]);w.X=max(w.X,p[k]);w.z=min(w.z,p[k+1]);w.Z=max(w.Z,p[k+1])}
 return w
}
// Rounds and lanes as places with the metres up to there.
const roundOf=({xz,along:at,length})=>{const p=[];for(let i=0;i<at.length;i++)p.push(xz[2*i],xz[2*i+1],at[i]);p.push(xz[0],xz[1],length);return bounded(p)}
const laneOf=line=>{const p=[];for(let i=0;i<line.n;i++)p.push(line.at[3*i],line.at[3*i+1],min(line.d,i*line.step));return bounded(p)}
// The crossing that somebody uses. Not where they are on it: who has let a car go first is
// seconds behind the timetable, on the other kerb perhaps.
const middle=({way:[a,b]},i)=>(a[i]+b[i])/2
// old: the last step of the crowd before the change {tick,transit,poses}. scene: what the
// solver is told of the new map. Returns who is taken over, who of the new map stays away,
// and the state from which the solver goes on.
export function takeOver(old,chart,scene,[cx,cz],[dx,dz],sample,tick){
 const time=tick/hz,{data}=old.transit,natives=[]
 const add=car=>(x,z,angle,seed,speed,route)=>{
   if(car){const p=rides(wayOf(route),vehicles[route.kind],route.travel);x=p.x;z=p.z}
   natives.push({x,z,seed:fround(seed),car,route,id:natives.length})
 }
 const walker=add(false)
 walker.late=()=>0
 walker.nobody=()=>natives.push(null)
 circulate({...scene,time},chart,sample,walker,add(true))
 const gone=new Uint8Array(natives.length),rows=[],people=[],cars=[]
 const crowd=old.poses.filter(a=>data[a.id*STRIDE+7]===1||a.free),known=new Map(crowd.map(a=>[a.id,a])),taken=new Set()
 // The numbers of somebody, in the frame of the new map.
 function moved(a,places){
   const q=data.slice(a.id*STRIDE,(a.id+1)*STRIDE)
   for(const i of [1,...places]){q[i]-=dx;q[i+1]-=dz}
   return q
 }
 const company=a=>{const out=[a];for(let m=1;m<(a.route.size??1);m++)out.push(known.get(a.id+m));return out}
 // Who is on the same round, crossing or lane of both maps stays who they are.
 const mine=new Map(crowd.map(a=>[fround(a.seed)+','+ +!!a.car,a]))
 for(const n of natives){
   if(!n||n.route.member)continue
   const a=mine.get(n.seed+','+ +n.car),r=n.route,o=a?.route
   if(!a||a.free||taken.has(a))continue
   if(n.car){
     const line=a.line,own=wayOf(r)
     if(abs(line.d-own.d)>.05||line.loop!==own.loop)continue
     const [x,z]=along(line,a.travel),[X,Z]=along(own,a.travel)
     if(hypot(x-dx-X,z-dz-Z)>.1)continue
     rows[n.id]=moved(a,[])
   }else if(o?.lap){
     if(!r.lap||abs(r.lap.length-o.lap.length)>.05||(r.size??1)!==(o.size??1)||hypot(r.lap.xz[0]+dx-o.lap.xz[0],r.lap.xz[1]+dz-o.lap.xz[1])>.1)continue
     company(a).forEach((b,m)=>{if(b){rows[n.id+m]=moved(b,b.route.pet?paws:feet);taken.add(b)}})
   }else if(r.crossing&&o?.crossing&&hypot(middle(o,0)-dx-middle(r,0),middle(o,1)-dz-middle(r,1))<4.5)rows[n.id]=moved(a,feet)
   else continue
   taken.add(a)
 }
 // All others who are near, on what lies there now.
 let laps,lanes
 for(const a of crowd){
   if(taken.has(a)||a.route?.member)continue
   const x=a.x-dx,z=a.z-dz,o=a.route,far=hypot(x-cx,z-cz)
   if(a.car){
     if(far>FAR&&!a.free)continue
     lanes??=chart.plan.lines.map(laneOf)
     const line=a.line??wayOf(o),s=a.line?a.travel:o.travel
     const ahead=[10,25,45].filter(m=>line.loop||s+m<line.d).map(m=>{const [X,Z]=along(line,s+m);return [m,X-dx,Z-dz]})
     const [X,Z]=along(line,s),[U,V]=along(line,s+.5),own=chart.plan.lines
     let to=match(lanes,[X-dx,Z-dz,atan2(U-X,V-Z)],ahead,.6,(i,q)=>own[i].loop||q<own[i].d?along(own[i],q):null)
     // Whoever somebody drives is there in any case. Their lane waits for them.
     if(!to&&a.free&&own.length)to={i:0,s:0}
     if(!to)continue
     const {path,line:_,travel,...who}=o,q=moved(a,[]),by=to.s-s
     q[3]=to.s
     if(q[8])q[8]+=by
     if(q[9])q[9]+=by
     q[13]=own[to.i].stops.filter(k=>k.at<to.s+(a.half??2)).length
     q[15]=0
     cars.push({line:to.i,travel:to.s,seed:a.seed,who,row:q})
     taken.add(a)
   }else if(o?.lap&&o.who&&far<NEAR){
     laps??=chart.plan.laps.map(roundOf)
     const [X,Z,h]=onLap(o.lap,a.at),ahead=[4,9,16].map(m=>{const [x,z]=onLap(o.lap,a.at+m);return [m,x-dx,z-dz]})
     const to=match(laps,[X-dx,Z-dz,h],ahead,2.6,(i,q)=>onLap(chart.plan.laps[i],q))
     if(!to)continue
     const lap=chart.plan.laps[to.i],{who}=o,late=lateAt(lap,time,who.pace,who.fraction,who.k*.63,to.s+lagOf(o.lap,o.q??a.at,a.at))
     const list=company(a).map(b=>{
       if(!b)return null
       const q=moved(b,b.route.pet?paws:feet)
       q[20]=to.s+lagOf(o.lap,b.at,a.at);q[3]=b===a?late:0
       taken.add(b)
       return q
     })
     people.push({lap:to.i,late,who,rows:list})
   }
 }
 // Nobody appears where somebody looks, and nobody is there twice.
 const twice=new Set([...cars.map(c=>fround(c.seed)+',1'),...people.map(p=>fround(p.who.k)+',0')])
 let first=false
 for(const n of natives){
   if(!n)continue
   if(!n.route.member)first=!rows[n.id]&&(hypot(n.x-cx,n.z-cz)<(n.car?FAR:NEAR)||twice.has(n.seed+','+ +n.car))
   if(first)gone[n.id]=1
 }
 const list=[...natives.map((_,i)=>rows[i]),...people.flatMap(p=>p.rows),...cars.map(c=>c.row)],next=new Float32Array(list.length*STRIDE)
 list.forEach((q,i)=>{if(q)next.set(q,i*STRIDE)})
 const near=crowd.filter(a=>hypot(a.x-dx-cx,a.z-dz-cz)<60)
 return {gone,data:next,missed:near.filter(a=>!taken.has(a)).length,near:near.length,
   people:people.map(({rows,...p})=>p),cars:cars.map(({row,...c})=>c)}
}
