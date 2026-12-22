// A relative command is measured in metres in the original lens frame.
// The same movement must work as a live edit and sampled on either side
// of a geographic coverage edge, through a single open shutter.
import assert from 'node:assert/strict'
import {nodeRoom,chartCanvas,closeRoom} from './node-room.mjs'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'
import {orbitView,chartAt} from '../dist/earth-navigation.js'
import {earthAgent} from '../dist/earth-agent.js'
import {geographic} from '../dist/geographic.js'
import {globePose} from '../dist/agent-camera.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {frameBasis} from '../dist/spatial.js'
import {observe} from '../dist/observation.js'

const view={width:640,height:360},signal=AbortSignal.timeout(60000),fps=10
const source={...universe(8322),...pier}
const settings={sensor:0,iso:100,stop:16,ev:0,shutter:.004,wb:5400,film:0}
const state={...pier,progress:orbitProgress(361),yaw:-.25,pitch:1.22,focus:330,lens:30,manualHeading:true}
const origin=earthAgent({source,settings,state,signal,gate:()=>view,apply:x=>Object.assign(state,x),
 exposure:{location:geographic(source,settings)},busy:()=>false})
const base=origin.snapshot(),room=await nodeRoom(base,view.width,view.height,2)
chartCanvas()
try{
 const initial=structuredClone(state)
 const [axis,right]=frameBasis(state),[x,z]=chartAt(pier.lat,pier.lon).centre
 const delta=axis.map((v,i)=>v*24+right[i]*9+(i===1?1:0))
 const begin=[x*1000,361,z*1000]
 for(const from of [[],[{at:0,altitude:361}]]){
   const plan={fps,speed:.25,duration:2.1,easing:'linear',keyframes:[
     ...from,{at:2,truck:9,dolly:24,lift:1,pan:-34}]}
   const film={side:960,ground:{city:null}}
   const sample=frameSampler({room,base,film,signal,frames:21,fps,...captureTrack(base,plan,21,view,origin)})
   const check=(s,i)=>{
     const {camera:{eye,basis}}=observe(s,{aspect:16/9}).frame
     const want=frameBasis({...state,yaw:state.yaw-i/20*34*Math.PI/180})
     const error=Math.hypot(...eye.map((v,k)=>v-begin[k]-delta[k]*i/20))
     assert(error<.00001,'relative move drifted '+error+' m at '+i)
     assert(Math.hypot(...basis.flat().map((v,k)=>v-want.flat()[k]))<.000001,'heading at '+i)
   }
   for(const i of [15,0,3,9,13,20,10])check((await sample(i)).scene,i)
   const mid=-11/delta[1]*20
   await sample(mid)
   const phases=await film.exposureAt(.08,4)
   for(const [j,p] of phases.entries())check((await p.resolve()).scene,mid+(j-1.5)*.2)
 }
 assert.deepEqual(state,initial)
 await origin.set(globePose({truck:4.5,dolly:12,lift:.5,pan:-17}))
 const v=orbitView(state,view.width,view.height)
 const moved=[v.centre[0]*1000,v.camera[3]*1000,v.centre[1]*1000]
 assert(Math.hypot(...moved.map((x,i)=>x-begin[i]-delta[i]/2))<.00001)
 const position=[-155,390,-218],lookAt=[-160,.5,-214]
 await origin.set(globePose({position,lookAt}))
 const v2=orbitView(state,view.width,view.height)
 assert(Math.hypot(v2.centre[0]*1000-position[0],v2.centre[1]*1000-position[2],v2.camera[3]*1000-position[1])<.00001)
 assert(Math.abs(origin.state().focus-Math.hypot(...lookAt.map((p,i)=>p-position[i])))<1e-6)
 console.log('Live and taped relative moves, local focus, yaw and four shutter times across the flight boundary')
}finally{await closeRoom()}
