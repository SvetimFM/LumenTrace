// Check the new film ABI below the display transform. In particular a
// progressive batch must resume identical paths after a strip is cancelled.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {readSlide,slideParams} from '../dist/matter.js'

const w=36,h=22,size=w*h*3
const m=readSlide('https://example.test/drop.html?slide=4&seed=913')
const runs=[]
for(const file of ['lens.wasm','lens-scalar.wasm']){
 const module=new WebAssembly.Module(read('dist/'+file))
 const api=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
 assert(!('microscopic' in api))
 new Float32Array(api.memory.buffer,api.input(),26).set(slideParams(m))
 const rows=api.microPrepare(w,h,m.seed)
 assert(rows>h)
 api.microBuild(0,rows)
 const raw=new Float32Array(api.memory.buffer,api.output(),size)
 function capture(first,count,y=0,rows=h){
   api.microFilm(y,rows,first,count,4)
   const pixels=raw.slice(0,w*rows*3)
   assert(pixels.every(v=>Number.isFinite(v)&&v>=0))
   assert(pixels.some(v=>v>0))
   return pixels
 }
 const a=capture(8,4),b=capture(12,4)
 const whole=capture(8,8),split=new Float32Array(size)
 assert.notDeepEqual(a,b)
 assert(whole.every((v,j)=>Math.abs(v-a[j]-b[j])<2e-6*Math.max(1,v)))
 split.set(capture(8,8,9,h-9),9*w*3)
 split.set(capture(8,8,0,9))
 assert.deepEqual(split,whole)
 assert.deepEqual(capture(8,4),a)
 const mean=capture(0,4).map(x=>x/4)
 api.microTrace(0,h,4,4)
 assert.deepEqual(raw,mean)
 runs.push(whole)
}
assert.deepEqual(...runs)
console.log('Incremental linear radiance, strip replay, original mean ABI and scalar/SIMD parity passed.')
