// Changing the lens or moving beside a seabird must leave the
// trajectory intact. Track an actual ellipsoid, then a nectar visitor.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {flightPose} from '../dist/flight.js'
import {wildlife} from '../dist/ecology.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {tree} from '../dist/streets.js'
import {engine} from '../dist/world.js'
import {siteBasis,resolveSupport,addressHit} from '../dist/surface-site.js'
import {siteRecord,readSite} from '../dist/site-record.js'
import {startDetail,selection,refreshAnchor,setField} from '../dist/inspection.js'
import {here,digest} from '../dist/continuum.js'
import {urbanHabitat} from '../dist/habitat.js'
import {gardenVector,toGarden} from '../dist/spatial.js'
import {attachSite,plantedScene} from '../dist/light-field.js'
const {g,city}=waterfrontView()
const gull=city.habitat.flocks.find(f=>f.gulls)
assert(gull)
const base={...g,time:1.31,weather:0,rain:0,alt:.51,wind:.24,distance:0,lens:110,
   stop:22,shutter:1/1000,traffic:0,people:0,yaw:0,pitch:0,wildlife:1}
const bird={warm:0,flocks:[gull],nectar:[],patches:[]}
const garden={warm:1,flocks:[],nectar:[[.347,3.14,.121,912341],[.88,2.91,.17,34562]],links:[1,0],patches:[]}
function locations(s,habitat){
 const bodies=[]
 let current
 wildlife(s,habitat,4e6,300,(x,z,a)=>{current={x,z,a}},(u,y,v)=>{
   if(current){bodies.push([current.x,y,current.z]);current=null}
 },()=>{})
 return bodies
}
const remote=locations({...base,target:[-44,62,47]},bird)
const next=locations({...base,target:remote[0]},bird)
const displacement=Math.hypot(...remote[0].map((v,i)=>v-next[0][i]))
console.log('Gull flight displacement in metres',displacement)
assert.deepEqual(remote,next)
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const w=640,h=360,errors=[]
// An avenue stays in the world even as its resident tile moves.
const lanes=[]
for(const z of [-21,9,24]){
 const flock=[]
 urbanHabitat([[0,0,0,3,4.1,0,88,1,0]],{buildings:[],water:[]},base,{x:7,z},()=>{},flock)
 assert(flock.length)
 lanes.push(flock[0])
}
if(!lanes.every(l=>l.seed===lanes[0].seed&&l.z===lanes[0].z))errors.push(['moving street lane',lanes.map(l=>l.z)])
for(const habitat of [bird,garden])for(const wing of [false,true]){
 const first=locations(base,habitat)[0]
 const distance=habitat===bird?(wing?3.8:1.22):.128
 const s={...base,focus:distance,target:[first[0]-.021*distance,first[1],first[2]-distance]}
 const map={...city,static:tree([]),habitat}
 function load(scene,quick=false,area=map){
   const f=sceneFrame(scene,{city:area,aspect:w/h,quick,instant:true})
   lens.upload(f.geometry,f.dynamic);lens.set(f.params)
   return f
 }
 let u=w*.56,v=h*.501
 load(s)
 let ray=lens.pick(u,v,w,h,true)
 if(wing){
   let found=false
   for(let y=12;!found&&y<h-12;y+=5)for(let x=14;x<w-10;x+=5){
     const probe=lens.pick(x,y,w,h,true)
     if(probe.flight?.[11]>=(habitat===bird?10:30)){
       found=true;u=x;v=y;ray=probe
       break
     }
   }
   assert(found,'Flight has no resolved wing')
 }
 assert.equal(ray[5],9)
 assert(ray.flight&&ray.actorRest,'Moving animal lacks a rest frame')
 const site=addressHit(s,ray),world=here(s)
 assert.equal(site.entity,digest(world.root,world.path,['flight',...site.flight.slice(0,3),site.flight.at(-1)]))
 assert.equal(site.mode,habitat===bird?1:5)
 assert(startDetail(s,selection(ray),undefined,{x:u,y:v,w,h}))
 const encoded=siteRecord(s)
 assert(encoded)
 const restored=readSite(s,JSON.parse(JSON.stringify(encoded)))
 assert.deepEqual(restored.site.flight,site.flight)
 assert.equal(restored.site.id,s.inspect.site.id)
 const invalid=structuredClone(encoded);invalid[8][0]=77
 assert.equal(readSite(s,invalid),null)
 // Loading an unrelated plant underneath a flying animal must
 // retire only the proxy of that particular plant.
 const patch={id:77982,heading:-1.0698,anchor:[first[0],1,first[2]]}
 const occupied={...map,habitat:{...habitat,patches:[patch]}}
 const override={...s,observedSite:{patch}}
 const framed=load(override,false,occupied)
 assert.equal(framed.geometry.patches[0].id,patch.id)
 const overhead=lens.pick(u,v,w,h,true)
 if(!overhead.flight||addressHit(s,overhead).entity!==site.entity)
   errors.push(['lost over planter',site.flight[0],site.flight[11],overhead[5]])
 const study=attachSite(plantedScene(s,patch),{...s,inspect:undefined},patch,occupied)
 const inherited={...site,district:true}
 const frame={anchor:patch.anchor,heading:patch.heading}
 const trace=new Map()
 let maxDrift=0,maxTilt=0
 for(const t of [1.31,1.318,1.375,1.426,1.53,1.89,2.3,2.65,2.3,1.89,1.426,1.375,1.318,1.31]){
   s.time=t
   refreshAnchor(s)
   const pt=resolveSupport(s,site)
   study.time=t
   const p=resolveSupport(study,inherited),n=siteBasis(study,inherited).n
   const expected=toGarden(pt,frame),normal=gardenVector(siteBasis(s,site).n,patch.heading)
   maxDrift=Math.max(maxDrift,Math.hypot(...expected.map((x,i)=>p[i]-x)))
   maxTilt=Math.max(maxTilt,Math.hypot(...normal.map((x,i)=>n[i]-x)))
   if(trace.has(t))assert.deepEqual(pt,trace.get(t))
   trace.set(t,pt)
   const empty={...map,habitat:{warm:1,flocks:[],nectar:[],patches:[]}}
   load(s)
   const warm=lens.batch(48,27,0,27,0,2)
   load(s,true)
   const again=lens.pick(u,v,w,h,true)
   if(t===1.31){
     assert.equal(addressHit(s,again).entity,site.entity)
     assert(Math.hypot(...pt.map((v,i)=>v-again[2+i]))<3e-5)
   }
   for(const area of [map,empty]){
     const f=load(s,false,area)
     let n=0
     for(let i=4+8*f.dynamic[0];i<f.dynamic[1];i+=4)if(Math.abs(f.dynamic[i+3])===site.seed)n++
     if(n!==1)errors.push({n,t,habitat:habitat===bird?'bird':'moth',evicted:area===empty})
   }
   assert(warm.every(x=>Number.isFinite(x)&&x>=0))
 }
 if(maxDrift>1e-8||maxTilt>1e-8)errors.push(['parent time',maxDrift,maxTilt])
 assert(Math.hypot(...trace.get(1.31).map((v,i)=>v-trace.get(2.3)[i]))>1e-6)
 if(habitat===garden&&!wing){
   let worst=0,previous
   for(let j=0;j<64000;j++){
     const {basis}=flightPose({...s,time:j*.0001},site.flight)
     if(previous)worst=Math.max(worst,Math.hypot(...previous.map((v,i)=>v-basis[0][i])))
     previous=basis[0]
   }
   console.log('Worst heading step at 100 microseconds',worst)
   assert(worst<.02,'Discontinuous flight heading')
 }
 for(const field of [.01,.00004,1e-9,6.5e-16,.01]){
   setField(s,field)
   assert.equal(s.inspect.site.id,restored.site.id)
 }
 console.log('Replay',site.id,site.flight.slice(0,3),site.flight.at(-1))
}
console.log('Lost or duplicated bodies',errors.length)
if(errors.length)console.error(errors)
assert(!errors.length)
