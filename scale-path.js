// A named scale move is a shorthand for a camera track. There is no
// renderer, clock, exposure or file format specific to these bookmarks.
import {cameraPatch} from './agent-camera.js?v=0e2865b371bb'
import {detailLimits,pickFrame,selection,startDetail} from './inspection.js?v=0e2865b371bb'
import {landmark,stops,fieldOf} from './matter-depth.js?v=0e2865b371bb'
import {specimenInfo} from './specimen.js?v=0e2865b371bb'
import {orbitLimit,terrestrial} from './earth-flight.js?v=0e2865b371bb'
import {anchorOf,districtParent,leaveBed} from './light-field.js?v=0e2865b371bb'
import {toDistrict} from './spatial.js?v=0e2865b371bb'
import {pier} from './continuum.js?v=0e2865b371bb'

export const scaleStops=['earth','camera','macro',...stops,'current']
export function scaleStopsFor(s){
 if(s.specimen)return [...stops,'current']
 const parent=s.type===7&&s.surround?.patch?s.surround.ground:s
 const available=scaleStops.slice(terrestrial(parent)?0:1,-1)
 if(s.inspect?.site)available.push('current')
 return available
}

export function checkScale(base,p,{width,height},frames,origin){
 const {from,to,roundTrip,loop}=p.scale,available=scaleStopsFor(base)
 if(origin||!available.includes(from)||!available.includes(to))
   throw Error('Choose two stops from scaleStops in lumen_inspect.')
 if(from===to)throw Error('Choose two different scales.')
 if(loop&&(from!=='earth'||!['quarks','limit'].includes(to)||roundTrip||frames<12))
   throw Error('Loop needs Earth to Quarks or Limit and at least 12 frames. Omit Return trip.')
 if(roundTrip&&frames<3)throw Error('A return trip needs at least three frames.')
 if(Math.max(width,height)>1920)throw Error('Scale films support up to 1920 pixels per side.')
 if(p.keyframes||p.easing||p.speed||p.bounces||p.spectral)
   throw Error('Named scale moves freeze time. For explicit motion or quality use field keyframes.')
}

// Fractional indices are shutter samples. Hold the turnaround for the
// central pair when the frame count is even. Loop omits the duplicate
// end frame and travels back out through the very same poses.
export function framePosition(i,count,roundTrip=false){
 if(!Number.isInteger(count)||count<(roundTrip?3:2)||!Number.isFinite(i)||i<0||i>count-1)
   throw RangeError('Frame is outside this camera move.')
 const t=roundTrip?Math.min(1,Math.min(i,count-1-i)/Math.floor((count-1)/2)):i/(count-1)
 const k=.14,ramp=x=>x*x/(2*k)
 return (t<k?ramp(t):t>1-k?1-k-ramp(1-t):t-k/2)/(1-k)
}

// The optional x,y refer to the live view. When the photographer already
// has a lock keep that precise address, including any off-axis refraction.
export async function scaleSite(room,base,point,viewport,signal){
 if(base.specimen||base.inspect?.site&&base.inspect.base?.field)return base
 const s={...base,target:[...base.target]}
 const gate=pickFrame({x:point.x??.5,y:point.y??.5},viewport)
 gate.surface=true
 const hit=await room.pickAt(s,room.city,gate,null,s.auto)
 signal?.throwIfAborted()
 const chosen=selection(hit)
 if(!chosen||!startDetail(s,chosen,undefined,gate))throw Error('Choose a visible surface to film.')
 return s
}

// A mounted camera and its district share physical metres. Transform
// the eye as well as the heading, and retain the edited planting.
function landing(s,gate){
 const open={...s,...cameraPatch(s,{field:s.inspect.base.field},gate),inspect:undefined}
 if(!open.surround||s.type!==7)return open
 const {patch}=open.surround
 const ground=leaveBed(districtParent(open),open)
 const axes={heading:patch.heading??pier.heading,anchor:anchorOf(ground,patch)}
 for(const key of ['lens','focus','stop','optic','sensor','iso','ev','auto','wb','film','pitch','blades','profile'])
   ground[key]=open[key]
 return {...ground,inspect:undefined,yaw:open.yaw+axes.heading,distance:0,target:toDistrict(open.target,axes)}
}

export function scalePath(s,{from,to,roundTrip,loop},gate,frames){
 const aspect=gate.width/gate.height
 const scene=s.specimen?{...s,specimen:{...s.specimen,aspect}}:s
 const m=scene.specimen??s.inspect.site
 const current=scene.specimen?specimenInfo(m,aspect).field:s.inspect.field
 const slide=scene.specimen?fieldOf({...m,z:0,deep:null},aspect,1)*1e-9:.00012
 const start=scene.specimen?slide:s.inspect.base.field
 const macro=scene.specimen?0:start/2**Math.max(1.25,detailLimits(s).life)
 const ground=from==='earth'||to==='earth'?landing(s,gate):null
 const rise=ground?Math.asinh(ground.target[1]):0
 const high=Math.asinh(orbitLimit)
 const field=k=>({macro,camera:start,current,slide})[k]??landmark(m,k)*1e-9
 const level=k=>k==='earth'?(rise-high)/Math.LN2:Math.log2(start/field(k))
 const a=level(from),b=level(to)
 if(!Number.isFinite(a+b)||Math.abs(a-b)<1e-10)throw Error('Choose two different fields of view.')
 return i=>{
   const t=framePosition(i,loop?frames+1:frames,roundTrip||loop)
   const z=a*(1-t)+b*t
   if(ground&&z<0){
     const altitude=z===level('earth')?orbitLimit:Math.sinh(rise-z*Math.LN2)
     const patch=cameraPatch(ground,{altitude},gate)
     return ground.type===s.type?patch:{...ground,...patch}
   }
   const width=t===0?field(from):t===1?field(to):start/2**z
   return cameraPatch(scene,{field:width},gate)
 }
}
