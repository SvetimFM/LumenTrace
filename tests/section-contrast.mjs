// Compare the drawings with v26's article views at the original 640 × 380 gate, seed,
// detector, 4 samples and lens shift. The current material is registered
// to the parent, so its grain direction and phase need not match v26.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readSlide,travelScale} from '../dist/matter.js'
import {fieldOf,landmark} from '../dist/matter-depth.js'
import {slideFixture} from './slide-fixture.mjs'

const w=640,h=380
const m=readSlide('https://localhost/drop.html?slide=6&seed=8322&view=model')
const expose=slideFixture(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const reference={
 nano:[76.22,14.692,18.541,17.595],
 molecule:[47.78,18.412,24.740,31.097]
}
function moments(pixels){
 const y=Float64Array.from({length:w*h},(_,i)=>
   .2126*pixels[i*4]+.7152*pixels[i*4+1]+.0722*pixels[i*4+2])
 const result=[y.reduce((a,b)=>a+b)/y.length]
 for(const k of [2,4,8]){
   const W=w/k,H=Math.floor(h/k),row=new Float64Array(W)
   let dx=0,dy=0
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     let g=0
     for(let a=0;a<k;a++)for(let b=0;b<k;b++)g+=y[(j*k+a)*w+i*k+b]
     g/=k*k
     if(j)dy+=(row[i]-g)**2
     if(i)dx+=(row[i-1]-g)**2
     row[i]=g
   }
   result.push(Math.sqrt(dx/(H*(W-1))+dy/(W*(H-1))))
 }
 return result
}
const errors=[]
for(const [key,floor] of Object.entries(reference)){
 travelScale(m,Math.log2(fieldOf(m)/landmark(m,key)))
 const {pixels}=await expose({snapshot:m,w,h,quality:3})
 if(process.argv[2])writeFileSync(process.argv[2]+'/'+key+'.rgba',pixels)
 const values=moments(pixels)
 console.log(key,values.map(v=>v.toFixed(3)))
 for(let i=0;i<floor.length;i++){
   const r=values[i]/floor[i]
   // Allow rounding and phase changes. A brighter backing must not
   // obscure the bonds or make a contrast increase look like new detail.
   if(!Number.isFinite(r)||(i?r<.97||r>1.4:Math.abs(r-1)>.15))errors.push([key,i,r])
 }
}
assert.deepEqual(errors,[])
