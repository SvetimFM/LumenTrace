// An aperture is spatial, not a screen-space link. Plane intersections use
// the same yaw and scale as the model in lettering.js. Destinations are an
// append-only table. Shared photographs contain an index, never a URL.
import {heightAt} from './ground.js?v=21db25e10399'
import {frameBasis,pointRay} from './stage.js?v=21db25e10399'
export const gateways=[
 ['orbit','Far Meridian'],['alpine','Mirror Lake'],['estuary','Tidal City'],
 ['quay','Glass Quay'],['canyon','Red Narrows'],['grove','Maple grove'],
 [7,'Flowers'],[9,'Macro'],[10,'Nocturne'],[0,'Glass tide'],['pavilion','The Pavilion'],['blossom','Cherry blossom'],
 ['tokyo','Shibuya'],['seattle','Pike Place'],['nyc','Times Square'],['paris','Étoile'],
 ['london','Westminster'],['venice','Rialto'],['chamonix','Chamonix'],['geiranger','Geiranger'],['fuji','Lake Kawaguchi'],
 ['drop','Living Drop'],[8,'Portrait'],[1,'Neon rain'],[2,'Light studio'],[3,'Blue hour'],[4,'Sun pool'],[5,'Afterglow'],[13,'Rain Glass']
]
export const isGate=o=>o?.form===7&&Number.isInteger(o.gate)&&!!gateways[o.gate]
function local(o,x,y,z){
 const a=Math.cos(o.angle),b=Math.sin(o.angle)
 return [(a*(x-o.x)-b*(z-o.z))/o.r,(y-o.y)/o.r,(b*(x-o.x)+a*(z-o.z))/o.r]
}
export function gateBetween(s,point,ray,reach){
 let first=null
 for(const o of s.objects){
   if(!isGate(o))continue
   const [u,v,d]=local(o,...point),[x,y,z]=local(o,...point.map((p,j)=>p+ray[j]))
   if(Math.abs(z-d)<1e-8)continue
   const t=-d/(z-d)
   if(t<0||t>reach)continue
   if(Math.abs(u+t*(x-u))<=.71&&Math.abs(v+t*(y-v))<=1.21){first=o;reach=t}
 }
 return first
}
export function gateAt(s,w,h,x,y,hit){
 if(!s.objects.some(isGate))return null
 // The rendered hit includes the off-axis projection of physical primes.
 const depth=hit[0]===-2?Infinity:hit[1]
 let ray=pointRay(s,w,h,x,y)
 if(s.optic&&depth>0&&Number.isFinite(depth))ray=s.target.map((p,i)=>(hit[2+i]-p)/depth)
 return gateBetween(s,s.target,ray,depth)
}
export function crossedGate(s,from){
 if(!from||!s.objects.some(isGate))return null
 const drift=s.target.map((v,i)=>v-from[i])
 if(Math.hypot(...drift)>5)return null
 return gateBetween(s,from,drift,1)
}
export function portalPose(s,o){
 const [f]=frameBasis(s),d=Math.min(8,Math.max(3.4,s.lens*.147))
 o.x=s.target[0]+f[0]*d;o.z=s.target[2]+f[2]*d
 o.r=1.18;o.y=Math.max(heightAt(s.ground,o.x,o.z)+o.r*1.5+.012,s.target[1]+f[1]*d)
 o.angle=s.yaw
}
export const validSeed=n=>Number.isInteger(n)&&n>=1&&n<=16000000
export const freshSeed=()=>1+Math.floor(Math.random()*16000000)
export const worldID=s=>s.experiment?'lab':s.type===6?(s.spot||s.preset||s.overlook||s.landmark||s.field||s.key):s.type
export const worldDate=s=>s.field==='pavilion'?s.worldDate||s.date:s.date||s.worldDate
export const groveSpot=id=>id==='grove'||id==='blossom'
export function seasonStop(id){
 return id==='blossom'?{date:'2026-04-02',hour:14.5}:{date:'2026-10-18',hour:13.5}
}
export function grove(s,spot='grove'){
 const spring=spot==='blossom'
 const [x,y,z]=spring?[-5,1.63,-9.5]:[-.25,1.55,-9.35]
 Object.assign(s,{spot,name:spring?'Cherry blossom':'Maple grove',
   target:[x-(s.ox||0),y,z-(s.oz||0)],yaw:spring?-1.18:-.484,pitch:spring?-.23:-.225,
   focus:spring?9.5:12,lens:spring?21:25,stop:4,optic:0,profile:undefined,landing:undefined})
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
