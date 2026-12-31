// Short, repeatable trajectories on the moving water surface. All
// emitters see the same fluid, the same moving hulls and the same
// impulses at the same time. Visibility never changes a trajectory.
import {sectionAt} from './runoff.js?v=a24778a34563'
import {submergedFlow} from './eddies.js?v=a24778a34563'
import {impactHistory} from './water.js?v=a24778a34563'
import {stirred} from './stir.js?v=a24778a34563'
import {pressureFlow} from './displacement.js?v=a24778a34563'
import {hullsOf,cutsAt,hullsAt,changedHulls} from './immersion.js?v=a24778a34563'
const {sin,cos,min,max,hypot,sqrt,floor}=Math
export const driftHz=24
const hz=driftHz,dt=1/hz

// Inverse of the integral of the parabolic velocity profile. A strip
// near the bank delivers less surface area than the fast centre.
export const streamLane=quantile=>2*sin(Math.asin(quantile)/3)

// Keep only trajectories that can be visible at this instant.
// An edit invalidates its own suffix, even on a different replay
// branch with the same number of splashes.
export function driftHistory(books,q,s,seed,level,span){
 const life=span*hz
 let b=books.get(q)
 // The same posts can survive a new release or a change of lane.
 // Cache by the geometry of the water, independently of toy IDs.
 if(!b&&q.posts)for(const [prior,record] of books){
   if(q.base!==prior.base||q.posts.length!==prior.posts?.length)continue
   if(q.posts.every((p,i)=>{
     const t=prior.posts[i]
     return p.x===t.x&&p.z===t.z&&p.a===t.a&&p.reach===t.reach
   })){
     books.delete(prior);books.set(q,b=record);break
   }
 }
 if(!b||b.seed!==seed||b.level!==level){
   if(books.size>=3)books.delete(books.keys().next().value)
   b={seed,level,paths:new Map(),events:[],lastHull:-Infinity}
   books.set(q,b)
 }
 let since=changedHulls(b,hullsOf(s))
 const recent=p=>p.length>=6&&p[2]>s.time-span-3
 const events=impactHistory(s,span+3).filter(recent),old=b.events.filter(recent)
 let i=0
 while(i<old.length&&i<events.length&&old[i].length===events[i].length&&
   old[i].every((v,k)=>v===events[i][k]))i++
 if(i!==old.length||i!==events.length)since=min(since,old[i]?.[2]??Infinity,events[i]?.[2]??Infinity)
 b.events=events.map(e=>e.slice())
 const last=hz*s.time
 for(const [j,p] of b.paths){
   const birth=p.first+(p.offset||0)
   // A return patch keyed by its impact may disappear altogether
   // on another take. Retain no orphaned trajectory from that take.
   if(birth>last||p.first+(p.ticks??life)<=last||p.free&&since*hz<=birth)b.paths.delete(j)
   else if(since<Infinity)p.done=min(p.done,max(0,floor(hz*since)-p.first))
 }
 return b
}

