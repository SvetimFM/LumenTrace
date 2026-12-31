import {packEyes} from './heat.js?v=a24778a34563'
import {filmWay} from './eyes-film.js?v=a24778a34563'
import {packColumns,packWater} from './water.js?v=a24778a34563'
import {eyesWords,waterOffset,waterWords} from './practical.js?v=a24778a34563'
import {fixedShutter} from './shutter.js?v=a24778a34563'
import {opaqueDistrict} from './transport.js?v=a24778a34563'
import {horizon,installHorizon} from './earth-render.js?v=a24778a34563'
import {tableGeometry} from './light-table.js?v=a24778a34563'
import {indexInstances} from './actor-id.js?v=a24778a34563'
import {lightBounds} from './light-bounds.js?v=a24778a34563'
import {actorFrame} from './actor-frame.js?v=a24778a34563'
import {streetEffects} from './street-effects.js?v=a24778a34563'
import {mountObjective} from './wing-field.js?v=a24778a34563'
import {specimenFrame} from './specimen.js?v=a24778a34563'
import {observe,isObservation,environment} from './observation.js?v=a24778a34563'
import {streetLights} from './stage.js?v=a24778a34563'
import {placeGround} from './surroundings.js?v=a24778a34563'
import {groundPoint} from './roam.js?v=a24778a34563'
// Resolve the world once, before choosing device, film grid or traversal.
// Keep geometry unculled here so secondary rays, picks and light probes can
// see exactly the same objects. Only primary rays get a camera-specific tree.
import {windowFrame} from './window-frame.js?v=a24778a34563'
import {frameFor,plantingEye} from './light-field.js?v=a24778a34563'
import {buildSubject} from './subjects.js?v=a24778a34563'
import {cameraTree} from './streets.js?v=a24778a34563'
import {agree} from './loosen.js?v=a24778a34563'
import {follow} from './made.js?v=a24778a34563'
import {syncBuilt} from './made-static.js?v=a24778a34563'
import {pack,formats,filmScale,exposure} from './world.js?v=a24778a34563'
import {packProbe,isModel} from './probe.js?v=a24778a34563'
import {lensAperture} from './zoom.js?v=a24778a34563'
import {withLevels} from './micro.js?v=a24778a34563'
import {chartPlace} from './surface-frame.js?v=a24778a34563'

