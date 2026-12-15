// A film exposure sees a hierarchy, independent of the active camera.
// District vertices stay in the floating map frame. Flower vertices stay
// within millimetres of their own origin, including at a map tile edge.
import {pack,generate,filmScale} from './world.js?v=46610664ed1b'
import {frameBasis} from './stage.js?v=46610664ed1b'
import {packLights} from './lighting.js?v=46610664ed1b'
import {buildSubject,subjectBase} from './subjects.js?v=46610664ed1b'
import {buildCity,detailView,moving,places} from './streets.js?v=46610664ed1b'
import {habitatFrame,visiblePatch} from './roam.js?v=46610664ed1b'
import {seedBlooms,hasWorker,nearbyHabitat} from './seasons.js?v=46610664ed1b'
import {bindWorld,pier} from './continuum.js?v=46610664ed1b'
import {sunlight} from './mapdata.js?v=46610664ed1b'

const cache=new WeakMap(),beds=new WeakMap()
export function anchorOf(s,patch){
 return [patch.anchor[0]-(s.ox||0),patch.anchor[1],patch.anchor[2]-(s.oz||0)]
}
export function attachSite(study,parent,patch,city){
 // Persist the small editable recipe. The large BVH is shared by reference,
 // and can be rebuilt after undo, Gallery recall, or opening a link.
 const ground=structuredClone({...parent,transit:undefined})
 const site=study.surround={ground,patch}
 if(city?.key===ground.key)cache.set(site,{city,map:places.get(ground.key)})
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
   ground.planting=structuredClone({seed,time,lights,blooms})
 }
 return ground
}
export function enterBed(study,ground,patch){
 const saved=ground.planting
 if(saved&&saved.seed===study.seed&&Math.abs(saved.time-study.time)<.006){
   study.blooms=structuredClone(saved.blooms)
   study.lights=structuredClone(saved.lights)
 }else{
   siteLights(study,ground,patch.heading)
   seedBlooms(study,subjectBase(study),patch)
 }
}
function resolvedSite(s,quick,side){
 const site=s.surround,{ground,patch}=site
 const parent={...ground,time:s.time,date:s.date,hour:s.hour,weather:s.weather,rain:s.rain,wind:s.wind}
 if(parent.sunMode!==6)sunlight(parent)
 const map=places.get(parent.key)
 let entry=cache.get(site)
 if(!entry||entry.map!==map){
   if(!map)return null
   const city=buildCity(parent,detailView(parent,side),map)
   entry={map,city};cache.set(site,entry)
 }
 const city=entry.city
 const key=[s.time,s.shutter,s.wind,s.weather,s.hour,quick,side].join('/')
 if(entry.key!==key){
   parent.shutter=s.shutter
   entry.dynamic=moving(parent,city,quick,side)
   entry.key=key
 }
 return {city,ground:parent,patch,study:s,actors:entry.dynamic}
}
// Refine a physical bed as soon as the lens can resolve individual petals.
// Never assume distance alone measures the amount of detail on the sensor.
export function resolveBed(ground,city,side,aspect=1.5){
 if(!city?.habitat?.patches?.length)return null
 const width=side*Math.min(1,aspect),height=side/Math.max(1,aspect)
 const scale=filmScale(ground,width,height)
 const patch=nearbyHabitat(ground,city,Math.min(24,scale*.14/66),p=>visiblePatch(ground,p,width,height,24))
 if(!patch)return null
 const w=habitatFrame(ground,patch)
 const wildlife=hasWorker(ground,patch)?1:0
 const key=[patch.id,w.seed,w.date,w.hour,w.time,w.rain,w.weather,w.wind,wildlife,ground.az,ground.alt].join('/')
 // A pan or focal change at a frozen instant leaves the mesh and the
 // acceleration structure resident. Do not retain prior poses over time.
 let entry=beds.get(city)
 if(entry?.key!==key||entry.planting!==ground.planting){
   const study=bindWorld(generate(7,w.seed),w)
   study.wildlife=wildlife
   enterBed(study,ground,patch)
   entry={key,study,planting:ground.planting}
   beds.set(city,entry)
 }
 const s=entry.study
 return {study:s,patch,ground,city}
}
// Resolve the lens centre at JS precision before packing any f32 values.
// A 10 µm rounding error on a district point can move an entire wing vein.
// Both cameras now generate rays from exactly the same local coordinate basis.
export function packEye(params,camera,frame){
 const [forward]=frameBasis(camera)
 const eye=camera.target.map((v,i)=>v-camera.distance*forward[i])
 let yaw=camera.yaw
 if(camera.type===6){
   const {anchor,heading}=frame,c=Math.cos(heading),b=Math.sin(heading)
   const x=eye[0]-anchor[0],z=eye[2]-anchor[2]
   eye[0]=x*c-z*b-.026
   eye[1]+=.008-anchor[1]
   eye[2]=x*b+z*c
   yaw-=heading
 }
 params.set([yaw,camera.pitch,0,...eye],27)
}
// Lens comparisons and camera moves reuse the installed scene. Only the
// sensor, pose and optical prescription may change in a preview.
export function previewParams(camera,room){
 const lens=pack(camera)
 if(!room.geometry?.detail)return lens
 const params=room.packed.slice()
 params[11]=lens[11]
 params.set(lens.subarray(33,37),33)
 params.set(lens.subarray(43,48),43)
 params.set(lens.subarray(1080,1082),1080)
 params.set(lens.subarray(1100,1164),1100)
 packEye(params,camera,room.geometry.frame)
 return params
}
// 0..319 is the shared camera, district and practical lights. The three
// adjustable close-up lamps and flower velocities live at 320 and 352.
// 1084..1089 are outside the camera tables and temporal metadata.
export function composeFrame(camera,instance,quick=false){
 const {ground,patch,city,study,actors}=instance
 const detail=buildSubject(study,quick)
 const params=pack(ground),optics=pack(camera)
 params[1]=camera.type
 params.set(optics.subarray(27,37),27)
 params.set(optics.subarray(43,48),43)
 params.set(optics.subarray(1080,1164),1080)
 params[11]=optics[11];params[1032]=optics[1032]
 const rig=new Float32Array(96)
 packLights(study,rig)
 params.set(rig.subarray(64,88),320)
 // Keep the original direction to sub-degree precision when the photographer
 // has not adjusted the key. A shadow cast by the district and a shadow
 // cast by the specimen then agree even at a grazing solar elevation.
 const key=study.lights[0],a=ground.az-(patch.heading??pier.heading)
 if(key.direction===Math.round(720-a*180/Math.PI)%360-180&&
    Math.abs(key.elevation-Math.min(85,Math.max(0,ground.alt*180/Math.PI)))<1e-5){
   params.set([Math.sin(a)*Math.cos(ground.alt),Math.sin(ground.alt),Math.cos(a)*Math.cos(ground.alt)],320)
 }
 const heading=patch.heading??pier.heading
 const frame={anchor:anchorOf(ground,patch),heading}
 packEye(params,camera,frame)
 params.set([camera.type===6?1:2,...frame.anchor,Math.cos(heading),Math.sin(heading)],1084)
 const geometry={frame,source:city.static,detail:detail.static,vertices:detail.dynamic}
 return {geometry,dynamic:actors,params}
}
export function frameFor(s,city,actors,quick=false,side=1440,aspect=1.5){
 let instance
 if(s.type===7&&s.surround)instance=resolvedSite(s,quick,side)
 if(s.type===6&&city){
   instance=resolveBed(s,city,side,aspect)
   if(instance)instance.actors=actors
 }
 return instance?composeFrame(s,instance,quick):null
}
