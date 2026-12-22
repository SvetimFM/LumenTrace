import {scalePath} from './scale-path.js?v=2dd5bd0e76d4'
import {shutterStrata} from './shutter.js?v=2dd5bd0e76d4'
import {worldState,stateAt} from './observation.js?v=2dd5bd0e76d4'
import {refreshAnchor,selection,startDetail,pickFrame,detailZoom,setField} from './inspection.js?v=2dd5bd0e76d4'
import {resolveDistrict} from './stream.js?v=2dd5bd0e76d4'
import {orbitalRay,trackSurvey} from './survey.js?v=2dd5bd0e76d4'
import {ceiling} from './earth-flight.js?v=2dd5bd0e76d4'
import {metricArrival} from './earth-navigation.js?v=2dd5bd0e76d4'
import {places} from './streets.js?v=2dd5bd0e76d4'
import {pickSpecimen} from './specimen.js?v=2dd5bd0e76d4'
// Every frame and shutter stratum resolves its own map coverage. A track
// can use geographic keyframes, district metres, or a field around a pick.
import {pathFor,cameraPatch} from './agent-camera.js?v=2dd5bd0e76d4'
import {coverage} from './coverage.js?v=2dd5bd0e76d4'
// Resolve a metric destination in the pinned district before building
// property tracks. The first leg is expressed as a tangent translation
// and a logarithmic height, with zero translation at the previous key.
// A custom pin's tangent origin is the pin itself.
function approachKeys(keys,nav){
 if(!nav)return keys
 const result=[]
 let {lat,lon,altitude}=nav,local=false,x=0,z=0
 for(const key of keys){
   if(altitude>=ceiling&&!local&&key.position){
     const prev=result.at(-1)
     if(prev)prev.arrival=[x,z]
     const next=metricArrival({lat,lon},key)
     ;[x,z]=next.arrival
     altitude=next.altitude
     result.push(next)
   }else{
     result.push({...key})
     lat=key.lat??lat;lon=key.lon??lon;altitude=key.altitude??altitude
   }
   local||=!!key.track||altitude<ceiling
 }
 return result
}
// An address change establishes a local frame, never a new exposure.
// Keep legacy independent channels within that frame. In particular a
// first position interpolates from the landed eye, not from longitude,
// and a first field interpolates from the actual depth of the pick.
function sections({keyframes=[],duration},orbit){
 const parts=[]
 function begin(at,track=null){
   const part={at,track,keys:[],space:null}
   parts.push(part)
   return part
 }
 let part=begin(0),previous=-1
 for(const {at,track,...pose} of keyframes){
   if(at<=previous||at>duration||(!track&&!Object.keys(pose).length))
     throw Error('Keyframes need increasing times within the clip and at least one change each.')
   const has=(...keys)=>keys.some(k=>Object.hasOwn(pose,k))
   const relative=has('truck','dolly','lift')
   const world=has('altitude','lat','lon')||orbit&&relative
   const local=has('position','lookAt')||!orbit&&relative
   const field=has('field','frameX','frameY')
   if(+world+local+field>1)throw Error('Choose one camera frame at each keyframe.')
   const space=world?'world':local?'local':field?'site':null
   if(space&&part.space&&space!==part.space)part=begin(Math.max(0,previous))
   if(space)part.space=space
   if(Object.keys(pose).length)part.keys.push({at:at-part.at,...pose})
   if(track||pose.altitude<ceiling)orbit=false
   if(track)part=begin(at,track)
   previous=at
 }
 return parts
}
async function acquire(room,s,city,projection,point,view,signal){
 const gate=pickFrame({...point,aspect:view.width/view.height},view)
 gate.surface=!point.throughGlass
 gate.core=point.core
 if(s.specimen){
   if(!pickSpecimen(s.specimen,gate).selected)
     throw Error('Pick a point on the specimen.')
   return
 }
 const hit=await room.pickAt(s,city,gate,projection,s.auto)
 signal.throwIfAborted()
 const chosen=selection(hit)
 if(!chosen||!startDetail(s,chosen,undefined,gate))throw Error('No surface at the tracking keyframe.')
 if(!hit.section)detailZoom(s,0,true)
}
// The movie timescale measures the centres of frames. Preserve a legacy
// endpoint at the right edge of the last displayed frame without stretching
// *all* other camera channels to get there. Only if a second subframe key
// falls into the last interval do we need to compress that interval too.
function movieKeys({keyframes=[],duration},fps,frames){
 const terminal=keyframes.at(-1)?.at,last=(frames-1)/fps
 if(!(terminal>last)||terminal>duration||frames<=1)return keyframes
 if((keyframes.at(-2)?.at??-1)<last)
   return [...keyframes.slice(0,-1),{...keyframes.at(-1),at:last}]
 const from=(frames-2)/fps
 return keyframes.map(key=>key.at<=from?key:{...key,
   at:key.at===terminal?last:from+(key.at-from)*(last-from)/(terminal-from)})
}
// A move away from an addressed site first opens the physical field at
// the current working distance. Do not return to the old pickup camera
// (which can be in orbit). The stop, focus override and orientation survive.
// Only the final half-stop transfers the virtual pupil to the actual lens.
function releasePose(s,t){
 const d=s.inspect,ratio=Math.max(1,d.ratio),stops=Math.log2(ratio)
 const local={...s,inspect:structuredClone(d)}
 if(t)setField(local,d.field*ratio**t)
 const window=Math.min(1,(1-t)*Math.max(1,stops*2))
 const weight=window*window*(3-2*window)
 local.inspect.relay*=weight
 local.inspect.meter=(local.inspect.meter||0)*weight
 refreshAnchor(local)
 const {target,inspect,focus,distance,yaw,pitch}=local
 return {target,inspect:t<1?inspect:undefined,focus,distance,yaw,pitch}
}
export function captureTrack(base,plan,frames,view,origin=null){
 const {width,height}=view
 const preset=plan.scale?scalePath(base,plan.scale,view,frames):null
 const fps=plan.fps||24,speed=preset?0:plan.speed??1
 const navigation=origin&&{...origin.state(),arrival:[0,0]}
 const parts=sections({...plan,keyframes:approachKeys(movieKeys(plan,fps,frames),navigation)},!!navigation)
 const first=base.specimen?{...base,specimen:{...base.specimen,aspect:width/height}}:base
 const end=plan.duration??0
 const timed=parts.length>1
 const seconds=i=>i/fps
 const instant=t=>base.time+t*speed
 function bind(part,start,nav){
   const {at,keys,space}=part
   // The opening world belongs to the shutter. Rebuilding it from a
   // serializable camera recipe loses private assets. Only a later lock
   // establishes a new addressed starting pose for its own segment.
   const world=part===parts[0]?null:worldState(start)
   const d=start.inspect
   if(!nav&&d?.base?.field&&(space==='local'||space==='world')&&keys[0]?.at>0&&
      (d.ratio>1+1e-10||d.deep&&d.relay>0)){
     const stops=Math.max(1,Math.log2(d.ratio))
     const span=keys[0].at*Math.min(.8,stops/(stops+6))
     const exit=stateAt(world??worldState(start),instant(at+span)),pose=releasePose(exit,1)
     const duration=end-at-span
     const path=pathFor({...exit,...pose},false,{...plan,duration,
       keyframes:keys.map(k=>({...k,at:k.at-span}))},2,view)
     return {world,path(t){
       const u=(t-at)/span
       if(plan.easing==='hold'&&t<at+keys[0].at)return {}
       if(u<1)return releasePose(start,plan.easing==='linear'?u:u*u*(3-2*u))
       return {...pose,...path(Math.max(0,(t-at-span)/duration))}
     }}
   }
   const duration=end-at||1
   const path=frames>1&&keys.length?pathFor(nav??start,!!nav,
     {...plan,keyframes:keys,duration},2,view):()=>({})
   return {path:t=>path((t-at)/duration),world}
 }
 const initial=bind(parts[0],first,navigation)
 const globe=coverage(view,origin,cameraPatch)
 const ground=origin?coverage(view):globe
 const poseAt=i=>{
   const time=instant(i/fps),t=seconds(i)
   if(timed&&t>=parts[1].at)return {time,trackSeconds:t}
   return {...(preset?preset(i):initial.path(t)),time}
 }
 // Reconstruct each pick once from its timed upstream camera. The
 // checkpoint contains the address and recipe only. No pixel, solver
 // trajectory or film strip is retained between visits.
 const locked=[initial]
 async function resolvePose(s,pose,film,signal,room,opening){
   if(pose.trackSeconds==null)return globe(s,pose,film,signal)
   const t=pose.trackSeconds
   const resolve=async (k,at)=>{
     const {path,world}=locked[k],value=path(at)
     const next=Object.assign(stateAt(world??opening,instant(at)),value)
     refreshAnchor(next)
     const frame=await (k?ground:globe)(next,value,film,signal)
     // Keep district coordinates available when projection rebases the
     // eye into an orbital tangent plane. No GPU pose is round-tripped.
     if(next.type===6)frame.local=frame.scene.type===6?frame.scene:next
     return frame
   }
   let k=0
   while(parts[k+1]?.at<=t){
     const part=parts[++k]
     if(locked[k])continue
     const frame=await resolve(k-1,part.at)
     signal.throwIfAborted()
     let start=frame.local??frame.scene
     let city=frame.city,ray
     if(frame.scene.orbitProjection&&part.track){
       if(part.track.core)throw Error('Choose an illustrative section first.')
       const gate=pickFrame({...part.track,aspect:width/height},view)
       gate.surface=!part.track.throughGlass
       ray=orbitalRay(frame.scene,gate)
       if(!ray)throw Error('Choose a visible point between 85° S and 85° N.')
       if(!frame.local){
         const landing=await globe(frame.scene,{lat:ray.point.lat,lon:ray.point.lon,altitude:1.62},film,signal)
         start=landing.scene;city=landing.city
         for(const key of ['sensor','wb','iso','ev','film','stop','auto','shutter','blades','polar'])
           start[key]=frame.scene[key]
       }
     }
     if(start.orbitProjection)throw Error('Choose an altitude for the district before setting a local position.')
     if(start.type===6&&film.ground?.city?.key!==start.key)
       film.ground={city,map:places.get(start.key)}
     if(part.track){
       const ready=s=>resolveDistrict(s,city,signal,film.ground)
       if(ray)await trackSurvey(room,start,ray,city?ready:null)
       else await acquire(room,start,await ready(start),frame.projection,part.track,view,signal)
       signal.throwIfAborted()
     }
     locked[k]=bind(part,start,null)
   }
   return resolve(k,t)
 }
 return {poseAt,resolvePose}
}

