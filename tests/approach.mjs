// A saved Earth descent must land on the same photo the photographer sees.
// Compare against direct walking coordinates, not two samples of the film.
import assert from 'node:assert/strict'
import {universe,pier,seattle,bindWorld} from '../dist/continuum.js'
import {chartAt,pins} from '../dist/earth-navigation.js'
import {orbitProgress,flightPose} from '../dist/earth-flight.js'
import {coverage} from '../dist/coverage.js'
import {chartCanvas} from './node-room.mjs'
import {street} from '../dist/streets.js'
import {filmScale} from '../dist/world.js'
import {waterfront} from '../dist/seasons.js'
import {districtEye} from '../dist/spatial.js'
import {cameraPatch} from '../dist/agent-camera.js'

globalThis.document={}
chartCanvas()
const signal=AbortSignal.timeout(120000)
const world=universe(8322,{time:5.25}),source={...world,...pier}
const {lat,lon}=pins.find(p=>p.city==='seattle')
const settings={ev:-.5,stop:11,iso:250,auto:false,sensor:1,wb:5100,shutter:1/500,film:2}
const origin={source,settings,state:()=>({lat,lon,altitude:2500,yaw:30}),
 pose:({lat,lon,altitude,yaw})=>({lat,lon,progress:orbitProgress(altitude),yaw:yaw*Math.PI/180,manualHeading:true})}
const problems=[]
for(const [width,height] of [[320,180],[270,480]]){
 const resolve=coverage({width,height},origin,cameraPatch)
 for(const altitude of [349.9,112,9,1.62,112,349.9]){
   const target={lat,lon,altitude,yaw:30}
   const {scene}=await resolve({time:world.time},target,{side:1440},signal)
   const s=bindWorld(street('seattle','Seattle waterfront',world.date,world.hour),seattle(world))
   Object.assign(s,waterfront(s),settings)
   const wide=.88*Math.min(width,height)/filmScale({...s,lens:1},width,height)
   const {yaw,pitch,lens,focus,optic,profile,stop,blades}=s
   const landing={yaw,pitch,lens,focus,optic,profile,stop,blades,target:districtEye(chartAt(lat,lon).centre,.00162)}
   flightPose(s,altitude,Math.PI/6,wide,landing)
   const diff=[]
   for(const key of ['pitch','yaw','lens','focus','time',...Object.keys(settings)]){
     if(s[key]!==scene[key]&&!(Math.abs(s[key]-scene[key])<1e-9))diff.push([key,s[key],scene[key]])
   }
   assert(Math.hypot(...scene.target.map((v,i)=>v-s.target[i]))<1e-7)
   if(diff.length)problems.push({width,altitude,diff})
 }
}
if(problems.length)console.log(problems[0])
else console.log('12 matched descent, ground and ascent poses at two sensor gates')
assert.equal(problems.length,0)

// Exercise the public flight controller, including a manual lens and a
// left turn. Landing cannot silently re-enable automatic levelling.
{
 const {earthAgent}=await import('../dist/earth-agent.js')
 const {geographic}=await import('../dist/geographic.js')
 const {sceneFrame}=await import('../dist/scene-frame.js')
 const {captureTrack}=await import('../dist/track.js')
 const width=1920,height=1080
 const state={lat,lon,progress:orbitProgress(5300),yaw:0}
 const camera={...settings}
 const origin=earthAgent({source,settings:camera,state,signal,gate:()=>({width,height}),
   exposure:{location:geographic(source,camera)},busy:()=>false,apply:p=>Object.assign(state,p)})
 const compose={lens:75,pitch:-66,focus:233,aperture:13,yaw:-35}
 const result=await origin.set(compose)
 const plan={fps:25,duration:2,easing:'linear',speed:0,keyframes:[
   {at:0,altitude:5300},{at:1,altitude:350,yaw:-70},{at:2,altitude:10,yaw:-132}]}
 const track=captureTrack(origin.snapshot(),plan,51,{width,height},origin)
 const errors=[]
 for(const j of [0,15,24.99,25,25.01,30,50,25,0]){
   const pose=track.poseAt(j)
   const resolved=await track.resolvePose(origin.snapshot(),pose,{side:1440},signal)
   const {scene:s,city,projection}=resolved
   const {params:u}=sceneFrame(s,{city,projection,aspect:width/height})
   const wanted=[pose.yaw*Math.PI/180,66*Math.PI/180,75,13,233]
   const actual=[u[27],u[28],u[33],u[34],u[35]]
   if(actual.some((v,i)=>Math.abs(v-wanted[i])>1e-5))errors.push([j,...actual])
 }
 console.log('manual approach',result?.pitch,result?.lens,errors.slice(0,2))
 assert.equal(errors.length,0,'Flight attitude or lens changed on descent')
 assert.equal(result.lens,compose.lens)
 assert.equal(result.pitch,compose.pitch)

 // A camera visiting the identical ray by way of the city must not
 // apply the district offset twice when shading the lower cloud deck.
 const {places}=await import('../dist/streets.js')
 const {readFileSync}=await import('node:fs')
 const {engine}=await import('../dist/world.js')
 const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
 const probe=coverage({width,height},origin,cameraPatch)
 const film={side:1440}
 const entered=await probe(origin.snapshot(),{altitude:90},film,signal)
 const map=places.get('seattle')
 const leave=coverage({width,height}),resident={...film,ground:{city:entered.city,map}}
 function linear({scene,city,projection}){
   const f=sceneFrame(scene,{city,projection,aspect:width/height})
   e.upload(f.geometry,f.dynamic)
   e.set(f.params)
   return e.batch(96,54,0,54,0,3).slice()
 }
 const differences=[]
 for(const altitude of [5300,350,2400,4000,3600,5300,23000]){
   const s={...entered.scene,...cameraPatch(entered.scene,{...compose,altitude,lat,lon},{width,height})}
   const a=linear(await probe(origin.snapshot(),{altitude},film,signal))
   const b=linear(await leave(s,{},resident,signal))
   const error=a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/(a.length*3)
   console.log('Return',altitude,'m, mean linear error',error)
   if(error)differences.push({altitude,error})
 }
 assert.deepEqual(differences,[])
}
