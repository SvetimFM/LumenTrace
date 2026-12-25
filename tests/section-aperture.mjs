// One place, two films, the same pixel pitch. A shift by a power of two
// keeps the phases aligned. Allow 2e-5 MAE for float32 re-association and
// 0.002 on any 8x8 region, without histogram matching or border removal.
// The drawing knows only the pitch: compare the top half of a tall plate
// with a square one of half the field. A probe is chosen by the width of
// the field, and its energy and resolution follow: there the square plate
// meets the wide one that has the same long edge and half of its height.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'
import {specimenScene,travelScale} from '../dist/specimen.js'
import {fieldOf} from '../dist/matter-depth.js'
const engineName=process.env.KERNEL||'lens'
const lens=engine(new WebAssembly.Module(read('dist/'+engineName+'.wasm')))
const w=96,n=2
const widths=[240,33,17,9,2.4,1.3,.8,.5,.31,.11,.014,.009,.005,.001,.00055,.00023,.000088,.00004,.000013,.000006,.000003,.000002,.0000013,.00000065]
const errors=[]
for(const view of ['model','probe']){
 const worst=(view==='probe'?[23000,7000,1500,...widths,5e-10]:widths).map(nm=>({nm,mae:0,peak:0}))
 for(const material of [0,1,2,3,4,5]){
   function frame(nm,height,shift){
     const m=readSlide('https://example.test/?slide=2&seed=8322&material='+material+'&view='+view)
     // Drag with the function of the interface. It moves the slide and
     // the section under it by the same distance.
     travelScale(m,Math.log2(fieldOf(m,w,w)/nm),0,0,0,0,w,w)
     travelScale(m,0,0,0,0,-shift,w,w)
     const f=sceneFrame(specimenScene(m),{aspect:w/height})
     assert.equal(f.params[1281],-m.deep.x)
     assert.equal(f.params[1282],m.deep.y)
     assert.equal(!!f.params[1372],view==='probe')
     lens.upload(f.geometry,f.dynamic)
     lens.set(f.params)
     const rgb=lens.batch(w,height,0,Math.min(w,height),0,n).slice()
     assert.equal(rgb.length,w*Math.min(w,height)*3)
     return rgb
   }
   for(const value of worst){
     const {nm}=value
     const a=frame(nm,w,0),b=view==='probe'?frame(nm,w/2,-.25):frame(nm*2,2*w,.25)
     const size=Math.min(a.length,b.length)
     let mean=0
     const blocks=new Float64Array(size/192)
     for(let i=0;i<size;i++){
       const delta=Math.abs(a[i]-b[i])/n
       const index=i/3|0
       mean+=delta
       blocks[(index%w>>3)+(index/w>>3)*w/8]+=delta/(3*64)
     }
     const mae=mean/size,peak=Math.max(...blocks)
     value.mae=Math.max(value.mae,mae)
     value.peak=Math.max(value.peak,peak)
     if(!(mae<.00002&&peak<.002))errors.push({view,material,nm,mae,peak})
   }
 }
 console.table(worst)
 console.log(engineName,view,errors.length,'failures over',worst.length*6,'matched sections')
}
assert.equal(errors.length,0)
