// Exercise the real scheduler and the shipped worker. A kit cannot own a
// second pool. Rapid edits publish only the latest complete composition.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {previewKit} from '../dist/kit.js'
import {engine} from '../dist/world.js'
import {attach,street} from '../dist/streets.js'
import {Canvas,nodeRoom,closeRoom} from './node-room.mjs'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const scene=street('tokyo','Shibuya','2026-06-14',20.5)
const room=await nodeRoom(scene,144,96,2)
const dialog=new EventTarget(),note={},canvas=new Canvas(156,104)
const frames=[],first=room.team[0]
let exposed=false
canvas.classList={add:name=>exposed=name==='exposed'}
canvas.putImageData=image=>frames.push(image.width)
canvas.isConnected=true
document.getElementById=id=>({dialog,kitFrame:canvas,kitWait:note})[id]
try{
 previewKit(room,scene)
 const original=room.feedback
 const ready=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Kit timed out '+JSON.stringify([room.busy,room.tasks.length,room.remaining,frames,room.running]))),30000)
   room.feedback=(event,...args)=>{
     if(process.env.DEBUG)console.log(event,frames)
     if(event==='ready'||event==='error')clearTimeout(timer)
     original(event,...args)
     if(event==='ready')resolve()
     if(event==='error')reject(Error('lens failure'))
   }
 })
 scene.lens=50;previewKit(room,scene)
 scene.lens=2400;previewKit(room,scene)
 await ready
 if(process.env.DEBUG)console.log('checking lens')
 assert.equal(first,room.team[0])
 assert.equal(room.team.length,2)
 assert(exposed&&note.hidden)
 assert.deepEqual(frames,[156,432])
 assert.equal(room.packed[33],2400)
 const ref=engine(room.previewAssets.module)
 ref.upload(room.passGeo,room.passDyn,room.previewAssets.atlas)
 ref.set(room.packed)
 const {w,h,sum,n}=room.output
 assert.equal(w,432);assert.equal(n,1)
 for(let y=0;y<h;y+=32){
   const rows=Math.min(32,h-y)
   assert.deepEqual(ref.batch(w,h,y,rows,0,1),sum.slice(w*y*3,w*(y+rows)*3))
 }
 dialog.dispatchEvent(new Event('close'))
 assert.equal(room.scene,scene)
 assert(!room.viewport)
 console.log('Kit cancellation, shared queue, latest zoom, exact linear strips and cleanup passed')
}finally{await closeRoom()}
