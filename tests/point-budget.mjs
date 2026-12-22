// Invert the lens map on both sides of the point, including the slower
// constant-density fringe. Require continuous support and the same central
// sample phase at every speed, in landscape and portrait orientations.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/lens-module.js'
import {mapleProbe} from './maple-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {motionGrid} from '../dist/gpu.js'
import {Darkroom} from '../dist/darkroom.js'
const p=new Float32Array(2224)
let peak=0,count=0
for(const output of [[1920,1080],[1118,2078],[2160,1620],[907,909]]){
 const side=Math.max(...output),shape=output.map(n=>Math.round(n*557/side))
 for(const mode of ['detail','fast'])for(const speed of [320,344,401,493,550,557]){
   for(const offset of [[0,0],[.46,-.23],[-.801,.889],[.97,-.98]]){
     p.set([.004,offset[0]*.5*output[0]/side,-offset[1]*.5*output[1]/side],1280)
     const packed=motionGrid(p,shape,output,mode,speed)
     if(speed<400)assert(Math.max(...packed)<speed*.9,'Overloaded scene still spending the normal ray budget')
     for(let j=0;j<2;j++){
       const f=p[1092+j],a=p[1094+j],center=p[1096+j],ratio=packed[j]/f
       const phase=(center+1)*(f-packed[j])*.5
       assert(Math.abs(phase-Math.round(phase))<.0001)
       assert(Math.abs(offset[j]-center)<.082,'Lost off-axis pocket')
       assert(f<=shape[j]&&f>=speed*shape[j]/557-1)
       assert(ratio>.61&&ratio<.9)
       let last=-2
       for(let i=0;i<=output[j];i++){
         const q=2*i/output[j]-1,d=q-center,l=1-Math.sign(d)*center
         const s=Math.max(0,Math.abs(d)/l-.25),m=Math.min(.28/a,s)
         const density=1-2*a*m
         assert(density>=.43999&&density<=1)
         const r=q+center*(ratio-1)-Math.sign(d)*l*(a*m*m+.56*(s-m))
         assert(r>last);last=r
         const y=r-center*ratio
         const tail=Math.max(0,Math.abs(y)/l-.25)
         const linear=Math.max(0,tail-.2016/a),interior=tail-linear
         const span=2*interior/(1+Math.sqrt(1-4*a*interior))
         const back=r+center*(1-ratio)+Math.sign(y)*l*(a*span*span+linear*(.56/.44))
         peak=Math.max(peak,Math.abs(back-q)*output[j]/2)
         if(!i||i===output[j])assert(Math.abs(Math.abs(r)-ratio)<1.e-6)
         if(!s)assert.equal(density,1)
         count++
       }
     }
     assert.deepEqual(motionGrid(p,output,output,'native',speed),output)
     assert(p.subarray(1092,1098).every(x=>!x))
   }
 }
}
console.log('Dual projection',count,'addresses, worst reprojection',peak,'pixels')
assert(peak<1e-5)
const test=Object.assign(new Darkroom({getContext:()=>({})},()=>{}),{
  detail:'detail',target:60,reconstruct:true,displaySide:1920,detailFloor:922,
  floor:557,gpuSpeed:557,relief:true
})
let time=1
for(let i=0;i<115;i++){
 const ms=3+34*(test.gpuSpeed/557)**2
 test.adjust(test.gpuSpeed,ms,true,{now:time+=Math.max(1000/60,ms),latency:ms*1.48})
}
console.log('Overload response',test.gpuSpeed)
assert(test.gpuSpeed<385&&test.gpuSpeed>=320)

// Model visibility must be tested at the smallest pixel in the grid.
// A field between the central and peripheral diffraction limits used to
// drop the entire molecular or nuclear model, even at the tracked point.
for(const kind of ['lens','lens-scalar']){
 const eye=engine(new WebAssembly.Module(readFileSync('dist/'+kind+'.wasm')))
 const maple=mapleProbe(eye,readFileSync('dist/type.bin'))
 for(const [nm,offset] of [[64,4],[.031,14]]){
   const {scene,city}=maple(nm*1e-9)
   const {params}=sceneFrame(scene,{aspect:16/9,side:1920,city,quick:true})
   params[1033]=1
   const grid=motionGrid(params,[557,313],[1920,1080],'detail',320)
   const axes=params.slice(1092,1094)
   eye.set(params)
   const expected=eye.prepare(false,...axes).model
   assert(expected[offset]>0,'Reference model missing')
   const actual=eye.prepare(false,...grid).model
   console.log(kind,nm+' nm',...axes,'→',...grid,'model words',actual.length,expected.length)
   assert.equal(actual.length,expected.length,'Central detail culled by the peripheral budget')
   assert.deepEqual(actual,expected)
 }
}
