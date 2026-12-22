// Compare two compatible compiled lenses using a fixed water packet.
// Reference = finer rays through the unfiltered surface, averaged in linear
// light. No temporal reconstruction or tone mapping. Do not increase the
// mean bias by >.001 or RMS error by >1%. Quality exposures must be exact.
// node tests/reference/water-footprint.mjs <old/dist> dist
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../../dist/lens-module.js'
import {sceneFrame} from '../../dist/scene-frame.js'
import {waterSetup} from '../water-fixture.mjs'
const w=128,h=72,s=4
const {scene,city}=waterSetup('marine')
const kits=process.argv.slice(2).map(root=>engine(new WebAssembly.Module(readFileSync(root+'/lens.wasm'))))
assert.equal(kits.length,2)
for(const wind of [.08,.68,1.4]){
 const rows=kits.map(()=>({samples:0,bright:0,bias:0,mae:0,rms:0}))
 for(const t of [5,30,75]){
   const {geometry,dynamic,params}=sceneFrame({...scene,wind,time:2.16+t/24},{
     aspect:w/h,side:1920,city,instant:true,quick:true,bounces:10
   })
   for(const e of kits){e.upload(geometry,dynamic);e.set(params)}
   function shot(lens,k=1,q=0){
     const pixels=new Float32Array(3*w*h*k*k)
     for(let y=0;y<h*k;y+=32){
       const lines=Math.min(h*k-y,32)
       lens.render(w*k,h*k,y,lines,0,q)
       pixels.set(lens.pixels.subarray(0,lines*w*k*3),y*w*k*3)
     }
     return pixels
   }
   const fine=shot(kits[0],s)
   assert.deepEqual(shot(kits[0],1,1),shot(kits[1],1,1),'Exposure changed')
   const coarse=kits.map(e=>shot(e))
   // Lower half of the gate contains only open water.
   for(let y=h/2;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++){
     let reference=0
     for(let i=0;i<s;i++)for(let j=0;j<s;j++)
       reference+=fine[((s*y+i)*w*s+s*x+j)*3+c]/s**2
     for(let m=0;m<kits.length;m++){
       const v=coarse[m][(y*w+x)*3+c],r=rows[m]
       const delta=v-reference
       r.samples++
       r.bright+=+(v>1)
       r.bias+=delta
       r.mae+=Math.abs(delta)
       r.rms+=delta*delta
     }
   }
 }
 for(const r of rows){
   for(const key of ['bias','mae','rms'])r[key]/=r.samples
   r.rms=Math.sqrt(r.rms)
 }
 console.log(wind,rows)
 const [a,b]=rows
 assert(Math.abs(b.bias)<Math.abs(a.bias)+.001,'Exposure drift')
 assert(b.rms<a.rms*1.01,'Spatial reconstruction error')
}
