import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {saveFrame} from '../dist/drape.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {shutterStrata} from '../dist/shutter.js'
import {renderFilm} from '../dist/agent-film.js'

// Reproduce the overlap between host and kernel shutter times without
// mocking the lens. Record actual worker uploads during a tiny exposure.
const width=48,height=36,fps=8,samples=19
const s={...generate(0,842),time:1,shutter:1/fps}
const room=await nodeRoom(s,width,height,1)
const worker=room.team[0],send=worker.postMessage.bind(worker)
let upload=[],sequence=[]
worker.postMessage=(packet,...args)=>{
 if(packet.setup)upload.push({time:packet.pack[38],shutter:packet.pack[36],yaw:packet.pack[27]})
 if(packet.special&&packet.batch&&packet.y===0)sequence.push([packet.sample,packet.batch])
 send(packet,...args)
}
const clip=x=>Math.min(2,Math.max(0,x))
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b)
try{
 const frames=[]
 await renderFilm({room,base:s,width,height,frames:3,fps,samples,bounces:2,
   poseAt:i=>({time:s.time+i/fps,yaw:i*.1}),onFrame:({stats,request})=>{
     frames.push({upload,sequence,stats,request});upload=[];sequence=[]
   }})
 const [first,middle,last]=frames
 assert(middle.upload.every(a=>a.shutter===0),'kernel resampled the resolved shutter stratum')
 assert(first.upload.length>1&&last.upload.length>1,'endpoint exposure was collapsed')
 for(const [i,item] of frames.entries()){
   const {upload,request,sequence}=item
   assert.equal(request.frame.camera.shutter,s.shutter)
   near(request.frame.time,s.time+i/fps)
   const actual=sequence.flatMap(([start,n],k)=>Array.from({length:n},(_,j)=>[start+j,upload[k]]))
   assert.equal(actual.length,samples)
   for(const [j,[sample,pose]] of actual.entries()){
     const at=clip(i+shutterStrata(s,samples)[j].phase)
     assert.equal(sample,j)
     near(pose.yaw,at*.1);near(pose.time,s.time+at/fps)
   }
 }
 // Simulation time holds steady while the camera reverses direction.
 const held=saveFrame(generate(10,280))
 room.scene=held;held.shutter=.08
 await renderFilm({room,base:held,width,height,frames:3,fps,samples:4,bounces:1,
   poseAt:i=>({time:held.time,yaw:-i*.1}),
   onFrame:({scene})=>{
     assert.equal(scene.time,held.time)
     assert(upload.every(q=>Math.abs(q.time-held.time)<.00001&&q.shutter===0))
     upload=[];sequence=[]
   }})
 console.log('No double sampling, all 19 time strata, clamped endpoints, frozen subject and independent camera')
}finally{await closeRoom()}
