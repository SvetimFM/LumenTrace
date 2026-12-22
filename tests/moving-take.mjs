// The subject is unknown when exposure starts. Acquire the actual
// off-axis ray in the moving district at exactly four seconds. Seek
// backwards into this transition before rendering the first frame.
import assert from 'node:assert/strict'
import {nodeRoom,closeRoom,chartCanvas} from './node-room.mjs'
import {universe,pier} from '../dist/continuum.js'
import {earthAgent} from '../dist/earth-agent.js'
import {geographic} from '../dist/geographic.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {observe} from '../dist/observation.js'
import {frameBasis} from '../dist/spatial.js'
import {waterfrontView,sitePick} from './seattle.mjs'
import {startDetail,selection} from '../dist/inspection.js'

const gate={width:192,height:108}
const source={...universe(8322),...pier}
const settings={sensor:0,auto:true,iso:100,stop:16,ev:0,shutter:.004,wb:5400,film:0}
const signal=AbortSignal.timeout(60000),state={...pier,progress:0,yaw:0}
const origin=earthAgent({source,settings,state,signal,gate:()=>gate,
   exposure:{location:geographic(source,settings)},busy:()=>false,apply:p=>Object.assign(state,p)})
const base=origin.snapshot()
const {g,city}=waterfrontView({time:.4})
const position=g.target.slice(),yaw=g.yaw*180/Math.PI
const x=254,y=174,w=640,h=360
const reference=await sitePick(g,city,w,h,x,y)
assert(startDetail(g,selection(reference),undefined,{x,y,w,h}))
const id=g.inspect.site.id,field=g.inspect.field
const plan={fps:10,duration:8,easing:'linear',speed:.1,keyframes:[
 {at:0,altitude:13500000,yaw:0},
 {at:1,altitude:350,yaw},
 {at:2,altitude:1.62,yaw,lens:32,pitch:0,focus:4},
 {at:3,position:[position[0]+1,1.42,position[2]-.5],lens:50,pitch:-15,focus:1.4},
 {at:4,position,lens:200,pitch:0,focus:.24,track:{x:x/w,y:y/h}},
 {at:5,field:3e-6},{at:6,field:6.5e-16},{at:7,field},{at:7.9,field:27e6,lens:18,pitch:-90}
]}
const frames=80,room=await nodeRoom(base,gate.width,gate.height,2)
chartCanvas()
try{
 const film={side:960,ground:{city:null}}
 const make=()=>frameSampler({room,base,film,signal,frames,fps:plan.fps,...captureTrack(base,plan,frames,gate,origin)})
 let worst=0,pixel=0
 const sample=make(),old=structuredClone(base)
 let last
 for(const i of [60,5,0,10,19.99999,20,20.00001,29,39.99999,40,40.00001,46,50,54,60,70,75,79,60,41,20,0]){
   const {scene}=await sample(i)
   const {frame}=observe(scene,{aspect:16/9})
   assert(Math.abs(scene.time-i*.01)<1e-12)
   if(i===0)assert.equal(scene.type,12)
   if(i===20)assert(Math.abs(scene.target[1]-1.62)<1e-6)
   if(i===40){
     assert(Math.hypot(...scene.target.map((q,k)=>q-position[k]))<.00001)
     assert.equal(frame.site.wing,-1)
     assert.equal(frame.site.id,id)
     assert.equal(last.site,null)
   }
   if(i>=40){
     const a=[[40,field],[50,3e-6],[60,6.5e-16],[70,field],[79,27e6]]
     const k=Math.max(1,a.findIndex(([n])=>n>=i))
     const [n,p]=a[k-1],[end,q]=a[k]
     const demand=p*(q/p)**((i-n)/(end-n))
     worst=Math.max(worst,Math.abs(frame.field/demand-1))
     assert.equal(frame.site.id,id)
     if(scene.inspect&&frame.field>.0000001){
       const [,r,u]=frameBasis(scene)
       const v=scene.inspect.point.map((z,j)=>z-frame.camera.eye[j])
       const project=b=>v.reduce((sum,p,j)=>sum+p*b[j],0)*w/frame.field
       pixel=Math.max(pixel,Math.hypot(project(r)+w/2-x,h/2-project(u)-y))
     }
   }
   last=frame
 }
 // Integrate a single open shutter through both boundaries, seeking
 // in reverse after the high and low caches have changed.
 for(const i of [40,10]){
   await sample(i)
   const exposures=await film.exposureAt(.08,4)
   const rows=[]
   for(const [k,e] of exposures.entries()){
     assert.equal(e.first,k)
     const {scene:s}=await e.resolve()
     assert(Math.abs(s.time-(i+(k-1.5)*.2)*.01)<1e-10)
     rows.push(i===40?s.inspect?.site.id??null:s.type)
   }
   assert.deepEqual(rows,i===40?[null,null,id,id]:[12,12,6,6])
 }
 const restart=make()
 const locked=await restart(60)
 assert.equal(locked.scene.inspect.site.id,id)
 // A pick before residence must work from the same geodetic ray.
 const distant={...plan,speed:0,keyframes:[
   {at:0,altitude:13500000,yaw:0,track:{x:.5400215824768609,y:.3609866923806747}},
   {at:2,field:1.5},{at:5,field:6.5e-16},{at:7.9,field:19009831.128171712}
 ]}
 const high=frameSampler({room,base,film:{side:960,ground:{city:null}},signal,frames,fps:plan.fps,
   ...captureTrack(base,distant,frames,gate,origin)})
 // A position written directly after an orbital key is a metric
 // destination in that chart, including positions below walking height.
 for(const from of [[{at:0,altitude:8400}],[]]){
   const direct={...plan,speed:0,keyframes:[...from,
     {at:6,position,lens:200,focus:.24,pitch:0,yaw},
     {at:7.9,position:[position[0]+1,1.52,position[2]],yaw:yaw-80}
   ]}
   const sample=frameSampler({room,base,film:{side:960,ground:{city:null}},signal,frames,fps:plan.fps,
      ...captureTrack(base,direct,frames,gate,origin)})
   const high=from.length?8400:13500000
   const mid=60*Math.log(high/350)/Math.log(high/position[1])
   let error=0
   for(const i of [0,mid-.00001,mid+.00001,45,59.99999,60,62,70,79]){
     const {scene:s}=await sample(i)
     const commanded=i<=60?high*(position[1]/high)**(i/60):position[1]+(1.52-position[1])*(i-60)/19
     error=Math.max(error,Math.abs(s.target[1]/commanded-1))
     if(i===60)assert(Math.hypot(...s.target.map((q,k)=>q-position[k]))<1e-6)
     if(i===79)assert(Math.abs(s.target[0]-position[0]-1)<1e-8)
   }
   assert(error<1e-9,'Position leg missed altitude by '+error)
 }
 const before=observe((await high(0)).scene).frame
 const after=observe((await high(79)).scene).frame
 assert(before.site&&before.field>18e6)
 assert.equal(before.site.id,after.site.id)
 assert.equal(before.site.id,(await high(50)).scene.inspect.site.id)
 assert(Math.abs(after.field/before.field-1)<1e-9)
 assert.deepEqual(base,old)
 console.log({id,field,worst,pixel})
 assert(worst<1e-9&&pixel<1)
}finally{await closeRoom()}
