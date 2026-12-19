// Store the chief ray in the current scene's coordinates. Reconstruct from
// it on each gesture or film frame to avoid incremental drift at the surface.
import {filmScale,formats} from './world.js?v=85795f56c66f'
import {frameBasis,lensCentre,nadir} from './spatial.js?v=85795f56c66f'
import {inspectionNear,inspectionRange,imageScale} from './zoom.js?v=85795f56c66f'
import {specimen,siteInfo} from './specimen.js?v=85795f56c66f'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const difference=(p,q)=>p.map((x,i)=>x-q[i])
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
export const snapshot=({yaw,pitch,target,distance,lens,optic,profile,focus,stop,blades,sensor})=>
 ({yaw,pitch,target:[...target],distance,lens,optic,profile,focus,stop,blades,sensor})
export function selection(hit,s){
 if(!hit||!Number.isInteger(hit[0])||hit[0]===-2||!(hit[1]>inspectionNear(s))||!Number.isFinite(hit[1]))return null
 const point=Array.from(hit.slice(2,5)),t=hit[5],k=hit[9]
 if(point.length!==3||point.some(x=>!Number.isFinite(x)))return null
 if(point.some(x=>Math.abs(x)>550)&&(!s?.target||!(Math.hypot(...difference(point,lensCentre(s)))<=inspectionRange)))return null
 const name=s?siteInfo(specimen(s,hit)).label:hit[0]>=0?'Object':
    t===9&&k>=126&&k<=128?'Bark':t===9&&k>=120&&k<=124?'Foliage':
    t===4?'Water':k===82?'Stone':t===20?'Ground':t===7?'Structure':'Surface'
 return {point,name,meter:hit.meter||0}
}
function focusAt(s,point){
 s.focus=clamp(dot(difference(point,lensCentre(s)),frameBasis(s)[0]),inspectionNear(s),998)
}
// Invert the perspective projection, keeping the picked point at the
// pointer even on a rolled-off, wide-angle edge or portrait viewport.
export function anchorLens(s,point,{x,y,w,h}){
 const eye=lensCentre(s),v=difference(point,eye),range=Math.hypot(...v)
 let scale=filmScale(s,w,h)
 if((s.type===9||s.type===13)&&!s.inspect&&!s.optic){
   // Macro projection breathes as the focus plane moves. Solve simultaneously
   // for the axial distance z and off-axis displacement r*(z-f).
   const r2=((x-w/2)**2+(h/2-y)**2)/(scale/imageScale(s))**2,f=s.lens*.001
   const z=(r2*f+Math.sqrt(Math.max(0,(1+r2)*range**2-r2*f*f)))/(1+r2)
   scale=scale/imageScale(s)*imageScale({...s,focus:clamp(z,inspectionNear(s),998)})
 }
 const u=(x-w/2)/scale,b=(h/2-y)/scale
 const sin=v[1]/range*Math.sqrt(1+u*u/(1+b*b))
 s.pitch=clamp(Math.atan(b)-Math.asin(clamp(sin,-1,1)),-nadir,nadir)
 s.yaw+=delta(Math.atan2(v[0],v[2])-Math.atan2(u,Math.cos(s.pitch)+b*Math.sin(s.pitch))-s.yaw)
 // Studio cameras normally orbit a target. During a zoom, rotate about
 // their entrance pupil instead, retaining the original orbit distance.
 if(s.distance)s.target=frameBasis(s)[0].map((x,i)=>eye[i]+s.distance*x)
 focusAt(s,point)
}
export function startDetail(s,chosen,home=snapshot(s)){
 if(!chosen)return false
 const {point,name}=chosen,eye=lensCentre(s),v=difference(point,eye),range=Math.hypot(...v)
 if(!Number.isFinite(range)||range<inspectionNear(s)||range>inspectionRange)return false
 const heading=Math.atan2(v[0],v[2]),pitch=-Math.atan2(v[1],Math.hypot(v[0],v[2]))
 const base={eye,range,scale:s.inspect?.ratio||imageScale(s),meter:chosen.meter||0,ray:v.map(x=>x/range),yaw:s.yaw,pitch:s.pitch,
   turn:delta(heading-s.yaw),tilt:pitch-s.pitch}
 // Do not walk through far unloaded cells. Use a smaller projection
 // window at the working distance, still tracing a new ray per pixel.
 let travel=160
 for(let i=0;i<3;i++){
   const v=base.ray[i]
   if(v)travel=Math.min(travel,(Math.sign(v)*549.999-eye[i])/v)
 }
 base.near=Math.min(range,Math.max(.22,s.lens*.0012,range-travel))
 s.inspect={home:s.inspect?.home||home,point,name,base,ratio:base.scale,deep:s.inspect?.deep??true,amount:0}
 s.optic=0;s.profile=undefined;s.target=[...eye];s.distance=0
 return true
}
export function detailLimits(s){
 const {point,base,ratio}=s.inspect
 const range=base?.range??Math.hypot(...difference(point,lensCentre(s)))
 const scale=base?.scale||1,life=range*1000/(s.lens*scale)
 // Keep a floor on resolvable features as float32 spacing grows with
 // distance from the local origin. Finer structure belongs to the slide.
 const mm=Math.max(s.type===6?4:.5,...point.map(x=>Math.abs(x)*.05))
 const maximum=Math.min(1e5*range/(scale*(base?.near??range)),life*formats[s.sensor||0][1]/mm)
 return {life:Math.log2(life),max:Math.max(0,Math.log2(maximum)),amount:base?s.inspect.amount:Math.log2(ratio)}
}
export function detailZoom(s,amount){
 const d=s.inspect,{base,point}=d
 const {life,max}=detailLimits(s)
 d.amount=clamp(amount,0,max)
 const zoom=2**d.amount
 // Shared frames have the exact projection but no private approach path.
 if(!base){d.ratio=zoom;return}
 const distance=Math.max(base.near,base.range/zoom)
 d.ratio=clamp((base.scale||1)*zoom*distance/base.range,1,1e5)
 // Blend the spot reading in only as the patch fills the frame.
 d.meter=base.meter*clamp(d.amount/Math.max(1,life),0,1)**2
 s.target=base.eye.map((x,i)=>x+base.ray[i]*(base.range-distance))
 const t=max?clamp(d.amount/Math.min(1.25,max),0,1):+(amount>0),ease=t*t*(3-2*t)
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
