// Camera samples must be invariant under GPU writes to the same prepared
// observation followed by a device loss or a CPU probe. No roundoff allowed.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,engine,pack} from '../dist/world.js'
import {directions,points} from '../dist/sampling.js'

const scene=generate(0,8322)
scene.stop=1.4
scene.focus=.92
for(const file of ['dist/lens.wasm','dist/lens-scalar.wasm']){
 const e=engine(new WebAssembly.Module(read(file)))
 const film=(p,first)=>{e.set(p);return e.batch(48,32,0,32,first,4).slice()}
 for(const first of [2048,128,768,4092]){
   const p=pack(scene),clean=film(p,first)
   assert(clean.some(v=>v>0))
   points(p,first,16)
   const recovered=film(p,first),delta=recovered.reduce((m,v,i)=>Math.max(m,Math.abs(v-clean[i])),0)
   console.log(file,'first',first,'peak film change',delta)
   assert.equal(delta,0,'GPU point upload changed WASM film')
 }
}
// Include unaligned stripes, wrap and sparse writes. Keep the reference
// independent of any table or incremental recurrence used by the uploader.
const p=pack(scene),initial=p.slice()
for(let i=0;i<4096;i++){
 points(p,i,1)
 for(let d=0;d<5;d++){
   let expected=0
   for(let j=0;j<12;j++)if(i&(1<<j))expected^=directions[5*j+d]
   assert.equal(p[1200+5*(i%16)+d],expected)
 }
}
for(let i=0;i<32;i++)for(let n=0;n<=16;n++){
 const first=4080+i,a=initial.slice(),b=initial.slice()
 points(a,first,n)
 for(let k=0;k<n;k++)points(b,first+k,1)
 assert.deepEqual(a,b)
 assert.deepEqual(a.subarray(0,1200),initial.subarray(0,1200))
 assert.deepEqual(a.subarray(1280),initial.subarray(1280))
}
console.log('20,480 exact coordinates and 544 wrapped or sparse film uploads.')
