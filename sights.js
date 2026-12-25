// What a good driver says when something famous comes into view: which side to look, its name
// and the one thing to know about it. Once for each, and only if no house hides it.
import {famousIn,noteOf,footReach} from './famous.js?v=21db25e10399'
import {obstacles,detour} from './obstacles.js?v=21db25e10399'
const {hypot,atan2,PI,min,round}=Math
// So high above the horizon that nobody misses it: 9 degrees. A tower of 330 m counts from 2 km.
const TALL=.16
export const sideOf=turn=>{const a=turn-2*PI*round(turn/(2*PI)),b=a<0?-a:a;return b<.45?'Ahead':b>2.5?'Behind you':a>0?'On the left':'On the right'}
// eye: {x, z, up, yaw}, up in metres above the ground. seen: a Set of what has been said.
export function sightFrom(map,eye,seen=new Set()){
 let best=null
 for(const q of famousIn(map)){
   if(seen.has(q.id))continue
   const dx=q.x-eye.x,dz=q.z-eye.z,d=hypot(dx,dz),near=footReach(q),size=q.high/hypot(d,eye.up)
   // Whoever stands inside of it does not need to be told, and up in the air one looks far.
   if(d<near*.8+4&&eye.up<q.high||size<TALL)continue
   // Its upper part, at the edge of its own walls.
   const k=min(.9,near/d),top=q.high*.85,to=[eye.x+dx*(1-k),eye.up+(top-eye.up)*(1-k),eye.z+dz*(1-k)]
   if(detour(obstacles(map),[eye.x,eye.up,eye.z],to)>0)continue
   if(!(best?.size>=size))best={id:q.id,name:q.name,size,note:noteOf(q),side:eye.up>q.high*1.3&&d<eye.up?'Below you':sideOf(atan2(dx,dz)-eye.yaw)}
 }
 return best
}
