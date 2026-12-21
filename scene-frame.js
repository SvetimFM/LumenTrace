import {packColumns,packWater} from './water.js?v=5e3975753feb'
import {waterOffset,waterWords} from './practical.js?v=5e3975753feb'
import {fixedShutter} from './shutter.js?v=5e3975753feb'
import {opaqueDistrict} from './transport.js?v=5e3975753feb'
import {horizon,installHorizon} from './earth-render.js?v=5e3975753feb'
import {tableGeometry} from './light-table.js?v=5e3975753feb'
import {indexInstances} from './actor-id.js?v=5e3975753feb'
import {lightBounds} from './light-bounds.js?v=5e3975753feb'
import {actorFrame} from './actor-frame.js?v=5e3975753feb'
import {mountObjective} from './wing-field.js?v=5e3975753feb'
import {specimenFrame} from './specimen.js?v=5e3975753feb'
import {observe,isObservation,environment} from './observation.js?v=5e3975753feb'
import {streetLights} from './stage.js?v=5e3975753feb'
// Resolve the world once, before choosing device, film grid or traversal.
// Keep geometry unculled here so secondary rays, picks and light probes can
// see exactly the same objects. Only primary rays get a camera-specific tree.
import {windowFrame} from './window-frame.js?v=5e3975753feb'
import {frameFor,plantingEye} from './light-field.js?v=5e3975753feb'
import {buildSubject} from './subjects.js?v=5e3975753feb'
import {cameraTree} from './streets.js?v=5e3975753feb'
import {pack,formats} from './world.js?v=5e3975753feb'

const empty=new Float32Array(12)
function studio(s){
 const params=pack(s)
 return {geometry:null,dynamic:s.experiment?tableGeometry(s,params):null,params}
}
const landscapes=new WeakMap()
function district(s,{city,quick,side,aspect,available}){
 // Zero transmitted paths. Keep the same camera, sampling sequence,
 // illumination, registered lattice and integrator without assembling
 // actors or a second copy of the garden behind the opaque detector.
 // Keep the resident fixed surface available to a physical depth probe.
 // Scientific picks use the tracked chart. Film needs neither a second
 // primary traversal nor a new copy of any moving geometry.
 if(opaqueDistrict(s))return {geometry:city?.static??empty,dynamic:null,params:pack(s)}
 const frame=frameFor(s,city,null,quick,side,aspect,available)??
   {geometry:city.static,params:streetLights(s,pack(s),city)}
 const {key,dynamic}=actorFrame(s,city,quick,frame.params)
 frame.dynamic=dynamic
 if(!frame.geometry.detail){
   const planet=horizon(s,aspect,frame.params)
   if(planet){
     const source=frame.geometry
     if(!landscapes.has(source))landscapes.set(source,{source,planet})
     frame.geometry=landscapes.get(source)
   }
 }
 frame.actorsKey=key
 return frame
}
// The fast, three-pose cloth packet must use the same three world
// snapshots as three independently exposed channels in stills and video.
// Solving the earlier phase by subtracting a float shutter offset loses
// the impact history as well as precision on the shorter wavelengths.
function flashPacket(s,params,world){
 const a=new Float32Array(waterOffset+3*waterWords)
 a.set(params)
 a[94]=waterWords
 for(const {resolve,channel} of fixedShutter(s,s,1,world)){
   if(channel===2)continue
   packWater(resolve?.().scene??s,a.subarray((2-channel)*waterWords))
 }
 return a
}
function subject(s,{quick,instant,portrait,world}){
 const {static:geometry,dynamic}=buildSubject(s,quick||!!instant&&s.type===10)
 if(s.type===8&&portrait)geometry.art=portrait
 const params=pack(s)
 const flashes=!quick&&!instant&&s.type===10&&s.echo===2&&s.shutter>0
 return {geometry,dynamic,params:flashes?flashPacket(s,params,world):params}
}
function garden(s,context){
 const {quick,side,aspect}=context
 return frameFor(s,null,null,quick,side,aspect)??subject(s,context)
}
function pane(s,context){
 return s.lightField>=3?windowFrame(s,context.quick,context.side,context.aspect,context.available):subject(s,context)
}
function specimen(s,context){
 const {aspect,objective}=context
 if(objective){
   const {parent}=objective
   const load=parent.type===6?district:garden
   return mountObjective(s,objective,load(parent,context),aspect)
 }
 return specimenFrame(s,pack(s),aspect)
}
function survey(s,{city,projection,quick,side,shift,aspect,available}){
 const {pose,width,height,surveyFrame}=s.orbitProjection
 // The survey and district use the same metre frame. When the lens
 // resolves a bed, only the packet's local origin and axes change.
 const ground=plantingEye(s)
 const field=city&&frameFor(ground,city,null,quick,side,aspect,available)
 const dynamic=city?actorFrame(ground,city,quick,field?.params).dynamic:null
 const params=field?.params??streetLights(ground,pack(ground),city)
 params[1]=12
 params.set([12,+!!city,width,height],1324)
 // 1330..1333 belong exclusively to the adaptive sampler.
 params.set(shift,1334)
 const axes=surveyFrame?.axes??s.orbitProjection.axes
 if(axes){
   const [f,r]=axes
   params.set([...f,...r,1],1336)
 }
 installHorizon(params,pose,height,city,surveyFrame)
 if(!city&&!s.orbitProjection.local){
   params[3]=Math.atan2(pose[0],pose[1])
   params[4]=Math.asin(Math.max(-1,Math.min(1,pose[2])))
   params[6]=1;params[38]=pose[30];params[49]=pose[32]
   // The eye already includes pose[20..21] in district metres.
   // Slots 55 and 56 are only the floating origin, never the eye.
   params[54]=0
   if(s.orbitProjection.chartSun)params.set(s.orbitProjection.chartSun,3)
 }
 const geometry=field?.geometry??{source:city?.static||empty}
 geometry.planet=projection
 return {geometry,dynamic,params}
}
const geometryFor=Object.freeze({studio,district,garden,portrait:subject,macro:subject,cloth:subject,specimen,survey,pane})
export function sceneFrame(input,options={}){
  const request=isObservation(input)?input:observe(input,options)
  const {quick,side,bounces,spectral}=request.budget
  const {aspect,shift}=request.frame.camera
  const {city,portrait,instant,projection}=options
  indexInstances(city)
  const s=request.scene()
  const {family}=environment(s.orbitProjection?12:s.specimen?11:s.type)
  const frame=geometryFor[family](s,{world:request.world,city:city??projection?.city,portrait,instant,projection,quick,side,aspect,shift,available:options.available,objective:request.objective?.()})
  // Subsampled poses already include world motion. Preserve the exposure
  // time in the observation and sensor, integrate the geometry only once.
  if(options.instant){
    frame.params[36]=0
    if(s.type===10)frame.params[92]=0
  }
  // There is no free-floating molecule fallback. Validate the packet
  // before a missing chart can silently become a different illustration.
  if(frame.params[1084])frame.params=lightBounds(frame.params,frame.geometry.source)
  packColumns(frame)
  const p=frame.params
  if(p[1280]>0&&p[1280]<=450e-9&&(p[1565]!==1||!(p[1568]*p[1571]>p[1569]*p[1570])))
    throw Error('Missing material lattice')
  frame.params[1032]=bounces
  frame.params[1099]=+!!spectral
  frame.request=request
  return frame
}

export function primaryTree(s,geometry,split=true){
  return s.type===6&&!opaqueDistrict(s)?cameraTree(geometry,s,formats[s.sensor||0],false,split):geometry
}
