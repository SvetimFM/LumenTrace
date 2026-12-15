// Ensure drag → settle → shutter changes sampling work, never the specimen
// or its optical model. Run against both shipped implementations.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {readSlide,samples,slideParams,move} from '../dist/matter.js'
import {microscopeRenderer} from '../dist/micro-pass.js'

for(const file of ['lens.wasm','lens-scalar.wasm']){
 const module=new WebAssembly.Module(read('dist/'+file))
 const expose=microscopeRenderer(module)
 for(let i=0;i<=samples.length;i++){
   const snapshot=readSlide('https://localhost/drop.html?slide='+Math.min(i,8))
   if(i===8||i===9){
     move(snapshot,8)
     Object.assign(snapshot,{na:.45,offset:15,pupal:i===9})
   }
   const task={snapshot,data:slideParams(snapshot),w:75,h:48}
   const motion=await expose({...task,quality:1})
   const steps=[]
   const final=await expose({...task,quality:2},undefined,null,frame=>steps.push(frame))
   assert.deepEqual(steps.map(f=>f.spp),[1,2])
   assert.deepEqual(steps[0].pixels,motion.pixels)
   assert.notDeepEqual(steps[0].pixels,steps[1].pixels)
   assert.equal(final.spp,4)
   const shot=await expose({...task,quality:3})
   assert.deepEqual(final,shot)
   const enlarged=[]
   const settled=await expose({...task,quality:2,coarse:[36,24]},undefined,null,frame=>enlarged.push(frame))
   assert.deepEqual(enlarged[0].grid,[36,24])
   assert.equal(enlarged[0].pixels.length,36*24*4)
   assert.deepEqual(enlarged.slice(1),steps)
   assert.deepEqual(settled,final)
   let valid=true
   const incomplete=await expose({...task,quality:2},()=>valid,null,()=>valid=false)
   assert.deepEqual(incomplete,{cancelled:true})
   assert.deepEqual(await expose({...task,quality:1}),motion)
 }
 console.log(file,'motion, progressive exposure, capture and cancellation agree across all slides and developmental stages.')
}
