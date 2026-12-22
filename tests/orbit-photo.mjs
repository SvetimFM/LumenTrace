// After a photo from orbit the preview resumes and sharper map data can
// arrive. Neither may take away the DNG and Gallery buttons of that photo.
import assert from 'node:assert/strict'
import {once,EventEmitter} from 'node:events'
import {Canvas,nodeRoom,closeRoom} from './node-room.mjs'
import {universe,pier} from '../dist/continuum.js'
import {orbitView} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {orbitControls} from '../dist/orbit-controls.js'
import {earthScene} from '../dist/earth-render.js'
import {generate} from '../dist/world.js'
import {exposeFrame} from '../dist/exposure.js'

const width=96,height=54,signal=new AbortController().signal
const source={...universe(8322),...pier},state={...source,progress:0,yaw:0}
const room=await nodeRoom(generate(),width,height,2)
const events=new EventEmitter()
const make=globalThis.document?.createElement
globalThis.document??={};document.createElement=(tag,...a)=>tag==='a'||tag==='button'?{click(){}}:make?.call(document,tag,...a)
const status={children:[],append(child){this.children.push(child)},
 get textContent(){return this.text},set textContent(value){this.children=[];this.text=value}}
const buttons=()=>status.children.map(b=>b.className).join(' ')
try{
 const planner=await earthScene(source,signal)
 const surface=new Canvas(width,height);surface.classList={add(){},remove(){}}
 const button={title:'Shutter',setAttribute(){},classList:{add(){},remove(){}}}
 const onShoot=async abort=>{
   room.lock()
   try{
     const {raw}=await exposeFrame(room,{side:width,n:2,bounces:4,raw:1},abort,()=>{},{scene:room.scene})
     return {url:'blob:photo',raw,stats:{w:width,h:height,n:2,seconds:1}}
   }finally{room.unlock()}
 }
 const cam=orbitControls(surface,planner,{sensor:0,wb:5400,iso:100,stop:8,auto:true,ev:0,shutter:1/250},button,status,assert.fail,
   {source,state,onReady(){},onShoot,onSave:async()=>true,review(){}},room)
 room.still=2;room.detail='native'
 const before=room.feedback
 room.feedback=(event,...args)=>{before(event,...args);events.emit(event,...args)}
 // Draw the pose again and wait until its preview has settled.
 const settle=async km=>{
   state.progress=orbitProgress(km*1000);planner.prepare(orbitView(state,width,height))
   const ready=once(events,'ready');cam.trace();await ready
 }
 await settle(13000)
 assert.match(status.textContent,/^Path traced/)
 const resumed=once(events,'ready')
 await cam.trace(true)
 assert.equal(status.textContent,width+' × '+height+' · 2 spp')
 assert.equal(buttons(),'efDNG efReview')
 await resumed
 assert.equal(buttons(),'efDNG efReview','the resumed preview replaced the finished photo')
 cam.invalidate(false);await settle(13000.001)
 assert.equal(buttons(),'efDNG efReview','sharper map data replaced the finished photo')
 cam.invalidate();await settle(12000)
 assert.match(status.textContent,/^Path traced/,'a new view shows its own preview')
 assert.equal(buttons(),'')
 cam.dispose()
 console.log('A finished orbital photo keeps its DNG and Gallery buttons until the view changes.')
}finally{await closeRoom()}
