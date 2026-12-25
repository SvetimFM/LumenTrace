// Hand camera, offline camera and shutter must dynamically select the
// same local frame for every pose. No setup or chosen-at-start backend.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView,sitePick} from './seattle.mjs'
import {cameraPatch} from '../dist/agent-camera.js'
import {selection,startDetail} from '../dist/inspection.js'
import {captureTrack} from '../dist/track.js'
import {nodeRoom,closeRoom,Canvas,chartCanvas} from './node-room.mjs'
import {exposeFrame} from '../dist/exposure.js'
import {renderFilm} from '../dist/agent-film.js'
import {once} from 'node:events'
import {EventEmitter} from 'node:events'
import {places} from '../dist/streets.js'
// The shape of the sensor, which every still records.
const width=126,height=84
const {g,city}=waterfrontView()
const point=await sitePick(g,city,640,360,254,174)
startDetail(g,selection(point),undefined,{x:254,y:174,w:640,h:360})
const room=await nodeRoom(g,width,height,2)
const events=new EventEmitter(),screen=new Canvas(width,height)
const signal=AbortSignal.timeout(120000)
try{
 chartCanvas()
 const restore=room.bindDisplay(screen,(event,...args)=>events.emit(event,...args))
 room.still=1;room.detail='native';room.city=city
 const at=field=>({...g,...cameraPatch(g,{field,pitch:-90,lens:18,frameX:0,frameY:0})})
 const first=at(27000000)
 const initial=once(events,'ready',{signal})
 room.update(first)
 await initial
 assert.equal(room.packed[1324],12,'live view failed to resolve spherical coverage')
 const passes=[27000000,3200,704,693,.03,6.5e-16,.03,693,704,3200,27000000]
 for(const field of passes){
   const base=field>.1?at(field):{...g,...cameraPatch(g,{field})}
   const ready=once(events,'ready',{signal})
   room.update(base)
   await ready
   const pose=room.observation.frame
   assert.equal(pose.site.id,g.inspect.site.id)
   assert(Math.abs(pose.field/field-1)<1e-9)
   const expected=base.target[1]>=350?12:6
   assert.equal(room.packed[1],expected)
   const trace=room.output.sum.slice()
   const direct=await exposeFrame(room,{side:width,n:1,bounces:10,raw:0},signal,()=>{},
     {scene:room.scene,side:960,readLinear:rgb=>{
       const error=trace.reduce((a,v,i)=>a+Math.abs(v-rgb[i]),0)/trace.length
       assert(error<2e-5,'live film error '+error)
     }})
   const still=direct.canvas.getContext('2d').getImageData(0,0,width,height).data
   const track=captureTrack(base,{speed:0},1,{width,height})
   await renderFilm({room,base,width,height,signal,samples:1,bounces:10,...track,onFrame:({canvas})=>{
     const video=canvas.getContext('2d').getImageData(0,0,width,height).data
     assert(video.every((v,i)=>v===still[i]),'pre-encode colour mismatch at '+field)
   }})
   console.log('Exact film agreement',field,room.packed[1])
 }
 restore()
}finally{await closeRoom()}
