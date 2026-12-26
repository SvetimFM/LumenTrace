import {inspectionNear,pinhole,dioptres,metres} from './zoom.js?v=1f299a82ae99'
import {surfaceGate} from './surface-frame.js?v=1f299a82ae99'
import {wingPoint} from './bee.js?v=1f299a82ae99'
import {wingHit} from './continuum.js?v=1f299a82ae99'
import {substanceOf} from './surface-material.js?v=1f299a82ae99'
// Every scale down to the microscope uses the same district, material and
// camera projection. Store one chief ray in district metres. Reconstruct
// from it on each gesture to avoid incremental drift through the surface.
import {addressHit,resolveSite,resolveSupport} from './surface-site.js?v=1f299a82ae99'
import {minimumField} from './matter-depth.js?v=1f299a82ae99'
import {filmScale,formats,glass} from './world.js?v=1f299a82ae99'
import {frameBasis,lensCentre,nadir} from './spatial.js?v=1f299a82ae99'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const difference=(p,q)=>p.map((x,i)=>x-q[i])
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
export const snapshot=({yaw,pitch,target,distance,lens,optic,profile,focus,stop,blades,sensor})=>
 ({yaw,pitch,target:[...target],distance,lens,optic,profile,focus,stop,blades,sensor})
// A recorded ray may specify a sensor gate independently of CSS size.
// A fixed arithmetic scale keeps the WASM ray identical on every display.
export function pickFrame({x,y,aspect},{width,height}){
 const w=aspect?640:width,h=aspect?w/aspect:height
 return {x:x*w,y:y*h,w,h}
}
export function selection(hit){
 if(!hit||hit[0]===-2||!(hit[1]>=.00025)||!Number.isFinite(hit[1]))return null
 const point=Array.from(hit.slice(2,5)),t=hit[5],k=hit[9]
 if(point.length!==3||point.some(x=>!Number.isFinite(x)||Math.abs(x)>4e6))return null
 const made=!hit.flight&&(hit[0]<0||t!==18&&t!==19)&&substanceOf(t,k)
 const name=hit.animal?hit.animal.label:made?made.label:hit.flight?(hit.flight[0]?'Insect':'Bird'):hit[0]>=0?'Object':t===9&&k===129?'Grass':t===9&&k===130?'Leaves':t===9&&k>=126&&k<=128?'Bark':t===9&&k>=120&&k<=124?'Foliage':
    t===-5?'Light table':t===4?'Water':t===-1?'Liquid':k===82?'Stone':t===20?'Ground':t===7?'Structure':'Surface'
 return {point,name,meter:hit.meter||0,hit}
}
function focusAt(s,point){
 s.focus=clamp(dot(difference(point,lensCentre(s)),frameBasis(s)[0]),inspectionNear(s),998)
}
// Invert the perspective projection, keeping a direction at the pointer
// even on a rolled-off, wide-angle edge or portrait viewport. The camera
// turns about its eye. An orbiting one takes its centre along: turning
// about that centre would carry the eye sideways, and something else could
// come between it and the point it was shown.
export function aimAt(s,v,{x,y,w,h}){
 const eye=lensCentre(s),scale=filmScale(s,w,h)
 const u=(x-w/2)/scale,b=(h/2-y)/scale
 const sin=v[1]/Math.hypot(...v)*Math.sqrt(1+u*u/(1+b*b))
 s.pitch=clamp(Math.atan(b)-Math.asin(clamp(sin,-1,1)),-nadir,nadir)
 s.yaw+=delta(Math.atan2(v[0],v[2])-Math.atan2(u,Math.cos(s.pitch)+b*Math.sin(s.pitch))-s.yaw)
 if(!s.distance)return
 const [axis]=frameBasis(s)
 // The camera of Rain Glass always looks at the plane of its pane.
 const wet=s.type===13&&axis[2]>.1
 if(wet)s.distance=-eye[2]/axis[2]
 s.target=eye.map((q,i)=>q+s.distance*axis[i])
 if(wet)s.target[2]=0
}
export function anchorLens(s,point,px){
 aimAt(s,difference(point,lensCentre(s)),px)
 focusAt(s,point)
}
export const endField=minimumField/1e9
export function startDetail(s,chosen,home=snapshot(s),px,aside){
 const {name,hit}=chosen,eye=lensCentre(s)
 if(hit?.section&&s.inspect?.site){
   const {site,u,v}=hit.section,d=s.inspect
   d.site=structuredClone(site)
   d.panX=u-d.base.u;d.panY=v-d.base.v
   refreshAnchor(s)
   return true
 }
 const source=hit?.observation?.scene()??s
 const site=hit?addressHit(source,hit):null
 // Use the unrounded local address on a moving instance. Its district
 // float32 coordinates may already be several wing cells away, and in a
 // world that runs it has moved on since the ray was cast.
 const resolved=site&&(resolveSupport(s,site)??resolveSupport(source,site))
 const point=resolved&&Math.hypot(...difference(resolved,chosen.point))>1e-14?resolved:chosen.point
 const view=px||{x:750,y:500,w:1500,h:1000}
 const {x,y,w,h}=view,long=Math.max(w,h)
 const [axis,right,up]=frameBasis(s),arm=difference(point,eye)
 const z=dot(arm,axis)
 if(!(z>=inspectionNear(s)&&long>0))return false
 const width=z*long/filmScale(s,w,h)
 const base={eye,range:z,meter:chosen.meter||0,yaw:s.yaw,pitch:s.pitch,
   u:(x-w*.5)/long,v:(h*.5-y)/long,aspect:w/h}
 // Travel along the selected chief ray up to the working distance. A
 // parallel projection window then narrows without moving through the hit.
 base.near=Math.min(z,Math.max(.22,s.lens*.0012,glass[s.optic]?.[3]||0))
 // A real chief ray may leave a lens several millimetres away from the
 // nodal point. Keep its lateral residual as well as its axial depth.
 base.offset=[dot(arm,right)-width*base.u,dot(arm,up)-width*base.v]
 // After a walk the glass shows the point beside the pointer. It comes over
 // while the pupil closes, together with that residual.
 if(aside?.some(Boolean))base.aside=aside
 // A refracted image has an exit pupil of its own. The nominal field
 // is measured on the image of the object, not on the pane. Keep the
 // entrance pupil fixed and narrow the ideal relay on the transmitted ray.
 if(s.type===13&&site?.district&&hit.local?.[3]===-3&&hit.local.length===17){
   const data=hit.local.slice(7)
   const gain=dot(axis,data)*data[9]/z
   if(gain>1e-6&&Number.isFinite(gain)){
     base.through=[...data,...point,gain]
     base.near=z
   }
 }
 if(hit?.panes)base.panes=hit.panes
 // From one surface to the next the pupil of a macro stays closed.
 if(pinhole(s.inspect))base.closed=true
 base.focus=s.focus
 base.lens=s.lens
 s.inspect={home:s.inspect?.home||home,point,name,site,base,ratio:1,deep:s.inspect?.deep??true,
   ...(s.inspect?.view==='model'&&{view:'model'}),amount:0,relay:0}
 s.distance=0;s.target=eye
 base.field=s.inspect.field=width*(base.through?.[13]??1)
 s.inspect.distance=z
 refreshAnchor(s)
 return true
}
export function detailLimits(s){
 const {point,base,ratio}=s.inspect
 const range=base?.range??Math.hypot(...difference(point,lensCentre(s)))
 const life=range*1000/s.lens
 const field=base?.field??life*formats[s.sensor||0][1]/1000
 const macro=Math.max(0,Math.log2(field/.004))
 return {life:Math.log2(life),macro,max:base?.field?Math.log2(field/endField):macro,
   amount:base?s.inspect.amount:Math.log2(ratio)}
}
export function setField(s,metres){
 if(!s.inspect?.base?.field)throw RangeError('Pick a tracked surface first')
 if(!Number.isFinite(metres)||metres<=0)throw RangeError('Field must be positive metres')
 detailZoom(s,Math.log2(s.inspect.base.field/metres),true)
}
// Glass is clear to the eye and still in the way of the camera. It may go
// through a window, but it never rests inside a pane or against it.
const barrel=.03
function besideGlass({panes,range,near},distance){
 for(const share of panes||[]){
   const pane=range*(1-share)
   if(Math.abs(distance-pane)<barrel)distance=distance<pane&&pane-barrel>=near?pane-barrel:pane+barrel
 }
 return distance
}
export function relayFraction(amount){
 const t=Math.min(1,Math.abs(amount)*2)
 return t*t*(3-2*t)
}
export function detailZoom(s,amount,travel=false){
 const d=s.inspect,{base,point}=d,limits=detailLimits(s)
 if(!Number.isFinite(amount))throw RangeError('Invalid zoom')
 d.amount=clamp(amount,travel&&base?.field?Math.log2(base.field/4e7):0,limits.max)
 const zoom=2**d.amount
 // Shared v1 frames have the exact projection but no return path.
 if(!base){d.ratio=zoom;return}
 if(!base.field){
   // Migrate saved v25/26 approaches, which targeted the central ray.
   base.field=base.range*formats[s.sensor||0][1]/s.lens
   base.u=base.v=0;base.aspect=1.5
   base.yaw+=base.turn||0;base.pitch+=base.tilt||0
 }
 const field=d.field=d.amount===limits.max?endField:base.field/zoom
 d.meter=base.meter*clamp(d.amount/Math.max(1,limits.life),0,1)**2
 // Invert the close-focus lens analytically. Using the preceding
 // frame's focus here changes the trajectory when the gesture is split.
 const manual=!d.deep&&d.distance&&Math.abs(s.focus-d.distance)>1e-8
 // Closing the virtual pupil is an optical operation. Keep the full
 // opening pupil at lock, then narrow it continuously over half a stop.
 d.relay=base.focus==null||base.closed?1:relayFraction(d.amount)
 const bare={...s,inspect:undefined}
 const scale=filmScale({...bare,focus:1000},base.aspect,1)/Math.max(base.aspect,1)
 const close=!s.optic&&(s.type===9||s.type===13)
 const pupil=width=>close&&width*scale<999?
   Math.min(width*scale*20,width*scale+.001*s.lens):width*scale
 // Preserve the chief ray at the opening pose even for a defocused
 // positive objective. The residual goes to zero with the field.
 const correction=close&&s.lens===base.lens?(base.range-pupil(base.field))*Math.min(1,field/base.field):0
 const stand=width=>base.through?base.range:besideGlass(base,Math.max(base.near,pupil(width)+correction))
 const distance=d.distance=stand(field)
 s.yaw=base.yaw;s.pitch=base.pitch
 // The lens stays on its subject. If it was set to something else at the
 // start, that error goes away while the pupil closes. Behind a pinhole the
 // glass of a prime needs no focus, and stays as it is.
 if(!manual&&!(s.optic&&base.focus==null)){
   const error=(1-d.relay)*(dioptres(s,base.focus)-dioptres(s,base.range))
   const subject=s.optic?stand(base.field/2**clamp(d.amount,-.5,.5)):distance
   s.focus=d.relay===0?base.focus:error?metres(s,dioptres(s,subject)+error):subject
 }
 const ordinary=distance*Math.max(base.aspect,1)/filmScale({...bare,focus:s.focus},base.aspect,1)
 d.ratio=Math.max(1,ordinary/field*(base.through?.[13]??1))
 refreshAnchor(s)
}
export function refreshAnchor(s){
 const d=s.inspect
 if(!d?.base?.field)return
 const {site,base,field}=d
 // Form the ray from the original support and a precise local offset.
 // The resolved world position is also available for a trajectory query.
 const origin=site?resolveSupport(s,site):d.point
 if(!origin){leaveDetail(s);return}
 if(site){
   site.registered=true
   // Reapplying the inverse prop rotation can introduce roundoff at
   // zero. Keep the exact picked support for district tree selection.
   const last=d.support??d.point
   d.support=site.object!=null&&last&&Math.hypot(...difference(origin,last))<=1e-14?last:origin
   d.point=resolveSite(s,site,origin)
 }
 if(base.through){s.target=base.eye.slice();return}
 const [axis,right,up]=frameBasis(base)
 const distance=d.distance??Math.max(base.near,base.range*field/base.field)
 // Offsets are in fractions of the long dimension. They survive any
 // number of changes to the adaptive tracing grid and direction reversals.
 const [u,v]=surfaceGate(s)
 const residual=base.offset?(1-d.relay)/base.field:0
 const a=u+residual*(base.offset?.[0]||0),b=v+residual*(base.offset?.[1]||0)
 s.target=origin.map((x,i)=>x-axis[i]*distance-(a*right[i]+b*up[i])*field)
}
// The same macro on another point of the same ray, once a better look has
// told where the surface really is.
export function moveAnchor(s,hit){
 const d=s.inspect
 d.site=addressHit(s,hit)
 d.point=resolveSupport(s,d.site)??Array.from(hit.slice(2,5))
 delete d.support
 refreshAnchor(s)
}
export function detailSpan(s,w,h){
 if(s.inspect.field)return 1000*s.inspect.field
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

// Both pointer devices express travel in stops. Do not discard a gesture
// that crosses the starting field. Only an explicit Return restores home.
export function travelBy(s,stops){
 detailZoom(s,detailLimits(s).amount+stops,true)
}
export function dragDetail(s,from,dx,dy,orbit=false){
 const d=s.inspect
 if(orbit){
   d.base.yaw=s.yaw=from.base.yaw-dx*Math.PI
   d.base.pitch=s.pitch=clamp(from.base.pitch+dy*Math.PI,-nadir,nadir)
 }else{
   d.panX=(from.panX||0)+dx
   d.panY=(from.panY||0)+dy
 }
 refreshAnchor(s)
}
// The Wing shortcut can propose a visible point. The actual primary hit,
// including occlusion by another membrane, always chooses the address.
export async function visibleWing(s,w,h,pick){
 const eye=lensCentre(s),[axis,right,up]=frameBasis(s),scale=filmScale(s,w,h)
 for(const u of [550,720,330])for(const wing of [-1,1,-2,2]){
   const rest=wingPoint(wing,u,156)
   const q=difference(resolveSite(s,{wing,rest}),eye)
   const z=dot(q,axis)
   if(z<=0)continue
   const x=w*.5+scale*dot(q,right)/z,y=h*.5-scale*dot(q,up)/z
   if(x<0||x>=w||y<0||y>=h)continue
   const hit=await pick(x,y)
   if(hit?.[5]===38&&wingHit(hit[10],hit[11]))return {x,y,hit}
 }
}
