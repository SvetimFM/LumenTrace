import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
const s=generate(0,8322)
const room=await nodeRoom(s,96,54,2)
room.covers.clear()
const settle=async(fn,label)=>{
 const deadline=Date.now()+20000
 while(!fn()){
   if(Date.now()>deadline)throw Error('timeout '+label+' '+JSON.stringify(room.refine()))
   await new Promise(r=>setTimeout(r,5))
 }
}
try{
 let paused=false
 room.feedback=(event,n)=>{
   if(event==='render'&&n===2&&!paused){paused=true;room.refine({action:'pause'})}
 }
 const copy=structuredClone(s.target)
 room.refine({action:'start',samples:6,x:.28,y:.82,radius:.15})
 await settle(()=>room.refine().status==='paused','pause')
 const saved=room.output.sum.slice()
 // The asynchronous shader compilation for the current pose can finish
 // after CPU refinement paused. Leave the completed passes and continuation
 // alone, including the variance grid and the chosen place in the image.
 const owner=room.goal,rev=room.rev
 room.redisplay()
 assert.equal(room.rev,rev,'late adapter redrew a paused exposure')
 assert.equal(room.goal,owner)
 assert.equal(room.refine().samples,2)
 await new Promise(r=>setTimeout(r,80))
 assert.equal(room.refine().samples,2)
 assert.deepEqual(room.output.sum,saved)
 room.refine({action:'resume'})
 await settle(()=>room.refine().status==='complete','resume')
 assert.equal(room.output.n,6)
 room.redisplay()
 assert.equal(room.goal,owner,'late adapter discarded a completed request')
 assert.deepEqual(s.target,copy)
 const atSix=room.output.sum.slice()
 const state=room.refine()
 assert.equal(state.backend,'WASM')
 assert.equal(state.fallback,'WASM selected')
 assert.match(state.adapter,/SIMD128|Scalar/)
 assert.deepEqual(state.output,room.frameSize)
 assert.deepEqual(state.resolution,room.sourceSize)
 room.backend='auto'
 room.device={name:'offline',label:'WebGPU',lost:true}
 room.reason='driver reset'
 assert.equal(room.refine().backend,'WASM','lost adapter still reported as active')
 assert.equal(room.refine().fallback,'driver reset')
 room.device=null;room.backend='cpu'
 assert(Number.isFinite(state.error)&&state.error>0)
 assert(state.region.x===.28)
 room.refine({action:'start',samples:6})
 await settle(()=>room.refine().status==='complete','fresh')
 assert.deepEqual(room.output.sum,atSix)
 room.refine({action:'start',samples:100,noise:.1,x:.3,y:.46})
 s.yaw+=.67;room.update(s,true)
 await settle(()=>!room.busy,'interrupt')
 assert(!room.refine().region)
 assert.equal(room.refine().status,'moving')
 assert.equal(room.output.quality,0)
 console.log('Variance, point priority, pause on 2, resume through 6, exact sum, interrupt passed',state)
}finally{await closeRoom()}
