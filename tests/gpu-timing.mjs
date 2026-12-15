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
attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
const s=street('tokyo','Tokyo','2026-06-14',19.5)
const device={label:'WebGPU',name:'llvmpipe',memory:()=>({totalBytes:512})}
const frames=[120,140,160].map(now=>({now,w:960,h:540,size:[1920,1080]}))
const run=scene=>reportFor(profile3070,device,scene,frames,result,'https://example.org/streets.html')
const report=run(s)
assert.equal(report.adapter.classification,'software')
assert.equal(report.memory.webgpuPersistent.totalBytes,512)
assert.equal(report.fps,50)
assert.equal(report.gpu.samples,3)
assert.match(report.replay,/city=tokyo/)
assert.equal(run({...s,privatePin:true}).replay,null)
const state=pack(s),history=new History()
state[1084]=1
assert.equal(history.write(state,s,64,48,device,0),false)
assert.equal(history.write(state,s,64,48,device,16),true)
state[1090]=2
assert.equal(history.write(state,s,64,48,device,32),false)
state[1091]=456
assert.equal(history.write(state,s,64,48,device,48),false)
console.log('GPU clock precision, pressure, resource cleanup, private pin redaction and hierarchy invalidation passed.')
