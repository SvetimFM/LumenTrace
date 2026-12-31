// Small hulls disturb the same free surface as traffic. Sample their
// pressure at 8 Hz of the rigid clock. Neither redraws nor shutter samples
// add impulses. Retain only a short causal history in the active solver.
import {live} from './made.js?v=a24778a34563'
import {TICK} from './throw.js?v=a24778a34563'
import {propagate} from './wakes.js?v=a24778a34563'
import {WAKE} from './tyre-tracks.js?v=a24778a34563'
const {sqrt,hypot,exp,min,max,abs,PI}=Math
const windows=new WeakMap(),lifetime=2.6,interval=15
const loss=t=>max(0,min(1,(lifetime-t)/.6))
function apply(list,w,x,z,time,size,depth,ignore){
 for(const p of list){
   if(p.id===ignore)continue
   const t=time-p.time,reach=p.r*2+(p.speed+.28)*t
   if(t>=lifetime||abs(p.x+t*p.u-x)>reach||abs(p.z+t*p.v-z)>reach)continue
   const q=loss(t),fade=exp(-.91*t)
   propagate(p,w,x,z,t,size,depth,t*p.u,t*p.v,fade*q*q*(3-2*q),
     -fade*q*(.91*q*(3-2*q)+10*(1-q)))
 }
 return w
}
export function driftField(){
 const list=[]
 function water(w,x,z,b,k){
   if(!w||!b.tag)return w
   if(!(k%interval)){
     b.ex=+w.vx||0;b.ez=+w.vz||0;b.waterline=w.level
   }
   if(!list.length)return w
   const size=sqrt(b.wide/PI),depth=w.level-b.y,time=k*TICK
   return apply(list,w,x,z,time,size,depth,b.tag)
 }
 function shed(bodies,k){
   if(k%interval)return
   const time=k*TICK
   while(list.length&&time-list[0].time>=lifetime)list.shift()
   for(const b of bodies){
     if(!b.tag||b.asleep||b.kinematic||b.disc||!Number.isFinite(b.waterline)||b.wet<.018||b.wet>.97)continue
     const u=b.ex,v=b.ez,a=b.v[0]-u,c=b.v[2]-v,speed=hypot(a,c)
     if(speed<.05)continue
     const dx=a/speed,dz=c/speed,r=min(.5,sqrt(b.wide/PI))
     // A pressure dipole aligned with the velocity through the water.
     // The excited wave vanishes as the body comes to rest in the flow.
     const load=min(1,5*b.wet,5*(1-b.wet)),gain=min(1.1,speed/sqrt(9.81*r))
     const k=2.4/r,group=.5*sqrt(9.81/k)
     for(const sign of [-1,1]){
       list.push({x:b.x-sign*dx*r*.86,z:b.z-sign*dz*r*.86,y:b.waterline,u,v,time,
         dx,dz,r,k,force:load*gain*(sign<0?.84:.44),sign,speed:group,id:b.tag})
     }
   }
   if(list.length>384)list.splice(0,list.length-384)
 }
 return {water,shed,bind(p,time){windows.set(p,{list,time})}}
}

function history(s){
 for(const r of s.made??[]){
   if(!r.does?.fall?.p)continue
   const source=windows.get(live.get(r.id))
   if(source?.time===s.time)return source.list
 }
}

export function driftAt(s,w,x,z,radius=0,depth=0){
 const list=history(s)
 return list?apply(list,w,x,z,s.time,radius,depth):w
}

export function driftWakes(s,emit){
 const list=history(s)
 if(!list)return
 for(const p of list){
   const t=s.time-p.time
   if(t<=0||t>=lifetime)continue
   const x=p.x+t*p.u,z=p.z+t*p.v
   if((x-s.target[0])**2+(z-s.target[2])**2>70*70)continue
   const q=loss(t),force=p.force*exp(-.91*t)*q*q*(3-2*q)
   emit(x,p.y,z,p.dx,p.dz,0,p.sign,p.r,t,0,force,WAKE,p)
 }
}
