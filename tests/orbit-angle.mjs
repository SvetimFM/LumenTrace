// Test explicit orbital attitudes independently of the inverse projection.
// Use one right-handed camera in metric east/up/north coordinates.
import assert from 'node:assert/strict'
import {orbitView,surveyRay,projectPin,pickEarth} from '../dist/earth-navigation.js'
import {snapshotOrbit} from '../dist/earth-record.js'
import {pier,universe} from '../dist/continuum.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {frameBasis} from '../dist/spatial.js'
import {filmScale} from '../dist/world.js'
import {globePose,pathFor} from '../dist/agent-camera.js'

const source={...universe(8322),...pier},width=1920,height=1080
const problems=[]
let worst=0,round=0,count=0
for(const altitude of [350,2000,30000,160000,7e5,1.4e6,13.5e6]){
 for(const pitch of [Math.PI/2,1.42,1.1,.8,.4,0,-.25]){
   const state={...pier,yaw:.72,pitch,manualHeading:true,progress:orbitProgress(altitude),lens:46,focus:40,sensor:1}
   const view=orbitView(state,width,height),[cx,cy]=view.camera
   const f=filmScale({sensor:state.sensor,lens:state.lens},width,height)
   const {state:reopen}=snapshotOrbit(source,state,{sensor:1})
   if(JSON.stringify(orbitView(reopen,width,height))!==JSON.stringify(view))problems.push('Gallery')
   const [z,r,u]=frameBasis(state)
   for(const [i,j] of [[.07,-.12],[-.19,.2],[0,0]]){
     const x=cx+i*width,y=height-cy+j*height
     const d=z.map((v,k)=>v+(x-cx)*r[k]/f+(height-y-cy)*u[k]/f)
     const ray=surveyRay(view,{x,y,w:width,h:height})
     const R=6371000,h=altitude
     const a=d.reduce((v,x)=>v+x*x,0),b=d[1]*(R+h)
     const disc=b*b-a*h*(2*R+h)
     if(disc<0||b>=0){
       if(ray||pickEarth(view,x,y))problems.push('sky occluded')
       continue
     }
     if(!ray){problems.push('miss');continue}
     const depth=h*(2*R+h)/(-b+Math.sqrt(disc))
     worst=Math.max(worst,Math.abs(depth/ray.depth-1))
     const [i0,j0]=projectPin(view,ray.point)
     round=Math.max(round,Math.hypot(i0-x,j0-y))
     count++
   }
 }
}
console.log({count,worst,round,errors:problems.length})
assert(worst<1e-9&&round<1,'Off-axis orbital ray changed depth or attitude')
assert.equal(problems.length,0)
const base={...pier,altitude:15000,yaw:0,pitch:-90,lens:24}
const frames=pathFor(base,true,{duration:2,easing:'linear',keyframes:[
 {at:1,altitude:350,pitch:-48,lens:42,yaw:90},
 {at:2,altitude:2,pitch:0,lens:50,yaw:125}
]},61,{width,height})
assert.equal(globePose(frames(15)).pitch,-69)
assert.equal(frames(30).lens,42)
assert(Math.abs(frames(30).altitude-350)<1e-9)
assert.equal(frames(60).yaw,125)
