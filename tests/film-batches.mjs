// Check the new film ABI below the display transform. In particular a
// progressive batch must resume identical paths after a strip is cancelled.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {specimenScene} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'

const w=36,h=22,size=w*h*3
const m=readSlide('https://example.test/drop.html?slide=4&seed=913')
const runs=[]
for(const file of ['lens.wasm','lens-scalar.wasm']){
 const module=new WebAssembly.Module(read('dist/'+file))
 const lens=engine(module)
 const {geometry,params}=sceneFrame(specimenScene(m),{aspect:w/h,bounces:4})
 lens.upload(geometry);lens.set(params)
 function capture(first,count,y=0,rows=h){
   const pixels=lens.batch(w,h,y,rows,first,count).slice()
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
 const samples=Array.from({length:4},(_,i)=>capture(i,1))
 assert.deepEqual(Float32Array.from(mean,(_,j)=>samples.reduce((v,p)=>Math.fround(v+p[j]),0)/4),mean)
 runs.push(whole)
}
assert.deepEqual(...runs)
console.log('Incremental linear radiance, strip replay, per-sample mean and scalar/SIMD parity passed.')
