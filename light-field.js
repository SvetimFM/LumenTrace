import {plantingEyes,plantingRig} from './practical.js?v=a24778a34563'
import {horizon} from './earth-render.js?v=a24778a34563'
import {actorFrame} from './actor-frame.js?v=a24778a34563'
import {streetEffects} from './street-effects.js?v=a24778a34563'
import {advanceGarden} from './plant-motion.js?v=a24778a34563'
import {streetLights} from './stage.js?v=a24778a34563'
import {geometrySide,localPoint,toDistrict,toGarden,districtVector,lensCentre} from './spatial.js?v=a24778a34563'
// A film exposure sees a hierarchy, independent of the active camera.
// District vertices stay in the floating map frame. Flower vertices stay
// within millimetres of their own origin, including at a map tile edge.
import {assemble,maxBeds} from './instances.js?v=a24778a34563'
import {pack,generate,filmScale} from './world.js?v=a24778a34563'
import {packLights} from './lighting.js?v=a24778a34563'
import {buildSubject,plantInstance,subjectBase} from './subjects.js?v=a24778a34563'
import {districtView,places} from './streets.js?v=a24778a34563'
import {mapOf} from './years.js?v=a24778a34563'
import {habitatFrame,visiblePatch} from './roam.js?v=a24778a34563'
import {seedBlooms,hasWorker,nearbyHabitat} from './seasons.js?v=a24778a34563'
import {bindWorld,pier,here,sameLocation} from './continuum.js?v=a24778a34563'
import {filmWay} from './eyes-film.js?v=a24778a34563'
import {sunlight} from './mapdata.js?v=a24778a34563'

