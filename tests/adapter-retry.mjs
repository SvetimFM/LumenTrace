// A graphics process restart can leave requestAdapter returning null
// for several minutes. Check bounded retry without waiting for a driver,
// including a still in progress and a photographer who chose CPU.
import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
const room=await nodeRoom(generate(0,8322),128,72,1)
const scheduled=new Set()
let count=0
const sleep=globalThis.setTimeout,stop=globalThis.clearTimeout
const wait=async()=>{
 for(let i=0;i<25&&room.probing;i++)await new Promise(resolve=>setImmediate(resolve))
 assert(!room.probing)
}
async function advance(){
 const timer=scheduled.values().next().value
 assert(timer,'No retry after transient adapter loss')
 assert.equal(scheduled.size,1)
 scheduled.delete(timer)
 timer.fire()
 await wait()
 return timer.ms
}
try{
 globalThis.isSecureContext=true
 globalThis.setTimeout=(fire,ms)=>{const t={fire,ms};scheduled.add(t);return t}
 globalThis.clearTimeout=t=>scheduled.delete(t)
 Object.defineProperty(navigator,'gpu',{value:{async requestAdapter(){count++;return null}},configurable:true})
 room.backend='auto'
 await room.connectGPU()
 assert.match(room.reason,/No usable WebGPU/)
 assert.equal(count,3)
 room.lock()
 await advance()
 assert.equal(count,3,'A retry ran during an exposure')
 room.exporting=false
 room.recoverGPU()
 await wait()
 assert.equal(count,6,'Unlock must resume the pending attempt')
 room.backend='cpu'
 await advance()
 assert.equal(count,6)
 assert.equal(scheduled.size,0,'CPU mode must cancel future retries')
 room.backend='auto'
 await room.connectGPU()
 await room.connectGPU()
 assert.equal(scheduled.size,1,'Manual recovery queued duplicate retries')
 const delays=[]
 while(scheduled.size&&delays.length<10)delays.push(await advance())
 assert.equal(scheduled.size,0,'Permanent failure caused an infinite retry loop')
 assert(delays.length>=2&&delays.every((ms,i)=>ms>=(delays[i-1]||1000)))
 assert(delays.reduce((n,x)=>n+x,0)>=120000,'Retry horizon shorter than a driver restart')
 delete navigator.gpu
 await room.connectGPU()
 assert.equal(scheduled.size,0,'Unsupported WebGPU should not schedule retries')
 // A replacement can go away seconds after a successful reconnect.
 // Do not abandon it, or spend the retry budget while a film owns it.
 room.gpu=room.pendingLoss={lost:true}
 room.adapterAttempt=0
 room.lastRecovery=performance.now()
 let requested=0
 const reconnect=room.connectGPU
 room.connectGPU=()=>{requested++;room.gpu={lost:false}}
 room.recoverGPU()
 assert.equal(requested,0,'reconnect loop')
 room.lock()
 await advance()
 assert.equal(requested,0,'interrupted an exposure')
 room.exporting=false
 room.recoverGPU()
 assert.equal(requested,1,'lost replacement left viewfinder on CPU')
 for(let i=0;i<12;i++){
   room.gpu=room.pendingLoss={lost:true}
   room.recoverGPU()
   if(scheduled.size)await advance()
 }
 assert.equal(requested,delays.length,'unbounded recovery after repeated loss')
 room.connectGPU=reconnect
 let failed=0
 Object.defineProperty(navigator,'gpu',{value:{async requestAdapter(){
   return {async requestDevice(){failed++;throw new DOMException('adapter resetting','OperationError')}}
 }},configurable:true})
 await room.connectGPU()
 assert.equal(failed,1)
 await advance()
 assert.equal(failed,2,'no retry when requestDevice lost the adapter')
 const replacement={lost:false,dispose(){this.lost=true}}
 room.gpu=replacement
 room.dispose()
 assert.equal(scheduled.size,0,'abandoned adapter retried')
 assert(replacement.lost&&!room.team.length,'camera kept its device or workers')
 console.log({count,delays,requested,failed})
}finally{
 globalThis.setTimeout=sleep
 globalThis.clearTimeout=stop
 await closeRoom()
}
