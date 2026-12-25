// Measure the spectrum of a drawn section independently from its
// substrate. If E is the layer's wavelength response and L the unfiltered
// radiance, composition must be E(lambda)*L(lambda). Reducing E*L after
// channel multiplication is wrong in the mixed sensor bands.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {specimenScene} from '../dist/specimen.js'
import {readSlide} from '../dist/matter.js'
import {engine} from '../dist/world.js'
import {idealLens} from './ideal-fixture.mjs'
const w=80,h=48
const hash=i=>{
 i=Math.imul(i^i>>>16,0x7feb352d)
 i=Math.imul(i^i>>>15,0x846ca68b)
 return i^i>>>16
}
function smooth(a,b,n){
 const x=Math.min(1,Math.max(0,(n-a)/(b-a)))
 return x*x*(3-2*x)
}
const response=nm=>{
 const r=smooth(560,640,nm),b=1-smooth(450,540,nm)
 return [r,1-r-b,b]
}
for(const binary of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+binary+'.wasm')))
 let worst=0,count=0
 for(const mode of [1,2,4,5,8]){
   const m=readSlide('https://example.test/?slide='+mode+'&seed=8322&scale=atom&view=model')
   m.deep.nm=m.deep.entry*.205
   for(const limit of [0,4]){
     const f=sceneFrame(specimenScene(m),{bounces:limit,aspect:w/h})
     lens.upload(f.geometry,f.dynamic)
     function sample(spectral,layer){
       // An objective weights each band after the spectrum is mixed.
       // This test is about the layer, so it looks through an ideal lens.
       const p=idealLens(f.params.slice())
       p[1099]=+spectral
       // Isolate the transmitted signal without the inelastic source.
       p[1311]=0
       if(!layer)p[1327]=0
       lens.set(p)
       return lens.batch(w,h,0,h,0,1).slice()
     }
     const raw=sample(false,false),filtered=sample(false,true)
     const source=sample(true,false),film=sample(true,true)
     for(let i=0;i<w*h;i++){
       const plane=q=>q.subarray(3*i,3*i+3)
       // Skip the transfer curve's nonnegative clamp.
       if([raw,filtered,source,film].some(q=>plane(q).some(x=>x<.001)))continue
       const T=plane(raw).map((x,k)=>filtered[3*i+k]/x)
       const red=610+(hash(m.seed+i)&3)*25
       for(const lambda of [red,red-100,red-200]){
         const rgb=response(lambda)
         if(rgb.includes(1))continue
         const band=value=>rgb.reduce((s,x,j)=>s+x*value[j],0)
         const error=Math.abs(band(plane(film))-band(plane(source))*band(T))
         worst=Math.max(worst,error);count++
       }
     }
   }
 }
 console.log(binary,count,'mixed-band paths, maximum spectral error',worst)
 assert(count>10000&&worst<2e-5)
}
