import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {samples,layers,slideParams,surface,move} from '../dist/matter.js'
const module=new WebAssembly.Module(read(process.env.LUMEN_MICRO_WASM||'dist/lens.wasm'))
const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const input=new Float32Array(a.memory.buffer,a.input(),20),output=new Float32Array(a.memory.buffer,a.output(),112*72*3)
const pick=(type,t,theme)=>surface({type,seed:7707,objects:[]},[-4,1,.03,.065,-.08,t,0,0,1,theme])
for(const [type,t,theme,mode] of [[6,9,123,6],[6,4,0,4],[7,38,0,5],[7,32,0,7],[9,34,0,6],[7,31,0,0],[10,15,0,1]]){
 const m=pick(type,t,theme)
 assert.equal(m.mode,mode)
 assert.equal(m.angle,270)
}
assert.equal(surface({type:0,seed:10,liquid:1.333},[-1,2,0,0,1,-1,0,1,0]).mode,4)
assert.equal(surface({type:0,seed:10,liquid:1.48},[-1,2,0,0,1,-1,0,1,0]).mode,3)
function render(m){
 input.set(slideParams(m))
 a.microscopic(112,72,0,72)
 assert(output.every(x=>x>=0&&x<=1.001&&Number.isFinite(x)))
 assert(output.some(x=>x>.66)&&output.some(x=>x<.3),samples[m.mode]+' lacks contrast')
 return output.slice()
}
let prev
// Mode 8 has a separate Canvas renderer tested in tests/wing.mjs.
for(let mode=0;mode<8;mode++){
 const m={...pick(7,31),mode},first=render(m)
 assert.notDeepEqual(first,prev)
 prev=first
 m.time=4.25
 const changed=render(m)
 if([3,4,6].includes(mode))assert.notDeepEqual(first,changed)
 else assert.deepEqual(first,changed)
 assert.deepEqual(changed,render(structuredClone(m)))
 m.angle=83
 assert.notDeepEqual(changed,render(m))
 move(m,4096,.31,.19)
 assert.equal(m.z,4096)
 assert.notDeepEqual(changed,render(m))
 const old=layers(m)
 move(m,0,0,0,.13,-.05)
 assert.notDeepEqual(old,layers(m))
 move(m,0,0,0,-.13,.05)
 assert.deepEqual(old,layers(m))
}
console.log('Microscope passed eight relief models, three animated states, material selection, 4096-octave zoom, pan, relighting and replay.')
