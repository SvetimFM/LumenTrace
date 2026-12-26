// How a throw is written down. It is small and stands alone, so that a sentence or a link
// can throw something before the module that lets things fall is here.
import {at,change} from './made.js?v=0e2865b371bb'
import {frameFrom} from './solids.js?v=0e2865b371bb'
const {floor,sqrt}=Math
// The clock of what falls: 120 ticks a second, from the same zero as the world's.
export const TICK=1/120
export const tickOf=time=>floor(time/TICK+1e-6)
// A frame as a quaternion w, x, y, z.
export function turnOf(m){
 const t=m[0]+m[4]+m[8];let q
 if(t>0){const s=2*sqrt(1+t);q=[s/4,(m[5]-m[7])/s,(m[6]-m[2])/s,(m[1]-m[3])/s]}
 else if(m[0]>m[4]&&m[0]>m[8]){const s=2*sqrt(1+m[0]-m[4]-m[8]);q=[(m[5]-m[7])/s,s/4,(m[3]+m[1])/s,(m[6]+m[2])/s]}
 else if(m[4]>m[8]){const s=2*sqrt(1+m[4]-m[0]-m[8]);q=[(m[6]-m[2])/s,(m[3]+m[1])/s,s/4,(m[7]+m[5])/s]}
 else{const s=2*sqrt(1+m[8]-m[0]-m[4]);q=[(m[1]-m[3])/s,(m[6]+m[2])/s,(m[7]+m[5])/s,s/4]}
 const l=1/sqrt(q[0]**2+q[1]**2+q[2]**2+q[3]**2)
 return q.map(v=>v*l)
}
// The record begins to fly now, or at the tick k. Without a speed it is let go.
export function thrown(s,id,v=[0,0,0],w=[0,0,0],k=tickOf(s.time)){
 const r=at(s,id);if(!r)return null
 return change(s,id,{does:{...r.does,fall:{k,p:[...r.at],q:turnOf(frameFrom(...r.turn)),v:[...v],w:[...w]}}})
}
