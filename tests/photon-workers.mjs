import assert from 'node:assert/strict'
import {pack,generate} from '../dist/world.js'
import {cpu} from '../dist/exposure.js'
import {nodeRoom,closeRoom} from './node-room.mjs'

// Exercise the shipping worker protocol. Keep equal sample indices and strip
// counts when comparing films so a difference cannot hide behind rounding.
const scene=generate(4,1558),width=96,height=54,paths=384*384*4
const room=await nodeRoom(scene,width,height,1)
let lose=false,ranges=[]
const ask=room.request.bind(room)
room.request=(w,m)=>{
 const answer=ask(w,m)
 if(m.photons){
   ranges.push(m.photons)
   if(lose){
     lose=false
     queueMicrotask(()=>room.loseWorker(w,Error('Lost photon lane')))
   }
 }
 return answer
}
async function film(time){
 ranges=[]
 const start=performance.now()
 const engine=cpu(room,pack({...scene,time}),null,null)
 try{
   const result=await engine.band(width,height,0,height,1,()=>{},()=>{})
   console.log('pool',room.team.length,'workers',ranges.length,'ranges',(performance.now()-start).toFixed(1),'ms')
   return result
 }finally{engine.dispose()}
}
try{
 await film(.5)
 const single=await film(1)
 room.workerBudget=4
 await film(2)
 const parallel=await film(1)
 assert.deepEqual(parallel,single)
 assert.equal(ranges.length,4)
 let next=0
 for(const [first,length] of ranges.sort((a,b)=>a[0]-b[0])){
   assert.equal(first,next)
   next+=length
 }
 assert.equal(next,paths)
 await film(1.5)
 lose=true
 assert.deepEqual(await film(1),single)
 assert.equal(room.team.length,3)
 assert.equal(ranges.length,5,'retry only the missing partition')
 assert.equal(ranges.filter(([start])=>start===ranges[0][0]).length,2)
}finally{await closeRoom()}
