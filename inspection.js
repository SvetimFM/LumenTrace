// Every scale down to the microscope uses the same district, material and
// camera projection. Store one chief ray in district metres. Reconstruct
// from it on each gesture to avoid incremental drift through the surface.
import {filmScale,formats} from './world.js?v=a2675409e454'
import {frameBasis,lensCentre,nadir} from './spatial.js?v=a2675409e454'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const difference=(p,q)=>p.map((x,i)=>x-q[i])
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
export const snapshot=({yaw,pitch,target,distance,lens,optic,profile,focus,stop,blades,sensor})=>
 ({yaw,pitch,target:[...target],distance,lens,optic,profile,focus,stop,blades,sensor})
export function selection(hit){
 if(!hit||hit[0]===-2||!(hit[1]>.002)||!Number.isFinite(hit[1]))return null
 const point=Array.from(hit.slice(2,5)),t=hit[5],k=hit[9]
 if(point.length!==3||point.some(x=>!Number.isFinite(x)||Math.abs(x)>550))return null
 const name=hit[0]>=0?'Object':t===9&&k>=126&&k<=128?'Bark':t===9&&k>=120&&k<=124?'Foliage':
    t===4?'Water':k===82?'Stone':t===20?'Ground':t===7?'Structure':'Surface'
 return {point,name,meter:hit.meter||0}
}
function focusAt(s,point){
 s.focus=clamp(dot(difference(point,lensCentre(s)),frameBasis(s)[0]),.002,998)
}
// Invert the perspective projection, keeping the picked point at the
// pointer even on a rolled-off, wide-angle edge or portrait viewport.
export function anchorLens(s,point,{x,y,w,h}){
 const v=difference(point,lensCentre(s)),scale=filmScale(s,w,h)
 const u=(x-w/2)/scale,b=(h/2-y)/scale
 const sin=v[1]/Math.hypot(...v)*Math.sqrt(1+u*u/(1+b*b))
 s.pitch=clamp(Math.atan(b)-Math.asin(clamp(sin,-1,1)),-nadir,nadir)
 s.yaw+=delta(Math.atan2(v[0],v[2])-Math.atan2(u,Math.cos(s.pitch)+b*Math.sin(s.pitch))-s.yaw)
 focusAt(s,point)
}
export function startDetail(s,chosen,home=snapshot(s)){
 const {point,name}=chosen,eye=lensCentre(s),v=difference(point,eye),range=Math.hypot(...v)
 if(range<.002)return false
 const heading=Math.atan2(v[0],v[2]),pitch=-Math.atan2(v[1],Math.hypot(v[0],v[2]))
 const base={eye,range,meter:chosen.meter||0,ray:v.map(x=>x/range),yaw:s.yaw,pitch:s.pitch,
   turn:delta(heading-s.yaw),tilt:pitch-s.pitch}
 // Do not walk through far unloaded cells. Use a smaller projection
 // window at the working distance, still tracing a new ray per pixel.
 base.near=Math.min(range,Math.max(.22,s.lens*.0012,range-160))
 s.inspect={home:s.inspect?.home||home,point,name,base,ratio:1,deep:s.inspect?.deep??true,amount:0}
 s.optic=0;s.profile=undefined;s.distance=0
 return true
}
export function detailLimits(s){
 const {point,base,ratio}=s.inspect
 const range=base?.range??Math.hypot(...difference(point,lensCentre(s)))
 const life=range*1000/s.lens
 // Keep a floor on resolvable features as float32 spacing grows with
 // distance from the local origin. Finer structure belongs to the slide.
 const mm=Math.max(4,...point.map(x=>Math.abs(x)*.05))
 const maximum=Math.min(1e5*range/(base?.near??range),life*formats[s.sensor||0][1]/mm)
 return {life:Math.log2(life),max:Math.max(0,Math.log2(maximum)),amount:base?s.inspect.amount:Math.log2(ratio)}
}
export function detailZoom(s,amount){
 const d=s.inspect,{base,point}=d
 d.amount=clamp(amount,0,detailLimits(s).max)
 const zoom=2**d.amount
 // Shared frames have the exact projection but no private approach path.
 if(!base){d.ratio=zoom;return}
 const distance=Math.max(base.near,base.range/zoom)
 d.ratio=clamp(zoom*distance/base.range,1,1e5)
 // Blend the spot reading in only as the patch fills the frame.
 d.meter=base.meter*clamp(d.amount/Math.max(1,detailLimits(s).life),0,1)**2
 s.target=point.map((x,i)=>x-base.ray[i]*distance)
 const t=clamp(d.amount/1.25,0,1),ease=t*t*(3-2*t)
 s.yaw=base.yaw+base.turn*ease+(d.panX||0)
 s.pitch=clamp(base.pitch+base.tilt*ease+(d.panY||0),-nadir,nadir)
 focusAt(s,point)
}
export function detailSpan(s,w,h){
 return 1000*Math.max(w,h)*dot(difference(s.inspect.point,lensCentre(s)),frameBasis(s)[0])/filmScale(s,w,h)
}
export function leaveDetail(s){
 if(!s.inspect)return
 const {home}=s.inspect
 delete s.inspect
 if(home)Object.assign(s,{...home,target:[...home.target]})
 else if(s.start){
   s.target=s.start.slice(0,3)
   ;[s.yaw,s.pitch,s.lens,s.focus]=s.start.slice(3)
 }
}
