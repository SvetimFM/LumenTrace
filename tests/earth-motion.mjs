// The shipping darkroom must continue presenting while dragging faster
// than a lens worker can render. A shutter must own the same projection.
import assert from 'node:assert/strict'
import {Canvas,nodeRoom,closeRoom} from './node-room.mjs'
import {universe,pier} from '../dist/continuum.js'
import {orbitView} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {orbitControls} from '../dist/orbit-controls.js'
import {earthScene} from '../dist/earth-render.js'
import {generate} from '../dist/world.js'
import {exposeFrame} from '../dist/exposure.js'
import {captureTrack} from '../dist/track.js'
import {renderFilm} from '../dist/agent-film.js'
import {once} from 'node:events'
import {EventEmitter} from 'node:events'

// The sensor's shape, which the shutter always records.
const width=126,height=84,signal=new AbortController().signal
const source={...universe(8322),...pier}
const state={...source,progress:0,yaw:0}
const room=await nodeRoom(generate(),width,height,2)
const original=room.scene
const events=new EventEmitter()
const attachEvents=()=>{
 const before=room.feedback
 room.feedback=(event,...args)=>{before(event,...args);events.emit(event,...args)}
}
try{
 const planner=await earthScene(source,signal)
 const surface=new Canvas(width,height)
 const button={title:'Shutter',setAttribute(){},classList:{remove(){}}}
 let ready=0
 surface.classList={add(){},remove(){}}
 const cam=orbitControls(surface,planner,{sensor:0,wb:5400,iso:100,stop:8,auto:true,ev:0,shutter:1/250},button,{},assert.fail,
   {source,state,onReady:()=>ready++},room)
 room.still=2;room.detail='native'
 attachEvents()
 const present=once(events,'present')
 for(let i=0;i<100;i++){
   state.progress=orbitProgress(13000000-i*50000)
   planner.prepare(orbitView(state,width,height))
   cam.trace(false,true)
 }
 await present
 assert.equal(ready,1)
 const done=once(events,'ready')
 await cam.trace()
 await done
 const scene=room.scene
 assert.equal(scene.type,12)
 assert.equal(room.packed[1324],12)
 assert(Math.abs(scene.orbitProjection.pose[15]-8050)<1e-6)
 const preview=room.output.sum.slice()
 assert.equal(room.output.n,2)
 const retained=room.team[0].atlas
 room.lock()
 let raw
 try{
   const result=await exposeFrame(room,{side:width,n:2,bounces:10,raw:1},signal,()=>{},
     {scene,readLinear:f=>raw=f.slice()})
   assert.equal(result.raw.type,'image/x-adobe-dng')
 }finally{room.unlock()}
 assert.equal(room.team[0].atlas,retained)
 assert.equal(preview.length,raw.length)
 assert(preview.some(v=>v>.05))
 const metadata={state:()=>({...state,altitude:8050000}),source,settings:scene,pose:()=>state}
 const track=captureTrack(cam.location.base,{speed:0},1,{width,height},metadata)
 let movie
 await renderFilm({room,base:cam.location.base,width,height,samples:2,bounces:10,...track,
   readLinear:f=>movie=f.slice(),onFrame:()=>{}})
 assert.deepEqual(movie,raw)
 const controller=new AbortController()
 await assert.rejects(renderFilm({room,base:cam.location.base,width,height,samples:2,frames:4,signal:controller.signal,
   ...track,onFrame:()=>controller.abort()}),{name:'AbortError'})
 assert(!room.exporting)
 cam.dispose()
 assert.equal(room.scene,original)
 assert(!room.busy)
 console.log('One live queue presented a 100-event orbit drag, replayed still/video film and cancelled cleanly')
}finally{await closeRoom()}
