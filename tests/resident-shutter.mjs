// A pick interleaved with a timed stratum must see the central camera.
// Exercise the actual worker after both GPU table preparation and CPU film.
import assert from 'node:assert/strict'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {prepareTables} from '../dist/residency.js'
import {traceShutter} from '../dist/exposure.js'

const w=128,h=72
const s=generate(0,8322)
const room=await nodeRoom(s,w,h,1)
const center=sceneFrame(s,{aspect:w/h})
const away={...s,yaw:s.yaw+1.46,pitch:s.pitch-.2}
const timed=sceneFrame(away,{aspect:w/h,instant:true})
const pick=()=>room.pick(64,36)
try{
 Object.assign(room,{packed:center.params,observation:center.request,rev:8})
 const hit=await pick()
 assert(hit)
 await prepareTables(room,timed.params,timed.geometry,timed.dynamic,w,h)
 const afterPrepare=await pick()
 await traceShutter(room,{side:w,n:1,bounces:3},AbortSignal.timeout(6000),()=>{},{scene:away,unfiltered:true})
 const afterExposure=await pick()
 assert.deepEqual(afterPrepare,hit,'GPU preparation changed the central ray')
 assert.deepEqual(afterExposure,hit,'CPU exposure changed the central ray')
 assert.equal(room.rev,8,'an exposure replaced the presentation revision')
 console.log('Interleaved pick, preview and offline shutter share the original camera')
}finally{await closeRoom()}
