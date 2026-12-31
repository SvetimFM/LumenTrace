// At the wheel. How the vehicle moves is worked out in vehicle-dynamics.js, who else is on
// the road in the solver. Here one meets the walls, and the car itself brakes before it
// touches anybody: nobody is ever run over.
import {newBody,advance,bump,stoppingDistance,tyreSurface,surfaces} from './vehicle-dynamics.js?v=a24778a34563'
import {roadWeather} from './traffic-weather.js?v=a24778a34563'
import {overlap} from './contact.js?v=a24778a34563'
import {solidsNear,dryAt} from './traffic.js?v=a24778a34563'
import {HZ,LEAD,WIDTH,write} from './driven.js?v=a24778a34563'
const {abs,min,max,sin,cos,floor,hypot,sign}=Math
export const EDGE=303
// The traffic and tyres share a peak grip. Water and snow cover also
// determine tyre stiffness, sliding friction and rolling resistance.
export function drivingSurface(scene,where,traffic){
 const q=roadWeather(scene,where,traffic)
 return q?{...tyreSurface(q),pace:q.pace,limit:q.limit,delay:q.delay}:surfaces.dry
}
const box=(b,row,more=0)=>({x:b.x,z:b.z,c:cos(b.angle),d:sin(b.angle),w:row.wide/2+more,l:row.long/2+more})
// The shortest way out of a box for another one: which way, how far, and where they touch.
// null if they do not.
export function press(a,b){
 let best=Infinity,nx=0,nz=0
 const X=a.x-b.x,Z=a.z-b.z,size=(q,u,v)=>q.radius??q.w*abs(q.c*u-q.d*v)+q.l*abs(q.d*u+q.c*v)
 const axes=[[a.c,-a.d],[a.d,a.c]]
 if(b.radius){const l=max(1e-6,hypot(X,Z));axes.push([X/l,Z/l])}else axes.push([b.c,-b.d],[b.d,b.c])
 for(const [u,v] of axes){
   const on=X*u+Z*v,deep=size(a,u,v)+size(b,u,v)-abs(on)
   if(deep<=0)return null
   if(deep<best){best=deep;nx=on<0?-u:u;nz=on<0?-v:v}
 }
 // The corner that is furthest in. If two are, the middle of them.
 let far=-Infinity,x=0,z=0,n=0
 for(const p of [-1,1])for(const q of [-1,1]){
   const u=a.x+p*a.w*a.c+q*a.l*a.d,v=a.z-p*a.w*a.d+q*a.l*a.c,s=-(u*nx+v*nz)
   if(s>far+.02){far=s;x=u;z=v;n=1}else if(s>far-.02){x+=u;z+=v;n++}
 }
 return {nx,nz,deep:best,x:x/n,z:z/n}
}
// Where all four corners and the middles of the sides are on dry ground, in no house and
// on the map.
export function standsWell(city,b,row,edge=EDGE){
 const q=box(b,row)
 for(const p of [-1,0,1])for(const r of [-1,0,1]){
   const x=q.x+p*q.w*q.c+r*q.l*q.d,z=q.z-p*q.w*q.d+r*q.l*q.c
   if(abs(x)>edge||abs(z)>edge||!dryAt(city,x,z,b.bridge))return false
 }
 return true
}
// How far it can go on before it would touch one of the others, at most `far`. They walk
// on as well: both places count, the one where they are and the one where they will be.
export function room(b,row,others,far){
 const v=abs(b.ahead),way=b.ahead<-.1?-1:1,turn=v>.5?b.spin/v*1:0,q={...b},pace=max(.35,row.long*.12)
 const near=others.filter(o=>hypot(o.x-b.x,o.z-b.z)<far+row.long+(o.radius??o.w+o.l)+2)
 if(!near.length)return far
 for(let s=0;s<far;s+=pace){
   const t=min(1.6,s/max(v,1)),me=box(q,row,.16)
   for(const o of near){
     // Whoever touches the side or the rear end is not before it.
     const x=(o.x-b.x)*sin(b.angle)+(o.z-b.z)*cos(b.angle)
     if(way*x<0)continue
     const there={...o,x:o.x+(o.vx??0)*t,z:o.z+(o.vz??0)*t}
     if(overlap(me,there)||s<v*.5&&overlap(me,o))return s
   }
   const m=q.angle+way*turn*pace/2
   q.x+=way*pace*sin(m);q.z+=way*pace*cos(m);q.angle+=way*turn*pace
 }
 return far
}
// Everybody whom it could touch: on foot with a little air around them, and vehicles.
export function others(people,seed){
 const out=[]
 for(const a of people){
   if(a.car){if(a.seed!==seed)for(const b of a.bodies??[])out.push({...b,vx:a.vx,vz:a.vz})}
   else{out.push({x:a.x,z:a.z,radius:(a.radius??.3)+.14,person:true,vx:a.vx??0,vz:a.vz??0});if(a.cart)out.push({...a.cart,person:true})}
 }
 return out
}
export function motor(spec,row,road,{x,z,angle,speed,way=0}){
 const body=newBody(spec,{x,z,angle,speed}),wish={pedal:0,brake:0,steer:0,handbrake:false}
 body.travel=way
 const m={body,held:false,struck:0,road}
 // One moment further. input: what the hands want. all: others() of this moment.
 m.step=(city,input,all,seconds)=>{
   Object.assign(wish,{pedal:input.brake>0?0:input.pedal,brake:input.brake,steer:input.steer})
   const v=abs(body.ahead),stop=stoppingDistance(spec,v,m.road),goes=v>.2||abs(wish.pedal)>.02
   m.held=false
   if(goes){
     const back=body.ahead<-.1||body.ahead<.1&&wish.pedal<0,far=stop+.9+(.12+(m.road.delay??0))*v,free=room(back&&body.ahead>=-.1?{...body,ahead:-.11}:body,row,all,far+1.5)
     if(free<far){m.held=true;wish.pedal=0;wish.brake=max(wish.brake||0,free<stop+.6+.05*v?1:.55)}
     // Close behind somebody one only creeps.
     else if(free<far+1.5)wish.pedal*=.35
   }
   const before={x:body.x,z:body.z,angle:body.angle}
   advance(body,spec,wish,m.road,seconds)
   m.struck=0
   for(let k=0;k<4;k++){
     const me=box(body,row)
     let worst=null
     for(const o of solidsNear(city,body.x,body.z,row.long/2+1)){
       const p=press(me,o)
       if(p&&p.deep>(worst?.deep??.004))worst=p
     }
     if(!worst)break
     const into=body.ahead
     bump(body,worst.nx,worst.nz,min(worst.deep,.6),worst.x,worst.z)
     m.struck=max(m.struck,abs(into-body.ahead))
   }
   // A quay has no wall, and the map has an end.
   if(!standsWell(city,body,row)){
     m.struck=max(m.struck,abs(body.ahead));Object.assign(body,before,{ahead:-.15*body.ahead,aside:0,spin:0})
   }
   return m
 }
 // It stands: the ticks that are still to come say so.
 m.stay=(tape,time)=>{
   const last=floor(time*HZ)+LEAD+1
   while(tape.from+tape.rows.length/WIDTH<=last)write(tape,{...m.pose(),speed:0})
 }
 m.pose=()=>({x:body.x,z:body.z,angle:body.angle,speed:body.ahead,steer:body.steer,way:body.travel})
 // The tape, some ticks ahead: where it gets to if the hands stay as they are.
 m.tell=(tape,time)=>{
   const last=floor(time*HZ)+LEAD
   let next=tape.from+tape.rows.length/WIDTH
   if(next>last)return
   const q={...body}
   let t=time
   for(;next<=last;next++){
     // The first of them is three ticks away, and one step of the car ends after a fifth of a second.
     for(;next/HZ-t>1e-9;t=min(next/HZ,t+1/HZ))advance(q,spec,wish,m.road,min(1/HZ,next/HZ-t))
     write(tape,{x:q.x,z:q.z,angle:q.angle,speed:q.ahead,steer:q.steer,way:q.travel})
   }
 }
 return m
}
