// Lose a lane with a claimed preview strip and a different one with a
// claimed exposure strip. Neither work item may vanish or accumulate twice.
import assert from 'node:assert/strict'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {generate} from '../dist/world.js'
import {exposeFrame} from '../dist/exposure.js'

const s=generate(0,8322),width=152,height=88
const room=await nodeRoom(s,width,height,3)
const signal=new AbortController().signal
let failures=0
function drop(worker,when){
 const post=worker.postMessage.bind(worker)
 worker.postMessage=(message,...rest)=>{
   if(!when(message))return post(message,...rest)
   worker.postMessage=post
   queueMicrotask(()=>{
     failures++
     worker.onerror({message:'Worker stopped during a strip',preventDefault(){}})
   })
 }
}
async function expose(){
 let linear
 const result=await exposeFrame(room,{side:width,n:5,bounces:6,raw:1},signal,()=>{},
    {scene:s,readLinear:frame=>linear=frame.slice()})
 return {linear,raw:new Uint8Array(await result.raw.arrayBuffer())}
}
try{
 room.ensureWorkers()
 room.lock()
 const proof=await expose()
 drop(room.team[1],m=>m.special&&m.rows)
 const recovered=await expose()
 assert.equal(failures,1)
 assert.deepEqual(recovered,proof)
 assert(room.team.every(w=>!w.request))
 const ready=Promise.withResolvers()
 room.feedback=event=>{if(event==='ready')ready.resolve()}
 room.covers.clear();room.still=4;room.detail='native'
 drop(room.team.at(-1),m=>m.rows&&!m.special)
 room.unlock()
 const timeout=setTimeout(()=>ready.reject(Error('Preview worker deadlock')),6000)
 try{await ready.promise}finally{clearTimeout(timeout)}
 assert.equal(failures,2)
 assert.equal(room.output.n,4)
 assert(room.output.sum.every(Number.isFinite))
 const first=room.output.sum.slice()
 const replay=Promise.withResolvers()
 room.feedback=event=>{if(event==='ready')replay.resolve()}
 room.update(s)
 await replay.promise
 assert.deepEqual(room.output.sum,first)
 console.log('Lost preview and final film rows retried exactly once. Linear frame and DNG identical.')
}finally{await closeRoom()}
