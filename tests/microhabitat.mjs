import {legacySlide} from './slide-fixture.mjs'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {slideFixture} from './slide-fixture.mjs'
import {samples,layers,slideParams,move} from '../dist/matter.js'
const module=new WebAssembly.Module(read(process.env.LUMEN_MICRO_WASM||'dist/lens.wasm'))
const expose=slideFixture(module)
const pick=(type,t,theme)=>legacySlide({type,seed:7707,objects:[]},[-4,1,.03,.065,-.08,t,0,0,1,theme])
for(const [type,t,theme,mode] of [[6,9,123,6],[6,4,0,4],[7,38,0,5],[7,32,0,7],[9,34,0,6],[7,31,0,0],[10,15,0,1]]){
 const m=pick(type,t,theme)
 assert.equal(m.mode,mode)
 assert.equal(m.angle,270)
}
assert.equal(legacySlide({type:0,seed:10,liquid:1.333},[-1,2,0,0,1,-1,0,1,0]).mode,4)
assert.equal(legacySlide({type:0,seed:10,liquid:1.48},[-1,2,0,0,1,-1,0,1,0]).mode,3)
async function render(m){
 const {pixels,backend,spp}=await expose({w:112,h:72,snapshot:m,data:slideParams(m),quality:1})
 assert.equal(backend,'Path tracing')
 assert.equal(spp,1)
 const output=pixels.filter((x,i)=>i%4!==3)
 assert(output.some(x=>x>.66*255)&&output.some(x=>x<.3*255),samples[m.mode]+' lacks contrast')
 return output
}
let prev
for(let mode=0;mode<samples.length;mode++){
 const m={...pick(7,31),mode},first=await render(m)
 assert.notDeepEqual(first,prev)
 prev=first
 m.time=4.25
 const changed=await render(m)
 if([3,4,6].includes(mode))assert.notDeepEqual(first,changed)
 else assert.deepEqual(first,changed)
 assert.deepEqual(changed,await render(structuredClone(m)))
 m.angle=83
 assert.notDeepEqual(changed,await render(m))
 if(mode===8)continue // Wing zoom is bounded by the specimen chart.
 move(m,4096,.31,.19)
 assert.equal(m.z,4096)
 assert.notDeepEqual(changed,await render(m))
 const old=layers(m)
 move(m,0,0,0,.13,-.05)
 assert.notDeepEqual(old,layers(m))
 move(m,0,0,0,-.13,.05)
 assert.deepEqual(old,layers(m))
}
console.log('Microscope passed nine relief models, three animated states, material selection, 4096-octave zoom, pan, relighting and replay.')
