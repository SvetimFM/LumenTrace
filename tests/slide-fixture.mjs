// Exercise the same packet, lens ABI, accumulation sequence and printer
// without DOM, file encoders or worker timing in deterministic unit tests.
import {engine,develop,counted} from '../dist/world.js'
import {information} from '../dist/exposure.js'
import {specimenScene} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {negative} from '../dist/negative.js'
import {dng} from '../dist/dng.js'
import {passes} from '../dist/transport.js'

export function slideFixture(module){
 const lens=engine(module)
 return async function sample(task,valid=()=>true,pause=null,publish=null){
   const {snapshot:m,quality,w,h,detector,source,coarse}=task
   const s=specimenScene(m,detector,source)
   const n=quality===1?1:4
   const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,samples:n,bounces:4,city:task.city})
   const attached=params[1324]===1
   if(attached&&task.blocks)geometry.source=task.blocks
   if(!valid())return {cancelled:true}
   if(coarse&&publish){
     const [width,height]=coarse
     const draft=await sample({...task,w:width,h:height,quality:1,coarse:null},valid,pause)
     publish({...draft,grid:coarse})
   }
   lens.upload(geometry,attached&&task.actors||dynamic,task.atlas);lens.set(params)
   const sum=new Float32Array(w*h*3)
   for(const {sample:first,last} of passes(n)){
     for(let y=0;y<h;y+=Math.max(1,Math.floor(65536/w))){
       if(!valid())return {cancelled:true}
       const rows=Math.min(h-y,Math.floor(65536/w))
       const band=lens.batch(w,h,y,rows,first,1)
       for(let i=0,k=y*w*3;i<band.length;i++)sum[k++]+=band[i]
       if(pause)await pause()
       if(!valid())return {cancelled:true}
     }
     if(!last&&(!publish||first===2))continue
     const spp=first+1,pixels=new Uint8ClampedArray(w*h*4)
     let digital=null
     if(detector&&last){
       const rgb=sum.map(x=>x/spp)
       const sensor=negative(rgb,w,h,s,detector)
       s.observation=information(s,w,h)
       s.scienceModel=s.observation.science
       s.counted=counted(s,w/h)
       if(sensor.codes)digital=dng(sensor,s)
       develop(pixels,rgb,w,h,1,s,0,h,false,false,null,true)
     }else develop(pixels,sum,w,h,spp,s)
     const result={pixels,digital,spp,backend:m.deep?'Material model':'Path tracing',field:attached}
     if(last)return result
     publish(result)
   }
 }
}

// v26's recorded microscope recipes. Exercise the old serialized values
// without retaining a second hit-to-slide or seed path in the product.
import {materialFor} from '../dist/surface-site.js'
import {wingHit} from '../dist/continuum.js'
import {subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {packLights} from '../dist/lighting.js'
import {focusWing,wingAxes} from '../dist/wing.js'
import {lotSeed} from '../dist/architecture.js'
// Project the garden key onto the moving, unrolled wing. The angle can
// subsequently be changed at the microscope without moving the specimen.
function projectedKey(scene,id=1){
 if(!scene.lights?.length||scene.wildlife===0||!scene.blooms?.points)return {}
 const base=subjectBase(scene),f={},lights=new Float32Array(96)
 if(!base?.butterfly?.bee)return {}
 const center=pollinatorPose(base,scene.blooms.points,scene.time,null,f)
 packLights(scene,lights)
 const l=center.map((x,i)=>lights[64+i]-(scene.surround?0:x))
 const dot=u=>u.reduce((s,x,i)=>s+x*l[i],0)/(Math.hypot(...l)||1)
 const x=dot(f.x),y=dot(f.y),z=dot(f.z)
 const a=Math.sign(id)*(x*f.ca+y*f.sa),b=y*f.ca-x*f.sa
 const span=f.cf*a+f.sf*z,normal=f.cf*z-f.sf*a
 const [dx,dy]=wingAxes(Math.abs(id)===2)
 const angle=(360+Math.round(180/Math.PI*Math.atan2(-dy*span-dx*b,dx*span-dy*b)))%360
 return {angle,incident:[Math.max(-1,Math.min(1,normal)),...lights.slice(68,71)]}
}
export function legacySlide(scene,hit){
 const [id,,x,y,z,t,nx,ny,nz,theme]=hit
 const {mode,material}=materialFor(scene,hit)
 const scale=scene.type===9||scene.type===13?10000:scene.type===7?1000:100
 const seed=lotSeed(scene.seed,Math.round((x+(scene.ox||0))*scale),Math.round((z+(scene.oz||0))*scale),Math.round(y*scale))
 const m={mode,seed,x:0n,y:0n,bits:48,z:0,angle:Math.round(Math.atan2(nz||0,nx??1)*180/Math.PI+180)%360}
 if(material>=5)m.material=material
 if(mode!==8)return m
 Object.assign(m,projectedKey(scene,wingHit(hit[10],hit[11])?.id))
 return focusWing(m,hit[10],hit[11])
}
