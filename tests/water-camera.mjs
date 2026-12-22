// The refractive interface exists on both sides of the camera. A lamp
// inside the water loses light along its entire ray, even when no ray has
// entered from above. Use the measured differential to remove fill light.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {waterSetup} from './water-fixture.mjs'
import {waterAt} from '../dist/water.js'
import {engine,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'

const side=8,count=32
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 let missing=0,worst=0,samples=0,attenuation=0,angle=0
 for(const basin of ['basin','marine']){
   const {scene,city}=waterSetup(basin)
   const base={...scene,shutter:0,distance:0,optic:0,focus:2,lens:2000,stop:512,
     yaw:0,objects:[],people:0,traffic:0,wildlife:0,weather:0,rain:0,ripples:[]}
   const install=(s,bounces=0)=>{
     const f=sceneFrame(s,{city,side,aspect:1,bounces})
     lens.upload(f.geometry,f.dynamic)
     lens.set(f.params)
     return f.params
   }
   for(const waves of [0,1])for(let i=0;i<9;i++){
     const s={...base,waves,time:.42+.371*i}
     const x=.49*Math.cos(i),z=.57*Math.sin(i),q=waterAt(s,x,z)
     for(const depth of [-1,-.015,-.00005,.00005,.015,1]){
       install({...s,target:[x,q.height-depth,z],pitch:-Math.sign(depth)*Math.PI/2})
       const hit=lens.pick(4,4,8,8,true)
       samples++
       if(hit[5]!==4){missing++;continue}
       worst=Math.max(worst,Math.abs(hit[1]-Math.abs(depth)))
       angle=Math.max(angle,1-Math.abs(q.normal.reduce((u,v,k)=>u+hit[6+k]*v,0)))
     }
   }
   for(const distance of [.31,1.57,3.9]){
     const lamp=object(0,-1,distance+.17,.17,1,'Porcelain',0)
     const a=install({...base,waves:0,target:[0,-1,0],pitch:0,objects:[lamp]})
     function measure(power){
       a[53]=0
       a[67]=power
       lens.set(a)
       const result=[0,0,0]
       lens.batch(side,side,0,side,0,count).forEach((v,i)=>result[i%3]+=v/(count*side*side))
       return result
     }
     const off=measure(0),on=measure(1)
     for(let j=0;j<3;j++){
       const expected=[.73,.78,.87][j]*Math.exp(-distance*[.50,.24,.18][j])
       attenuation=Math.max(attenuation,Math.abs(expected-(on[j]-off[j])))
     }
   }
 }
 console.log(name,{samples,missing,worst,angle,attenuation})
 assert(attenuation<.004,'The camera must inherit extinction from the local water')
 assert.equal(missing,0,'Dropped free surface during a crossing')
 assert(worst<.000002&&angle<.001,'Refraction used a different free surface')
}
