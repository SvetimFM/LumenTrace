// Invented streets with bends, stops and several lanes, and whoever drives there:
// planned and moved as in the cities, without anybody on foot.
import {planTraffic,fits} from '../dist/ways.js'
import {resolveTraffic} from '../dist/traffic.js'
import {vehicles,vehicleId} from '../dist/vehicles.js'
import {rng} from '../dist/world.js'
const {sin,cos,PI,hypot,abs,max,ceil,sign,atan2}=Math
const flat=(p,d,u=0)=>[u,d,0]
// A street through these places.
export function road(points,more={}){
 const tx=[];let d=0
 for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[X,Z]=points[i],l=hypot(X-x,Z-z)
   tx.push({x,z,l,d,a:atan2(X-x,Z-z),near:0,along:l/2});d+=l
 }
 return {tx,w:12,d,best:0,junctions:[],...more}
}
export function town(routes,{left=false,seed=1,stops=[]}={}){
 const city={static:new Float32Array(4),routes,crosses:[],left,boundaries:new Float32Array(0),...stops.length&&{map:{things:{busstop:stops}}}}
 city.plan=planTraffic(city,{seed},flat)
 return city
}
// One bend of so many metres and radians between two straight pieces.
export function bend(r,turn,before=60,after=60,n=12){
 const p=[[0,-before],[0,0]],s=sign(turn)
 for(let i=1;i<=n;i++){const a=abs(turn)*i/n;p.push([s*r*(1-cos(a)),r*sin(a)])}
 const [x,z]=p.at(-1);p.push([x+after*sin(turn),z+after*cos(turn)])
 return p
}
// The line that begins in a lane, such as '0 1 0', or '0 1 c' for bicycles.
export const from=(city,lane)=>city.plan.lines.find(l=>l.parts[0].lane===lane)
export const driver=(name,line,travel,cruise,seed)=>({name,line,travel,cruise,seed})
// Bends and lanes by chance, with whatever fits there.
const long=['city-bus','articulated-bus','refuse-truck','box-truck','double-decker','transit-bus','streetcar','fire-engine']
const short=['bicycle','scooter','saloon','small-car','van','cargo-bicycle','motorcycle','step-van','bicycle']
export function mixed(seed){
 const r=rng(seed*7919),left=r()<.5,w=[8.5,11,13,16,19][r()*5|0],lanes=[1,2,2,4,4][r()*5|0],p=[[0,-50]]
 let a=0,x=0,z=0
 for(let k=0,n=1+(r()*3|0);k<n;k++){
   const R=10+r()*r()*140,t=(r()<.5?-1:1)*(.3+1.2*r()),m=max(4,ceil(abs(t)*R/2)),l=abs(t)*R/m
   p.push([x,z])
   for(let i=0;i<m;i++){a+=t/m;x+=l*sin(a-t/m/2);z+=l*cos(a-t/m/2);p.push([x,z])}
   const g=k===n-1?50:5+r()*25;x+=g*sin(a);z+=g*cos(a)
 }
 p.push([x,z])
 // Bus stops on both sides of the straight ends, so that buses have lines here.
 const e=.56*w+1,X=x-30*sin(a),Z=z-30*cos(a)
 const city=town([road(p,{w,lanes})],{left,seed,stops:[[e,-25],[-e,-25],[X+e*cos(a),Z-e*sin(a)],[X-e*cos(a),Z+e*sin(a)]]}),cast=[]
 for(const line of city.plan.lines){
   const n=1+(r()*4|0);let at=8+r()*20
   for(let k=0;k<n&&at<line.d-15;k++){
     const names=line.size.id==='cycle'?['bicycle','cargo-bicycle','bicycle']:line.size.bus?['city-bus','articulated-bus','double-decker','transit-bus']:r()<.5?long:short
     const name=names[r()*names.length|0],row=vehicles[vehicleId(name)]
     if(row.plan==='tram'||line.size.id!=='cycle'&&!fits(row,line))continue
     const cruise=Math.min(row.top??30,3+8*r())
     cast.push(driver(name,line,at+row.long/2,cruise,r()));at+=row.long+3+r()*25
   }
 }
 return {city,cast}
}
// Everybody there, one tick after the other: visit(list, time) in the order of the cast.
export function drives(city,cast,seconds,visit){
 const s={time:0,target:[900,1.62,900],objects:[],seed:100,people:1,traffic:1,rain:0}
 const queue=cast.map(({name,line,travel,cruise,seed},id)=>({id,x:0,z:0,angle:0,seed,speed:cruise,car:true,kind:vehicleId(name),route:{path:city.routes[0],line,travel,cruise,kind:vehicleId(name)}}))
 for(let i=0;i<=8*seconds;i++){s.time=i/8;visit(resolveTraffic(s,city,queue.map(q=>({...q}))),s.time)}
}
