import {linkTo,restoreLink} from '../dist/share.js'
// A tracking command alone must not change the optical image. Compare
// the real primary ray, unfiltered film and settings at the opening
// pose, then reverse from a relay crop with that lens still mounted.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine,glass,object} from '../dist/world.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {observe} from '../dist/observation.js'

const target=[.06,.87,1.16],radius=.47
const gate={x:154,y:63,w:256,h:144}
const {x,y,w,h}=gate
const errors=[]
let sphere=0,drift=0,worst=0
for(const name of ['lens','lens-scalar']){
 const camera=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 for(const optic of [0,1,2,3,4,5]){
   const s=Object.assign(generate(0,624),{yaw:0,pitch:0,optic,lens:optic?glass[optic][1]:50,distance:0,
     focus:2.5,stop:Math.max(5.6,glass[optic][2]),blades:8,shutter:1/500,auto:false,target:[0,.9,0],
     water:-.1,objects:[object(...target,radius,0,'Gold')]})
   const setup=()=>{
     const {params,geometry,dynamic}=sceneFrame(s,{aspect:w/h})
     camera.upload(geometry,dynamic)
     camera.set(params)
     return params
   }
   const original=setup()
   const hit=camera.pick(x,y,w,h,true)
   assert.equal(hit[0],0)
   const miss=Math.abs(Math.hypot(...target.map((a,i)=>hit[i+2]-a))-radius)
   sphere=Math.max(sphere,miss)
   const before=camera.batch(w,h,56,10,0,1)
   const eye=lensCentre(s),settings=[s.focus,s.stop,s.blades,s.shutter]
   assert(startDetail(s,selection(hit),undefined,gate))
   const {field,site}=s.inspect
   let peak=0,moved=0
   for(const scale of [1,.99999999,.9,.6,.3,.1,.05,.02,.008,1e-7,1]){
     Object.assign(s,cameraPatch(s,{field:field*scale}))
     const u=setup()
     if(!s.inspect||s.inspect.site.id!==site.id||s.optic!==optic||u[47]!==optic){
       errors.push([name,optic,'dismounted',s.optic,u[47]])
       break
     }
     if(scale===1){
       const after=camera.batch(w,h,56,10,0,1)
       const error=after.reduce((m,p,i)=>Math.max(m,Math.abs(p-before[i])),0)
       if(error!==0)errors.push([name,optic,'film',error])
       if(s.focus!==settings[0]||s.stop!==settings[1]||s.blades!==settings[2]||u[34]!==original[34]||
          s.shutter!==settings[3])errors.push([name,optic,'settings'])
       if(Math.hypot(...lensCentre(s).map((v,i)=>v-eye[i]))>1e-8)errors.push([name,optic,'eye'])
     }
     if(scale===.9||scale===.02){
       const url=linkTo(s,'https://example.test/')
       if(!url)errors.push([name,optic,'link missing'])
       else{
         const saved=restoreLink(generate(0,s.seed),new URL(url).hash)
         const params=sceneFrame(saved,{aspect:w/h}).params
         for(const key of [34,35,47,1328,1329,1336,1337,1338,1339]){
           if(u[key]!==params[key])errors.push([name,optic,'link',key,u[key],params[key]])
         }
       }
     }
     if(scale<.001)continue
     const q=camera.pick(x,y,w,h,true)
     const error=Math.hypot(...s.inspect.point.map((v,i)=>q[i+2]-v))*w/s.inspect.field
     if(!Number.isFinite(error)||q[0]!==0)errors.push([name,optic,'lost target'])
     peak=Math.max(peak,error)
     const obs=observe(s,{aspect:w/h})
     moved=Math.max(moved,Math.abs(obs.frame.field/(field*scale)-1))
   }
   drift=Math.max(drift,peak);worst=Math.max(worst,moved)
 }
}
console.log({sphere,drift,worst,errors:errors.slice(0,9)})
assert(sphere<2e-6,'Address off the undeformed sphere')
assert(drift<=1&&worst<1e-9)
assert.deepEqual(errors,[])
