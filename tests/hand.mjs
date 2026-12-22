import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {nodeRoom,closeRoom} from './node-room.mjs'
import * as controls from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
import {advanceTo} from '../dist/clock.js'
import {filmScale} from '../dist/world.js'
const {study:s,city}=waterfrontView(),w=640,h=360
const room=await nodeRoom(s,w,h,1)
try{
 const frame=sceneFrame(s,{city,aspect:w/h})
 Object.assign(room,{city,geometry:frame.geometry,dynamic:frame.dynamic,packed:frame.params})
 const wing=await controls.visibleWing(s,w,h,(x,y)=>room.pick(x,y,1200,true))
 assert(wing,'must hit a visible membrane')
 const {hit,x,y}=wing
 assert(controls.startDetail(s,controls.selection(hit),undefined,{x,y,w,h}))
 const {site,field:initial}=s.inspect
 assert(site.wing)
 assert(Math.abs(x-w/2)>1)
 const origin=structuredClone(s.inspect)
 let worst=0
 const check=amount=>{
   controls.travelBy(s,amount-controls.detailLimits(s).amount)
   assert.equal(s.inspect.site.id,site.id)
   assert(Math.abs(s.inspect.field/(initial*2**-amount)-1)<1e-10)
   if(s.inspect.field>1e-8){
     const [axis,across,up]=frameBasis(s),q=s.inspect.point.map((v,i)=>v-lensCentre(s)[i])
     const dot=b=>q.reduce((a,v,i)=>a+v*b[i],0)
     const k=filmScale(s,w,h)/dot(axis)
     worst=Math.max(worst,Math.hypot(w/2+k*dot(across)-x,h/2-k*dot(up)-y))
     assert(Math.abs(w/2+k*dot(across)-x)<1)
     assert(Math.abs(h/2-k*dot(up)-y)<1)
   }
 }
 for(const a of [5,-.025,-12,-3.75,0,1,29.2,43,5.6,0])check(a)
 controls.dragDetail(s,origin,.12,-.24,true)
 const pose=structuredClone(s.inspect.base)
 advanceTo(s,.28)
 for(const a of [-8,5,20,41,0])check(a)
 assert.deepEqual(s.inspect.base,pose)
 // The displacement after a turn is sub-pixel even when the original
 // mesh contact and the tracked site differ by several nanometres.
 for(const time of [.03,.09,.225,.41,.72,.9,1.6]){
   advanceTo(s,time)
   for(const a of [5,19.5,21,0])check(a)
 }
 assert(worst<=1)
 console.log('Worst tracked displacement',worst,'px')
 controls.dragDetail(s,s.inspect,.08,.1,false)
 assert(Math.abs(s.inspect.panX-.08)<1e-10&&Math.abs(s.inspect.panY-.1)<1e-10)
 console.log('Wing selected from the live mesh, signed manual stops, pan, orbit and moving lock',site.id)
}finally{await closeRoom()}