const empty=new Float32Array(12)
function studio(s){
 const params=pack(s)
 return {geometry:null,dynamic:s.experiment?tableGeometry(s,params):null,params}
}
const landscapes=new WeakMap()
function district(s,{city,quick,instant,side,aspect,available,raster}){
 // Zero transmitted paths. Keep the same camera, sampling sequence,
 // illumination, registered lattice and integrator without assembling
 // actors or a second copy of the garden behind the opaque detector.
 // Keep the resident fixed surface available to a physical depth probe.
 // Scientific picks use the tracked chart. Film needs neither a second
 // primary traversal nor a new copy of any moving geometry.
 agree(city,s)
 syncBuilt(s,city)
 // A single seek can cross a water impact. Resolve it before reactions,
 // the moving geometry cache and water uniforms look at the journal.
 if(s.made?.length)follow(s,city)
 if(opaqueDistrict(s))return {geometry:city?.static??empty,dynamic:null,params:pack(s)}
 const frame=frameFor(s,city,null,quick,side,aspect,available)??
   {geometry:city.static,params:streetLights(s,pack(s),city)}
 // A shutter sample is a photograph even at thumbnail size. The finder
 // alone may simplify a moving body or defer a costume to another frame.
 const {key,dynamic}=actorFrame(s,city,quick&&!instant,frame.params,s.distance||s.optic?null:s,raster)
 frame.dynamic=dynamic
 frame.params=streetEffects(s,city,frame.params,dynamic)
 if(!frame.geometry.detail){
   const planet=horizon(s,aspect,frame.params)
   if(planet){
     const source=frame.geometry
     // What satellites saw can arrive long after the street.
     const last=landscapes.get(source)?.planet
     if(!last||last.survey!==planet.survey||last.ground!==planet.ground)landscapes.set(source,{source,planet})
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
 // Another way to see has its words behind the first of the three states.
 const stride=waterWords+eyesWords,a=new Float32Array(waterOffset+3*stride)
 a.set(params)
 a[94]=stride
 for(const {resolve,channel} of fixedShutter(s,s,1,world)){
   if(channel===2)continue
   packWater(resolve?.().scene??s,a.subarray((2-channel)*stride))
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
 return frameFor(s,null,null,quick,side,aspect,null,context.instant)??subject(s,context)
}
function pane(s,context){
 return s.lightField>=3?windowFrame(s,context.quick,context.side,context.aspect,context.available,context.instant):subject(s,context)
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
function survey(s,{city,projection,quick,instant,side,shift,aspect,available}){
 const {pose,width,height,surveyFrame}=s.orbitProjection
 // The survey and district use the same metre frame. When the lens
 // resolves a bed, only the packet's local origin and axes change.
 const ground=plantingEye(s)
 syncBuilt(ground,city)
 const field=city&&frameFor(ground,city,null,quick,side,aspect,available)
 const dynamic=city?actorFrame(ground,city,quick&&!instant,field?.params).dynamic:null
 const params=streetEffects(ground,city,field?.params??streetLights(ground,pack(ground),city),dynamic)
 params[1]=12
 params.set([12,+!!city,width,height],1324)
 // 1330..1333 belong exclusively to the adaptive sampler.
 params.set(shift,1334)
 const axes=surveyFrame?.axes??s.orbitProjection.axes
 if(axes){
   const [f,r]=axes
   params.set([...f,...r,1],1336)
 }
 // A photograph records the whole sensor around a filled finder. The
 // atmosphere keeps the finder's focal length, not its number of rows.
 const same=Math.abs(aspect*height-width)<1e-6*width
 installHorizon(params,pose,same?height:pose[14]/filmScale(s,aspect,1),city,surveyFrame,city?.ground)
 placeGround(params,city||s.orbitProjection.local?groundPoint({...s,target:[0,0,0]}):null,projection?.ground,s.date)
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
// The probe that forms the picture at this width. It fits any packet of the
// scene, whichever builder made it.
export function setProbe(params,s){
 const m=s.specimen,wing=m?.mode===8
 packProbe(params,{model:isModel(s),wing,slide:!!m&&!wing,na:lensAperture(s),...wing&&{na:m.na,offset:m.offset}})
 // A detector of electrons has its own gain. Only the trim still acts.
 if(params[1372])params[1311]=2**(s.ev-exposure(s))
 return params
}
export function sceneFrame(input,options={}){
  const request=isObservation(input)?input:observe(input,options)
  const {quick,side,bounces,spectral}=request.budget
  const {aspect,shift}=request.frame.camera
  const {city,portrait,instant,projection}=options
  indexInstances(city)
  const s=request.scene()
  const {family}=environment(s.orbitProjection?12:s.specimen?11:s.type)
  const frame=geometryFor[family](s,{world:request.world,city:city??projection?.city,portrait,instant,projection,quick,side,aspect,shift,available:options.available,raster:options.raster,objective:request.objective?.()})
  // Subsampled poses already include world motion. Preserve the exposure
  // time in the observation and sensor, integrate the geometry only once.
  if(options.instant){
    frame.params[36]=0
    if(s.type===10)frame.params[92]=0
  }
  setProbe(frame.params,s)
  packEyes(frame.params,s,city??projection?.city)
  // There is no free-floating molecule fallback. Validate the packet
  // before a missing chart can silently become a different illustration.
  if(frame.params[1084])frame.params=lightBounds(frame.params,frame.geometry.source)
  frame.params=withLevels(frame.params,s,chartPlace)
  packColumns(frame,s)
  const p=frame.params
  if(p[1280]>0&&p[1280]<=450e-9&&(p[1565]!==1||!(p[1568]*p[1571]>p[1569]*p[1570])))
    throw Error('Missing material lattice')
  frame.params[1032]=bounces
  // The other ways to see have no colours to split.
  frame.params[1099]=+(!!spectral&&!filmWay(s))
  frame.request=request
  return frame
}

export function primaryTree(s,geometry,split=true){
  return s.type===6&&!opaqueDistrict(s)?cameraTree(geometry,s,formats[s.sensor||0],false,split):geometry
}