import {districtViews} from './district-views.js?v=a24778a34563'
const beds=new WeakMap()
export function anchorOf(s,patch){
 return localPoint(s,patch.anchor)
}
export function attachSite(study,parent,patch,city){
 // Persist the small editable recipe. The large BVH is shared by reference,
 // and can be rebuilt after undo, Gallery recall, or opening a link.
 const ground=structuredClone({...parent,transit:undefined})
 study.surround={ground,patch}
 if(city?.key===ground.key)districtViews.retain(mapOf(ground),city)
 return study
}
export function siteLights(s,ground,heading=pier.heading){
 const strength=Math.max(0,Math.sin(ground.alt)),overcast=ground.weather||0
 const yaw=ground.az-heading
 const key=s.lights[0]
 Object.assign(key,{direction:Math.round(720-yaw*180/Math.PI)%360-180,
    elevation:Math.min(85,Math.max(0,ground.alt*180/Math.PI)),size:1+overcast*8,intensity:1,gel:0})
 s.lights[1].intensity=.15+.32*overcast+.4*strength
 s.lights[2].intensity=.08+.29*strength
}
// Keep a disturbed stem, its velocity, and the local lighting when stepping
// back from the viewfinder. At a new instant the field solver owns the pose.
export function leaveBed(ground,study){
 if(study.blooms&&study.continuum?.kind==='flower'){
   const {seed,time,lights,blooms}=study
   const record=structuredClone({seed,time,lights,blooms,forces:study.forces,stiffness:study.stiffness,damping:study.damping})
   ground.planting=record
   ground.plantings={...ground.plantings,[seed]:record}
 }
 return ground
}
// History and direct deep links both restore the departed planting.
// A return to a different map must never copy a stem into that district.
export function returnToSite(ground,study){
 if(ground.type!==6||study.type!==7||!study.surround)return ground
 return sameLocation(here(ground),here(study.surround.ground))?leaveBed(ground,study):ground
}
// A parent is a saved setup. Every reader, including rest-space
// tracking, resolves it at the same instant as the foreground.
export function districtParent(s){
 const {ground}=s.surround
 const parent={...ground,time:s.time,date:s.date,hour:s.hour,weather:s.weather,rain:s.rain,wind:s.wind,shutter:s.shutter}
 if(s.inspect?.site?.district)parent.observedSite=s.inspect.site
 if(parent.sunMode!==6)sunlight(parent)
 return parent
}
// A district surface seen between two petals has the same material address
// as a street pick. Lift the incident normal and position back to map metres.
export function districtSample(study,hit){
 const {ground,patch}=study.surround
 const frame={anchor:anchorOf(ground,patch),heading:patch.heading??pier.heading}
 const point=hit.slice(),out=districtParent(study)
 if(hit.flight)point.flight=hit.flight
 if(hit.actor)point.actor=hit.actor
 if(hit.actorRest)point.actorRest=hit.actorRest
 if(hit.instance!=null)point.instance=hit.instance
 const parent=hit.local?.[3]===-1?hit.local:null
 point.set(parent?parent.slice(0,3):toDistrict([hit[2],hit[3],hit[4]],frame),2)
 point.set(parent?parent.slice(4,7):districtVector([hit[6],hit[7],hit[8]],frame.heading),6)
 return [out,point]
}
function savedBed(ground,seed){
 return ground.planting?.seed===seed?ground.planting:ground.plantings?.[seed]
}
export function enterBed(study,ground,patch){
 const saved=savedBed(ground,study.seed)
 if(saved&&saved.seed===study.seed){
   study.blooms=structuredClone(saved.blooms)
   study.lights=structuredClone(saved.lights)
   if(saved.forces)study.forces=structuredClone(saved.forces)
   study.stiffness=saved.stiffness??study.stiffness
   study.damping=saved.damping??study.damping
   if(saved.time!==study.time)advanceGarden(study,study.time,undefined,patch)
 }else{
   siteLights(study,ground,patch.heading)
   seedBlooms(study,subjectBase(study),patch)
 }
}
function resolvedSite(s){
 const {patch}=s.surround,parent=districtParent(s)
 if(!places.has(parent.key))return null
 const city=districtView(parent)
 return {city,ground:parent,patch,study:s}
}
// Opening a preset and seeing a flower through the lens have different
// thresholds. Never replace a resolved rosette with a different proxy
// simply because the photographer is too far away to enter Macro.
const resolvedPixels=1
export function resolveBed(ground,city,side,aspect=1.5){
 const patch=frontBed(ground,city,aspect,66)
 return patch?studyAt(ground,city,patch):null
}
function frontBed(ground,city,aspect,minimum){
 const side=geometrySide
 const pinned=ground.inspect?.site?.patch??ground.observedSite?.patch
 // A locked instance can be outside the current tile or behind the
 // eye. Keep its address even when its parent proxy is non-resident.
 if(pinned&&city?.key===ground.key)return pinned
 if(!city?.habitat?.patches?.length)return null
 const width=side*Math.min(1,aspect),height=side/Math.max(1,aspect)
 const scale=filmScale(ground,width,height)
 return nearbyHabitat(ground,city,scale*.14/minimum,p=>visiblePatch(ground,p,width,height,Infinity))
}
export function plantedScene(ground,patch,w=habitatFrame(ground,patch)){
 const study=bindWorld(generate(7,w.seed),w)
 study.wildlife=+!!hasWorker(ground,patch)
 enterBed(study,ground,patch)
 return study
}
function studyAt(ground,city,patch){
 const w=habitatFrame(ground,patch)
 const wildlife=hasWorker(ground,patch)?1:0
 // An immutable request copies the journal. Compare its contents for
 // this seed, including edits made while a different bed was active.
 const saved=savedBed(ground,w.seed)
 const key=JSON.stringify([w.root,w.path,w.seed,w.date,w.hour,w.time,w.rain,w.weather,w.wind,wildlife,
   ground.az,ground.alt,patch.heading,saved])
 // A pan or focal change at a frozen instant leaves the mesh and the
 // acceleration structure resident. Do not retain prior poses over time.
 let slots=beds.get(city)
 if(!slots){slots=new Map();beds.set(city,slots)}
 let entry=slots.get(patch.id)
 if(entry?.key!==key)entry={key,study:plantedScene(ground,patch,w)}
 slots.delete(patch.id)
 slots.set(patch.id,entry)
 if(slots.size>maxBeds)slots.delete(slots.keys().next().value)
 const s=entry.study
 return {study:s,patch,ground,city}
}
// Resolve the lens centre at JS precision before packing any f32 values.
// A 10 µm rounding error on a district point can move an entire wing vein.
// Both cameras now generate rays from exactly the same local coordinate basis.
export function packEye(params,camera,frame){
 let eye=lensCentre(camera)
 let yaw=camera.yaw
 // 432..551 hold the eight-instance tree, 560 begins the optical
 // tables. Keep both pupil centres, converted before f32 narrowing.
 // Never derive one from the other inside the ray query.
 const district=camera.type===6?eye:toDistrict(eye,frame)
 const azimuth=camera.type===6?yaw:yaw+frame.heading
 params.set([...district,azimuth],552)
 if(camera.type===6){
   eye=toGarden(eye,frame)
   yaw-=frame.heading
 }
 params.set([yaw,camera.pitch,0,...eye],27)
}
// Lens comparisons and camera moves reuse the installed scene. Only the
// sensor, pose and optical prescription may change in a preview.
// 0..319 is the shared camera, district and practical lights. The three
// adjustable close-up lamps follow the pupil table, velocities start at 352.
// 1084..1089 are outside the camera tables and temporal metadata.
// Measure the sensor footprint from the actual lens, including a macro
// camera whose district parent may still be standing across the street.
function neighbours(eye,ground,city,patch,aspect){
 if(!city.habitat?.patches?.length)return []
 const {target}=eye,side=geometrySide
 const w=side*Math.min(1,aspect),h=side/Math.max(1,aspect)
 const scale=filmScale(eye,w,h),candidates=[]
 for(const p of city.habitat.patches){
   if(p.id===patch.id||p.anchor.every((v,i)=>Math.abs(v-patch.anchor[i])<1e-5))continue
   const anchor=anchorOf(ground,p)
   const d=Math.hypot(...anchor.map((v,i)=>v-target[i]))
   const pixels=.14*scale/Math.max(d,.01)
   const visible=visiblePatch(eye,p,w,h,Infinity)
   // Keep close off-axis casters and reflectors even outside the sensor.
   if(visible?pixels<resolvedPixels:d>2.25||pixels<34)continue
   candidates.push({patch:p,anchor,score:pixels*(visible?2:1)})
 }
 candidates.sort((a,b)=>b.score-a.score||a.patch.id-b.patch.id)
 return candidates.slice(0,maxBeds-1).map(item=>item.patch)
}
// Camera scheduling and the final exposure enumerate the same instances.
// Cold loading is allowed to change readiness, never the selected addresses.
export function plantingEye(s){
 const eye=s.orbitProjection?.surveyFrame?.eye
 return {...s,type:6,...eye&&{target:eye,distance:0}}
}
export function plantingsFor(s,city,aspect){
 if(!city||(s.type!==6&&!s.orbitProjection))return []
 const ground=s.orbitProjection?plantingEye(s):s
 let patch=frontBed(ground,city,aspect,resolvedPixels)
 if(!patch&&city.habitat?.patches?.length){
   // An offscreen occluder still belongs in a photograph.
   const scale=filmScale(ground,geometrySide*Math.min(1,aspect),geometrySide/Math.max(1,aspect))
   patch=nearbyHabitat(ground,city,Math.min(2.25,scale*.14/34))
 }
 return patch?[patch,...neighbours(ground,ground,city,patch,aspect)]:[]
}
export function composeFrame(camera,instance,quick=false,side=1440,aspect=1.5,instant=false){
 const {ground,patch,city,study,actors}=instance
 const params=streetLights(ground,pack(ground),city),optics=pack(camera)
 params.set(optics.subarray(1280,1324),1280)
 params[1327]=optics[1327]
 params.set(optics.subarray(1389,1395),1389)
 params.set(optics.subarray(1565,1576),1565)
 params[1]=camera.type
 params.set(optics.subarray(27,37),27)
 params.set(optics.subarray(43,48),43)
 params.set(optics.subarray(1080,1164),1080)
 params[11]=optics[11];params[1032]=optics[1032]
 const rig=new Float32Array(96)
 packLights(study,rig)
 params.set(rig.subarray(64,88),plantingRig)
 // Keep the original direction to sub-degree precision when the photographer
 // has not adjusted the key. A shadow cast by the district and a shadow
 // cast by the specimen then agree even at a grazing solar elevation.
 const key=study.lights[0],a=ground.az-(patch.heading??pier.heading)
 if(key.direction===Math.round(720-a*180/Math.PI)%360-180&&
    Math.abs(key.elevation-Math.min(85,Math.max(0,ground.alt*180/Math.PI)))<1e-5){
   params.set([Math.sin(a)*Math.cos(ground.alt),Math.sin(ground.alt),Math.cos(a)*Math.cos(ground.alt)],plantingRig)
 }
 // A material observation inherits the district sun, regardless of the
 // coordinate system used to reach the specimen.
 if(params[1280]>0)params.set([Math.cos(ground.az),Math.sin(ground.az)],1293)
 const heading=patch.heading??pier.heading
 const frame={anchor:anchorOf(ground,patch),heading}
 if(camera.type===6&&camera.inspect?.site?.patch){
   // The ray parameter remains in metres. The normal and tangents must
   // rotate into the very same linked frame as the local incident ray.
   params.set(toGarden(params.slice(1296,1299),frame),1296)
   for(const k of [1299,1302,1305])params.set(districtVector(params.slice(k,k+3),-heading),k)
 }else if(camera.type===7&&camera.inspect?.site?.district){
   // The street shader evaluates this receiver in district coordinates.
   params.set(toDistrict(params.slice(1296,1299),frame),1296)
   for(const k of [1299,1302,1305])params.set(districtVector(params.slice(k,k+3),heading),k)
 }
 packEye(params,camera,frame)
 params.set([camera.type===6?1:2,...frame.anchor,Math.cos(heading),Math.sin(heading)],1084)
 const others=instance.patches?.slice(1)??neighbours({...camera,ox:ground.ox,oz:ground.oz,
   target:toDistrict(lensCentre(camera),frame),yaw:camera.yaw+frame.heading},ground,city,patch,aspect)
 const parts=[{patch,study,anchor:frame.anchor,wing:Math.sign(camera.inspect?.site?.wing||0)}]
 for(const p of others)parts.push({patch:p,study:studyAt(ground,city,p).study,anchor:anchorOf(ground,p)})
 const pupil=camera.type===6?lensCentre(camera):toDistrict(lensCentre(camera),frame)
 // Use the canonical sensor footprint, independent of render resolution.
 // A wide leaf is cheaper to refit, but expensive on a close-up ray.
 const reach=.14*filmScale(camera,geometrySide*Math.min(1,aspect),geometrySide/Math.max(1,aspect))/24
 const distant=!camera.inspect&&parts.every(({anchor})=>
   Math.hypot(anchor[0]-pupil[0],anchor[1]-pupil[1],anchor[2]-pupil[2])>reach)
 for(const [k,p] of parts.entries()){
   // The eye rounded into another bed's coordinates can miss a
   // membrane by micrometres. Rebase each leaf before packing.
   params.set(k?toGarden(pupil,{anchor:p.anchor,heading}):params.subarray(30,33),plantingEyes+3*k)
   // A single bed across a street can group its triangles in the
   // same wide leaves as a row of beds. Preserve the dense hierarchy
   // for individual specimens at inspection distance.
   p.mesh=parts.length===1&&!distant?buildSubject(p.study,quick):plantInstance(p.study)
 }
 if(actors===undefined)syncBuilt(ground,city)
 const geometry={frame,source:city.static,...assemble(parts,frame,params,undefined,distant)}
 const observer=camera.type===6?ground:{...ground,target:toDistrict(lensCentre(camera),frame)}
 geometry.planet=horizon(observer,aspect,params,camera)
 geometry.patches=parts.slice(0,geometry.ids.length).map(item=>item.patch)
 const dynamic=actors===undefined?actorFrame(ground,city,quick&&!instant,params).dynamic:actors
 // Only an explicit null defers the street packet to the caller. An
 // existing actor buffer needs the same sources as a freshly built one.
 return {geometry,dynamic,params:actors===null?params:streetEffects(ground,city,params,dynamic)}
}
export function frameFor(s,city,actors,quick=false,side=1440,aspect=1.5,available=null,instant=false){
 side=geometrySide
 // The kernel of a bed knows no warmth, no echo and no X-rays. Those see it as the street does.
 if([1,4,5,8,9].includes(filmWay(s)))return null
 let instance
 if(s.type===7&&s.surround)instance=resolvedSite(s)
 if(s.type===6&&city){
   // An explicit empty set keeps the parent even in a paused raster view.
   const patches=available&&(quick||!available.length)?available:plantingsFor(s,city,aspect)
   if(patches.length)instance={...studyAt(s,city,patches[0]),patches,actors}
 }
 return instance?composeFrame(s,instance,quick,side,aspect,instant):null
}
import {syncBuilt} from './made-static.js?v=a24778a34563'