const signature=value=>JSON.stringify(value,(key,v)=>typeof v==='bigint'?v.toString()+'n':v)

// The centre frame retains the user's shutter, focus, metering and
// metadata. Each changing pose owns one exact instant of the exposure.
// Hold the end poses outside a finite take instead of shortening the
// first and last exposures or interpolating across the loop seam.
export function frameSampler({room,base,film,signal,poseAt,resolvePose,frames,fps,clip=true}){
 const world=worldState(base,room.scene)
 const read=async i=>{
   signal.throwIfAborted()
   const value=await poseAt(i)
   return {time:base.time+i/fps,...value}
 }
 async function sample(value){
   const {time,...pose}=value
   signal.throwIfAborted()
   // After acquisition, resolve only the timed pose from the locked
   // segment. Advancing the unused opener here can double a cloth solve.
   if(resolvePose&&pose.trackSeconds!=null)return resolvePose(null,pose,film,signal,room,world)
   const s=Object.assign(stateAt(world,time),pose)
   refreshAnchor(s)
   return resolvePose?resolvePose(s,pose,film,signal,room):{scene:s}
 }
 return async i=>{
   const middle=await read(i)
   Object.assign(film,await sample(middle))
   film.exposureAt=frames>1?async(shutter,n)=>{
     const parts=[],identity=signature(middle)
     let same=true
     for(const {phase,...part} of shutterStrata(film.scene,n)){
       const point=i+phase*shutter*fps
       const index=clip?Math.max(0,Math.min(frames-1,point)):point
       const value=index===i?middle:await read(index)
       const identical=index===i||signature(value)===identity
       same&&=identical
       parts.push({...part,instant:true,resolve:identical?null:()=>sample(value)})
     }
     // A frozen trajectory has no motion inside the shutter either.
     // Collapse equal strata without changing their sample indices.
     return same?[{first:0,count:n,instant:true}]:parts
   }:null
   return film
 }
}
