// The top half of a tall plate and the entire square plate address
// exactly the same sample positions, pupil, model, seed and pixel pitch.
// Only lens shift, sensor extent and total field differ. A power of two
// keeps the phases aligned. Allow 2e-5 MAE for float32 re-association and
// 0.002 on any 8x8 region, without histogram matching or border removal.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
const engineName=process.env.KERNEL||'lens'
const lens=engine(new WebAssembly.Module(read('dist/'+engineName+'.wasm')))
const w=96,n=2
const widths=[240,33,17,9,2.4,1.3,.8,.5,.31,.11,.014,.009,.005,.001,.00055,.00023,.000088,.00004,.000013,.000006,.000003,.000002,.0000013,.00000065]
const worst=widths.map(nm=>({nm,mae:0,peak:0}))
const errors=[]
for(const material of [0,1,2,3,4,5]){
 const m=readSlide('https://example.test/?slide=2&seed=8322&material='+material+'&scale=atom')
 function frame(nm,factor){
   m.deep.nm=nm*factor
   m.deep.x=0
   m.deep.y=factor===1?0:.25
   const f=sceneFrame(specimenScene(m),{aspect:1/factor})
   assert.equal(f.params[1281],-m.deep.x)
   assert.equal(f.params[1282],m.deep.y)
   lens.upload(f.geometry,f.dynamic)
   lens.set(f.params)
   const rgb=lens.batch(w,w*factor,0,w,0,n).slice()
   assert.equal(rgb.length,w*w*3)
   return rgb
 }
 for(const value of worst){
   const {nm}=value,a=frame(nm,1),b=frame(nm,2)
   let mean=0
   const blocks=new Float64Array(w*w/64)
   for(let i=0;i<a.length;i++){
     const delta=Math.abs(a[i]-b[i])/n
     const index=i/3|0
     mean+=delta
     blocks[(index%w>>3)+(index/w>>3)*w/8]+=delta/(3*64)
   }
   const mae=mean/a.length,peak=Math.max(...blocks)
   value.mae=Math.max(value.mae,mae)
   value.peak=Math.max(value.peak,peak)
   if(!(mae<.00002&&peak<.002))errors.push({material,nm,mae,peak})
 }
}
console.table(worst)
console.log(engineName,errors.length,'failures over',worst.length*6,'matched sections')
assert.equal(errors.length,0)
