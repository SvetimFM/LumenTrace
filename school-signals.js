// Read the strongest input to the alarm variable at the solver's
// fixed steps. This describes one scalar, not all forces on the body.
// Keep both the last sender and the origin through memory and relays.
import {duration} from './school-pair.js?v=a24778a34563'
export function alarmLog(start,mute=false){
 const signals=[new Map()]
 function hear(time,id,sender,prior,wave,hunter){
   const tick=Math.floor((time-start)*24)+1
   if(tick>duration*24)return
   const row=signals[tick]??=new Map()
   const score=Math.max(prior,wave,hunter)
   let from=null,source='quiet',origin='quiet',hops=0,first=tick
   // Ties: retained alarm wins over the two direct inputs. A
   // passed alarm must strictly exceed the receiver's memory.
   if(score>.02){
     if(prior===score){
       from=sender
       source=from==null?'memory':'neighbour'
       const prev=signals[tick-1].get(from??id)
       origin=prev.origin
       hops=prev.hops+(from!=null)
       first=prev.first
     }else source=origin=hunter===score?'hunter':'wave'
   }
   row.set(id,{id,score,from,source,origin,hops,first})
 }
 return {signals,hear,mute}
}

// Keep the rulers and picking in the same coordinates as the animals.
// Both pools use one crop. Include the landing point even on a long cast.
export function schoolWindow(exp,groups,point){
 const [ox,oz]=exp.centre
 if(!groups)return {cx:ox,cz:oz,side:exp.side}
 let [l,b]=point,r=l,t=b
 for(const members of groups)for(const {body,state:p} of members.values()){
   const margin=.54*body.L
   l=Math.min(l,p[0]-margin);r=Math.max(r,p[0]+margin)
   b=Math.min(b,p[2]-margin);t=Math.max(t,p[2]+margin)
 }
 const side=Math.min(exp.side,Math.max(.98,r-l+.14,t-b+.14))
 const d=.5*(exp.side-side)
 const move=(c,x)=>Math.min(c+d,Math.max(c-d,x))
 return {cx:move(ox,.5*(l+r)),cz:move(oz,.5*(b+t)),side}
}
export function schoolPoint({cx,cz,side},x,y){
 return [cx+side*(x-.5),cz+side*(.5-y)]
}
export function signalCounts(row){
 let wave=0,hunter=0,passed=0,fromWave=0
 for(const {source,origin} of row.values()){
   if(source==='wave')wave++
   if(source==='hunter')hunter++
   if(source==='neighbour'){
     passed++
     if(origin==='wave')fromWave++
   }
 }
 return [wave,hunter,passed,fromWave]
}