function tip(q,f,x,z,width){
 const w=submergedFlow(q,x,z,f.time,0,width,f.cells,f.level)
 if(f.hulls)pressureFlow(f.hulls,w,x,f.level,z,width)
 return w
}
function velocity(q,f,x,z,u,v,p){
 if(p.round){
   // A dipole moves the packet. Outside its source it is a
   // potential flow and adds no rotation to a circular patch.
   const w=submergedFlow(q,x,z,f.time,0,p.width,f.cells,f.level,true)
   if(f.hulls)pressureFlow(f.hulls,w,x,f.level,z,p.width)
   return {x:w.vx,z:w.vz,turn:w.spin}
 }
 const d=.34*p.length
 const a=tip(q,f,x-u*d,z-v*d,p.width),b=tip(q,f,x+u*d,z+v*d,p.width)
 // Keep the difference in transverse speeds. The component along
 // a floating blade would stretch it.
 return {x:.5*(a.vx+b.vx),z:.5*(a.vz+b.vz),turn:((b.vz-a.vz)*u-(b.vx-a.vx)*v)/(2*d)}
}
// Interpolation between two valid positions can cut a chord into
// a post. Apply the same clearance at the actual shutter instant.
function clear(q,p,x,z,u,v,cuts){
 // Find the nearest point along the floating segment in the metric of
 // each hull ellipse. Its tangent supports the entire segment.
 if(cuts)for(let i=0;i<cuts.length;i+=6){
   const dx=x-cuts[i],dz=z-cuts[i+1]
   if(dx*dx+dz*dz>(cuts[i+5]+p.length)**2)continue
   const a=cuts[i+2],b=cuts[i+3],c=cuts[i+4]
   const A=a*u+b*v,B=b*u+c*v,d=p.round?0:.37*p.length
   const t=min(d,max(-d,(A*dx+B*dz)/(A*u+B*v)))
   let X=dx-u*t,Z=dz-v*t
   if(X*X+Z*Z<1e-18){X=-v*1e-8;Z=u*1e-8}
   const nx=a*X+b*Z,nz=b*X+c*Z,L=hypot(nx,nz)
   const r2=nx*X+nz*Z,gap=(r2-sqrt(r2))/L
   if(gap<p.width){
     const push=(p.width-gap)/L
     x+=nx*push;z+=nz*push
   }
 }
 if(q.posts)for(const post of q.posts){
   const dx=x-post.x,dz=z-post.z,reach=p.round?0:.52*p.length
   if(dx*dx+dz*dz>(post.a+p.length)**2)continue
   const r=min(reach,max(-reach,u*dx+v*dz))
   const A=dx-u*r,B=dz-v*r,gap=A*A+B*B,limit=post.a+p.width
   if(gap<limit*limit){
     if(gap<1e-18){x-=v*limit;z+=u*limit}
     else{
       const push=limit/sqrt(gap)-1
       x+=A*push;z+=B*push
     }
   }
 }
 return {x,z}
}
function advance(q,f,p,step){
 const a=p.state,j=p.done*4
 const X=a[j],Z=a[j+1],U=a[j+2],V=a[j+3]
 const m=velocity(q,f,X,Z,U,V,p),h=.5*step
 const c=cos(h*m.turn),d=sin(h*m.turn)
 const n=velocity(q,f,X+h*m.x,Z+h*m.z,U*c-V*d,U*d+V*c,p)
 const g=cos(step*n.turn),l=sin(step*n.turn),u=U*g-V*l,v=U*l+V*g
 let x=X+step*n.x,z=Z+step*n.z
 const finish=clear(q,p,x,z,u,v,f.cuts)
 x=finish.x;z=finish.z
 // Spray can fall back into the lake beyond either side of the
 // inflow. Only objects arriving down the reach start in its banks.
 if(!p.free){
   z=max(q.start,z)
   const row=sectionAt(q,z),space=max(0,row.r-.5*p.length)
   x=row.x+max(-space,min(space,x-row.x))
 }
 a[j+4]=x;a[j+5]=z;a[j+6]=u;a[j+7]=v
 p.done++
}

export function driftPaths(b,q,s,paths,each){
 const tick=s.time*hz,end=floor(tick),frac=tick-end
 let start=end+1
 for(const p of paths)start=min(start,p.first+p.done)
 // Advance all the parcels at a given time together. Eddies are now
 // positioned once for the entire section on a cold seek.
 const stamp={...s}
 for(let k=start;k<=end;k++){
   const t=k*dt,cells=[]
   stamp.time=t
   if(b.events.length)stirred(stamp,q,null,w=>cells.push(w),b.events)
   const f={level:b.level,time:t+.5*dt,hulls:hullsAt(b.tape,t),cuts:cutsAt(b.tape,t),cells}
   for(const p of paths)if(p.first+p.done===k){
     // Falling spray lands between two clock ticks. Advance only
     // the fraction remaining in the first interval, sampling the
     // current at its midpoint. Later intervals are shared again.
     if(!p.done&&p.offset){
       const wait=p.offset*dt
       advance(q,{...f,time:f.time+.5*wait},p,dt-wait)
     }else advance(q,f,p,dt)
   }
 }
 const cuts=cutsAt(b.tape,s.time)
 for(const p of paths){
   const at=end-p.first
   const offset=p.offset||0
   const alpha=at===0&&offset?max(0,(frac-offset)/(1-offset)):frac
   const lerp=i=>p.state[4*at+i]+alpha*(p.state[4*at+i+4]-p.state[4*at+i])
   const U=lerp(2),V=lerp(3),D=hypot(U,V)||1,u=U/D,v=V/D
   const {x,z}=clear(q,p,lerp(0),lerp(1),u,v,cuts)
   each(p,x,z,u,v,(at+frac-offset)*dt)
 }
}
