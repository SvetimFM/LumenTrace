// A crosswind accelerates an airborne water parcel from the moment
// it leaves the outlet. Integrate the actual intervals it lived through.
// Every edit to the wind adds a quadratic term. This gives the motion,
// heat, tyre and pavement solvers a single history independent of fps.
import {rainfall} from './weather.js?v=a24778a34563'
const {min,max,exp}=Math
const drift=.085
export const sprayWind=v=>max(0,min(3,v/1.05))
export function gusts(s,q,from,now){
 const tape=[]
 rainfall(s,q,from,now,(at,rain,speed)=>{
   const w=sprayWind(speed),prev=tape.at(-1)?.w
   if(w!==prev)tape.push({at,w,jump:w-(prev??0)})
 },true)
 if(!tape.length){const w=sprayWind(q.breeze);tape.push({at:from,w,jump:w})}
 return tape
}
// Displacement due to a step in acceleration is a delta times half
// the squared time under that step. A change before launch acts on
// the entire flight. Later changes affect only the part after them.
// A derivative here follows one parcel (its age increases with t).
// Omitting motion also serves fixed-duration landing integrals.
export function deflection(tape,t,age,motion=null){
 let x=0,speed=0
 for(let i=tape.length-1;i>=0;i--){
   const {at,jump,w}=tape[i]
   if(t-at>=age){x+=w*age*age;speed+=w*age;break}
   if(t>at){x+=jump*(t-at)**2;speed+=jump*(t-at)}
 }
 if(motion)motion.ux=2*drift*speed
 return drift*x
}
// Within an interval of emission dates the contributions from the
// more recent changes are constants. Only the wind at launch multiplies
// age squared. The same decomposition holds for velocity.
function airborne(p,tape,now,air){
 let shift=0,speed=0,old=p.young
 for(let i=tape.length-1;i>=0&&old<p.old;i--){
   const {at,w,jump}=tape[i],edge=now-at
   const young=old
   old=min(p.old,max(young,i===0?p.old:edge))
   if(old>young)air.push({...p,young,old,x:p.x+shift,z:p.z-.36*shift,wind:w,driftSpeed:speed})
   shift+=drift*jump*edge*edge
   speed+=2*drift*jump*edge
 }
}
// Between a change and the arrival of the last parcel it affects,
// integrate the moving footprint over short intervals. Simpson's rule
// gives the exact mean displacement on each quadratic piece. Use it
// for the fuel and pavement alike. Steady weather needs one term.
export function transport(p,now,tape,air,arrivals,surface){
 const {flight:T,ago,fallen,drained}=p
 airborne(p,tape,now,air)
 // Pedestrians anticipate the advancing edge, including the period
 // when it is overhead and has not touched the ground yet.
 p.drift=deflection(tape,now,p.old)
 const end=now-drained,start=end-fallen
 if(!(end>start))return
 const edges=[start,end]
 for(let i=1;i<tape.length;i++){
   const t=tape[i].at
   if(t>=end||t+T<=start)continue
   for(let j=0;j<=16;j++){
     const knot=t+j*T/16
     if(knot>start&&knot<end)edges.push(knot)
   }
 }
 edges.sort((a,b)=>a-b)
 let water=0
 const film=[]
 for(let i=1;i<edges.length;i++){
   const a=edges[i-1],b=edges[i]
   if(b<=a)continue
   const d=edges.length===2?deflection(tape,b,T):
     (deflection(tape,a,T)+4*deflection(tape,.5*(a+b),T)+deflection(tape,b,T))/6
   const x=p.x+d,z=p.z-.36*d
   arrivals.push({x,z,a,b,p})
   const mass=5*p.rate*(-Math.expm1((a-b)/5))*exp((b-now)/5)
   water+=mass
   if(edges.length===2){
     if(p.current||water>1e-6)surface.push({...p,x,z,water})
   }else{
     // Deposit between adjacent positions on the wind axis. The
     // packet stays bounded even if the wind dial changes every tick.
     // Linear weights retain both total mass and its first moment.
     const u=min(16,max(0,d*16/(3*drift*T*T))),j=u|0
     film[j]=(film[j]??0)+mass*(1-(u-j))
     if(u>j)film[j+1]=(film[j+1]??0)+mass*(u-j)
   }
 }
 p.water=water
 if(p.current||water>1e-6)film.forEach((water,j)=>{
   const d=j*(3*drift*T*T)/16
   surface.push({...p,x:p.x+d,z:p.z-.36*d,water})
 })
}
