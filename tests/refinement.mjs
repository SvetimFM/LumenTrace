// Constant-space still sampling, paused tab, latest input and cancellation.
import assert from 'node:assert/strict'
import {Darkroom} from '../dist/darkroom.js'
import {engine,generate,develop} from '../dist/world.js'
import {points,directions} from '../dist/sampling.js'
import {readFileSync as read} from 'node:fs'
const samples=4096
const s=generate(0,48713),cam=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const args=new Float32Array(1280),pointsSeen=new Set()
for(let i=0;i<samples;i++){
 points(args,i,1)
 const p=args[1200+(i%16)*5]
 pointsSeen.add(p)
}
assert.equal(pointsSeen.size,samples)
assert.equal(directions.length,60)
const sums=Float32Array.from({length:43*71*3},(_,i)=>((i*917)%326)*.004)
const original=sums.slice(),scratch=new Float32Array(sums.length)
const regular=new Uint8ClampedArray(43*71*4),reused=regular.slice()
for(const count of [2,3,16,31,32,4096]){
  develop(regular,sums,43,71,count,s)
  develop(reused,sums,43,71,count,s,0,71,false,false,scratch)
  assert.deepEqual(regular,reused);assert.deepEqual(sums,original)
}
globalThis.devicePixelRatio=1
globalThis.document=new EventTarget()
const canvas={clientWidth:128,clientHeight:80,getContext:()=>({})}
let pauseAt=3
const completed=[],meter=[],feedback=[]
const device={canPresent:true,label:'test',async live(geo,dyn,p,w,h,scene,first,last,tables,done){
 completed.push(first)
 if(first===pauseAt)document.hidden=true
 done?.()
 if(last){meter.push(first+1);return {bins:new Uint32Array(128)}}
}}
const room=new Darkroom(canvas,(...args)=>feedback.push(args))
Object.assign(room,{live:{hidden:true},glCanvas:{hidden:true},motion:{hidden:true},camera:cam,
  gpu:device,backend:'auto',detail:'native',metering:true,still:4096,target:60})
const flush=()=>new Promise(ok=>setImmediate(ok))
const wake=()=>{document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))}
room.update(s)
await flush()
assert.equal(completed.length,5)
assert(room.busy)
wake();await flush()
assert.equal(completed.at(-1),4095)
assert.equal(completed.length,4097)
assert.deepEqual(meter.slice(0,3),[4,16,64])
assert.equal(meter.at(-1),4096)
assert(!room.busy&&feedback.at(-1)[0]==='ready')
room.update(s);await flush();assert(document.hidden)
const size=completed.length
room.update({...s,lens:2400},true)
wake();await flush()
assert.equal(completed.length,size+1)
assert.equal(completed.at(-1),-1)
assert(!room.busy)
room.update(s);await flush();assert(document.hidden)
const locked=completed.length
room.lock();wake();await flush()
assert.equal(completed.length,locked)
console.log('4096 distinct Sobol samples, filter equivalence, visible-tab pacing, metering and superseding camera actions passed.')
