// The town goes on under the wheels. A map is 600 m wide, and whoever drives towards its
// edge gets the next one while they drive, as somebody on foot does (advance in stream.js).
// Its traffic is another one, but who is in the street goes on there. Where this car did
// not come along, it takes the number of the one that would be nearest there, never that of
// a carriage on its rails, and keeps its paint, its plate and its driver.
import {advance,peekMesh,scheduled} from './stream.js?v=0e2865b371bb'
import {trafficAt} from './streets.js?v=0e2865b371bb'
import {tapeOf,HZ} from './driven.js?v=0e2865b371bb'
import {cameAlong} from './traffic-time.js?v=0e2865b371bb'
const {hypot,floor}=Math
// The town that belongs to the scene. Between two pictures the page still has the last one.
export function townOf(world,s){
 const c=world.city()??undefined
 return !c||!s?.key||c.key===s.key?c:peekMesh(s)??c
}
// Whether the next streets are on their way.
export const coming=s=>!!scheduled(s)?.loading
// s.target is where the car is. body goes along. null: it is still the same map. Otherwise
// the town, how far everything has moved, and the new tape with nothing on it yet.
export function onward(s,body,seed,ask){
 const old=tapeOf(s,seed),[x,,z]=s.target
 if(!old||!s.stream||!advance(s,undefined,ask))return null
 const dx=x-s.target[0],dz=z-s.target[2]
 body.x-=dx;body.z-=dz
 const city=peekMesh(s)??undefined,free=trafficAt(s,city,undefined,true).filter(a=>a.car&&a.seed!==undefined&&!a.free&&a.train==null)
 // Whoever was on the road goes on there with their own number (handover.js), this car too.
 let next=cameAlong(s,seed)?{seed}:null,near=Infinity
 if(!next)for(const a of free){const d=hypot(a.x-body.x,a.z-body.z);if(d<near){near=d;next=a}}
 // Nobody drives there. Then there is no car to be.
 if(!next)return {city,dx,dz,tape:null}
 // From the tick on that is running: nobody has worked out one with this car in it.
 const tape={seed:next.seed,kind:old.kind,from:floor(s.time*HZ),rows:[],open:true,paint:old.paint,paint2:old.paint2,look:old.look??old.seed}
 s.drives=[tape]
 return {city,dx,dz,tape}
}
