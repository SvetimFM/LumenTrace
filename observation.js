import {imageRef,sealPrint,bindPrint} from './print-asset.js?v=5e3975753feb'
import {resolveObjective} from './wing-field.js?v=5e3975753feb'
import {flightGate} from './earth-flight.js?v=5e3975753feb'
import {specimenInfo} from './specimen.js?v=5e3975753feb'
// Value semantics at the shutter boundary. The scene editor and local solvers
// own mutable state. A request stores an isolated recipe and hands out copies
// to consumers that need mutable arrays (including WASM upload buffers).
import {timeline} from './clock.js?v=5e3975753feb'
import {worldInputs,scheduleEdit} from './world-edits.js?v=5e3975753feb'
import {scheduleDrive} from './forces.js?v=5e3975753feb'
import {here,digest} from './continuum.js?v=5e3975753feb'
import {frameBasis,lensCentre} from './spatial.js?v=5e3975753feb'
import {filmScale} from './world.js?v=5e3975753feb'
import {saveFrame,cloth} from './drape.js?v=5e3975753feb'

export const worldVersion=2
const recipes=new WeakMap()
export {registerEnvironment,environment} from './environments.js?v=5e3975753feb'
function freeze(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
   for(const item of Object.values(value))freeze(item)
   Object.freeze(value)
 }
 return value
}
function history(recipe,texture){
 const address=structuredClone(here(recipe))
 const entries=[]
 function collect(s){
   if(!s)return
   if(s.journal)entries.push(...s.journal.events)
   if(s.forces)for(const [tick] of s.forces.events)entries.push({time:tick/(s.type===7?90:72)})
   collect(s.paneSite);collect(s.surround?.ground)
 }
 collect(recipe)
 const state=freeze({version:worldVersion,address,events:entries.map((e,order)=>({time:e.time,order})).sort((a,b)=>a.time-b.time||a.order-b.order)})
 recipes.set(state,{recipe,texture,resolve:timeline(recipe)})
 return state
}
export function worldState(scene,assets=scene){
 const print=scene.type===10&&scene.photo&&assets?.type===10&&scene.photo===assets.photo
 return history(saveFrame(scene),print?sealPrint(imageRef(cloth(assets),'texture')):null)
}
export function editWorld(world,{time,changes}){
 const {recipe,texture}=recipes.get(world)
 if(!Number.isFinite(time)||!changes||typeof changes!=='object'||Array.isArray(changes)||
    Object.keys(changes).some(k=>['__proto__','constructor','prototype','time','type','setupId','continuum','seed','worldSeed','journal','forces','memory','blooms','transit'].includes(k)))
   throw TypeError('Invalid world event')
 const next=structuredClone(recipe),delta={...changes}
 scheduleDrive(next,time,delta)
 scheduleEdit(next,time,delta)
 return history(next,texture)
}
export function stateAt(world,time=world.address.time){
 const {resolve,texture}=recipes.get(world)
 const scene=resolve(time)
 if(texture)bindPrint(cloth(scene),texture)
 return scene
}
export function observe(input,options={}){
 const world=recipes.has(input)?input:worldState(input)
 const {aspect=1.5,side=1440,quick=false,bounces=10,spectral=false,samples=1}=options
 const ar=aspect>0&&Number.isFinite(aspect)?aspect:1.5
 const w=Math.min(1,ar),h=Math.min(1,1/ar)
 const s=flightGate(stateAt(world,options.time),w,h)
 // An orbital view is a perspective camera with an optional lens shift,
 // expressed in east / up / north metres like every local district.
 // Normalize old Gallery poses before any pick, culling or lens upload.
 let shift=[0,0]
 if(s.orbitProjection){
   const {pose,width,height}=s.orbitProjection
   shift=[pose[12]/width-.5,pose[13]/height-.5]
   if(!s.orbitProjection.local){
     s.target=[pose[20]*1000,pose[15]*1000,pose[21]*1000]
     s.distance=0;s.yaw=Math.atan2(pose[27],pose[28])
     s.focus=s.orbitProjection.focus??s.target[1]
     s.lens=pose[14]/filmScale({...s,lens:1},width,height)
     s.seed=pose[29]||pose[22]
     s.rain??=0;s.weather??=pose[32];s.wind??=pose[31]
   }
 }
 const address=here(s),d=s.inspect
 const camera={shift,eye:lensCentre(s),basis:frameBasis(s),aspect:ar,scale:filmScale(s,w,h),
   optic:s.optic||0,lens:s.lens,focus:s.focus,aperture:s.stop,sensor:s.sensor||0,
   shutter:s.shutter,iso:s.iso,ev:s.ev,auto:!!s.auto}
 // The reported optical basis is the eye tangent frame used to
 // reproject world pins. Store its exact district transform as well.
 if(s.orbitProjection?.surveyFrame)camera.survey=structuredClone(s.orbitProjection.surveyFrame)
 const specimen=s.specimen&&specimenInfo(s.specimen,ar)
 const objective=specimen&&resolveObjective(s,ar)
 if(objective)Object.assign(camera,objective.camera)
 const field=specimen?.field??d?.field??s.observedField??s.focus/camera.scale
 camera.projection=specimen?(camera.perspective?'perspective':'orthographic'):s.orbitProjection?'spherical':'perspective'
 const frame=freeze({version:worldVersion,address,time:s.time,camera,field,
   site:structuredClone(d?.site??s.observedSite??specimen??null),revision:digest(address.root,address.path,objective?.parent.objects,objective?.study.lights,s.specimen?.angle,s.time,worldInputs(s))})
 const budget=Object.freeze({side,quick,samples,bounces,spectral})
 return Object.freeze({world,frame,budget,objective:objective?()=>structuredClone(objective):null,scene(){
   const copy=structuredClone(s)
   // A local photograph is held by the private solver, never serialized
   // in the public scene or its link, journal, lineage or frame metadata.
   const texture=recipes.get(world).texture
   if(texture)bindPrint(cloth(copy),texture)
   return copy
 }})
}
export const isObservation=value=>recipes.has(value?.world)&&typeof value.scene==='function'
