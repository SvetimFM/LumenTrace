// Deterministic ring pressure, optional timing and privacy. For the actual
// browser's timestamp API and the five-second route see walk-benchmark.py.
import assert from 'node:assert/strict'
import {gpuTiming} from '../dist/gpu-timing.js'
import {gpuStats,reportFor,profile3070} from '../dist/walk-test.js'
import {readFileSync} from 'node:fs'
import {street,attach} from '../dist/streets.js'
import {History} from '../dist/temporal.js'
import {pack} from '../dist/world.js'

globalThis.GPUBufferUsage={QUERY_RESOLVE:1,COPY_SRC:2,COPY_DST:4,MAP_READ:8}
globalThis.GPUMapMode={READ:1}
assert.equal(gpuTiming({features:new Set()}),null)
let live=0,origin=2n**61n
function resource(){
 live++
 return {destroy(){live--}}
}
const adapter={features:new Set(['timestamp-query']),
 createQuerySet({count,type}){assert.equal(count,4);assert.equal(type,'timestamp');return resource()},
 createBuffer({size}){
   assert.equal(size,32)
   return {...resource(),async mapAsync(){},unmap(){},getMappedRange(){return this.data}}
 }
}
const timer=gpuTiming(adapter)
for(let i=0;i<4;i++){
 const t=timer.reserve()
 assert.equal(t.trace.beginningOfPassWriteIndex,0)
 assert.equal(t.display.endOfPassWriteIndex,3)
 t.resolve({
   resolveQuerySet(q,first,n,b,offset){
     assert.equal(q,t.trace.querySet)
     assert.deepEqual([first,n,offset],[0,4,0])
     b.data=new BigUint64Array([origin,origin+1234567n,origin+2000000n,origin+BigInt(i+4)*1000000n]).buffer
   },
   copyBufferToBuffer(a,from,b,to,bytes){
     assert.deepEqual([from,to,bytes],[0,0,32])
     b.data=a.data
   }
 })
 t.read(100+i*20)
}
assert.equal(timer.reserve(),null)
const result=await timer.finish()
assert.equal(live,0)
assert.equal(result.readings.length,4);assert.equal(result.skipped,1)
assert.equal(result.readings[0].traceMs,1.234567)
assert.equal(gpuStats(result,0,99),null)
const gpu=gpuStats(result,120,160)
assert.equal(gpu.samples,3)
assert.equal(gpu.traceThroughDisplay.medianMs,6)
assert.equal(gpu.traceThroughDisplay.p95Ms,7)
// Apple GPUs begin the vertex stage of the display pass before the trace
// has ended. That is a valid frame. A clock that runs backwards is not.
async function stamped(...ticks){
 const timer=gpuTiming(adapter),t=timer.reserve()
 t.resolve({resolveQuerySet(q,first,n,b){b.data=new BigUint64Array(ticks.map(v=>origin+v)).buffer},copyBufferToBuffer(a,from,b){b.data=a.data}})
 t.read(1)
 const {readings,skipped}=await timer.finish()
 return [readings.map(r=>[r.traceMs,r.frameMs]),skipped]
}
assert.deepEqual(await stamped(0n,8000000n,3000000n,9000000n),[[[8,9]],0])
assert.deepEqual(await stamped(5000000n,1000000n,6000000n,9000000n),[[],1])
assert.deepEqual(await stamped(0n,8000000n,3000000n,7000000n),[[],1])
attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
const s=street('tokyo','Tokyo','2026-06-14',19.5)
const device={label:'WebGPU',name:'llvmpipe',memory:()=>({totalBytes:512})}
const frames=[120,140,160].map(now=>({now,w:960,h:540,size:[1920,1080]}))
const run=scene=>reportFor(profile3070,device,scene,frames,result,'https://example.org/streets.html')
const report=run(s)
assert.equal(report.adapter.classification,'software')
assert.equal(report.memory.webgpuPersistent.totalBytes,512)
assert.equal(report.fps,50)
const mixed=reportFor(profile3070,null,s,frames.map((q,i)=>({...q,w:17,h:9,checker:i!==1})),null)
assert.deepEqual(mixed.frames.map(row=>row[mixed.columns.indexOf('cameraSamples')]),[77,153,77])
assert.equal(mixed.checkerFrames,2)
assert.equal(report.checkerFrames,0)
assert.equal(report.frames[0][report.columns.indexOf('cameraSamples')],960*540)
assert.equal(report.gpu.samples,3)
assert.match(report.replay,/city=tokyo/)
assert.equal(run({...s,privatePin:true}).replay,null)
const state=pack(s),history=new History()
state[1084]=1
assert.equal(history.write(state,s,64,48,device,0),false)
assert.equal(history.write(state,s,64,48,device,16),true)
// The light in a street does not know which bed is drawn in detail. A view
// through an optic of its own, close to one bed, does.
state[1090]=2
assert.equal(history.write(state,s,64,48,device,32),true)
state[1091]=456
assert.equal(history.write(state,s,64,48,device,48),true)
const close={...s,optic:'macro'},lens=new History()
assert.deepEqual([0,16].map(now=>lens.write(state,close,64,48,device,now)),[false,true])
state[1090]=3
assert.equal(lens.write(state,close,64,48,device,32),false)
state[1091]=457
assert.equal(lens.write(state,close,64,48,device,48),false)
// A paused manipulation can change what casts a shadow while leaving
// camera, time, district ID and number of plant instances untouched.
s.plantings={51:{seed:51,blooms:{points:new Float32Array([.1,.2,.3])}}}
assert.equal(history.write(state,s,64,48,device,64),false)
assert.equal(history.write(state,structuredClone(s),64,48,device,80),true)
s.plantings[51].blooms.points[0]+=.005
assert.equal(history.write(state,s,64,48,device,96),false)
assert.equal(history.write(state,s,64,48,device,112),true)
s.wind=(s.wind||0)+1;state[7]=s.wind
assert.equal(history.write(state,s,64,48,device,128),false)
// A changed past affects motion and shadows even at a fixed instant.
// Include the case where the same event array is edited in place.
for(const patch of [
  {walker:[2,1,3]},
  {forces:{initial:[1,1,1],events:[[42,3,1]]}},
  {surround:{ground:{journal:{initial:{rain:0},events:[{time:1,changes:{rain:1}}]}}}},
  {paneSite:{journal:{initial:{neon:0},events:[{time:.25,changes:{neon:1}}]}}},
]){
 Object.assign(s,patch)
 assert.equal(history.write(state,s,64,48,device,144),false,Object.keys(patch)[0])
 assert.equal(history.write(state,structuredClone(s),64,48,device,160),true)
}
s.forces.events[0][2]=2
assert.equal(history.write(state,s,64,48,device,176),false)
console.log('GPU clock precision, pressure, resource cleanup, private pin redaction and hierarchy invalidation passed.')
