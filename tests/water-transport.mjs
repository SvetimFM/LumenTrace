// Isolate the radiance of a submerged emitter. A flat, stationary basin
// has an analytic solution. Hold the emitter in the world and change only
// its exitance. No explicit lamp slot or artificial fill can pass the test.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {engine,object} from '../dist/world.js'
import {attach,buildCity,street} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {propFloor} from '../dist/stage.js'
import {waterAt} from '../dist/waters.js'
const patch=[-12,-12,12,-12,12,12,-12,12]
attach('cistern',{lat:47,lon:-122,roads:[],buildings:[],green:[['grass',patch]],water:[['lake',patch]]})
// A lake takes most of the colours that it does not show. Contrast is lost to a
// tenth over its clarity.
const {rgb,clear}=waterAt('lake',{lat:47,lon:-122},24)
const base={...street('cistern','Basin','2026-06-14',13,0,false),target:[0,1.004,0],
 distance:0,pitch:Math.PI/2,yaw:0,optic:0,lens:2000,stop:512,focus:2,shutter:0,
 time:.73,people:0,traffic:0,wildlife:0,seed:8322,weather:0,wind:0,waves:0,rain:0}
const city=buildCity(base)
const side=8,count=512
const emitter=(depth,z=0)=>object(0,.004-depth-.17,z,.17,1,'Porcelain',0)
const tilt=Math.PI/4,ct=Math.sqrt(1-(Math.sin(tilt)/1.333)**2)
const refractedZ=1+1.6*Math.sin(tilt)/1.333/ct
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 function measure(lamp,bounces,extra={},closer=[]){
   const eyes={...base,...extra,objects:[lamp,...closer],bounces}
   const f=sceneFrame(eyes,{city,side,aspect:1,bounces})
   lens.upload(f.geometry,f.dynamic)
   const shot=energy=>{
     f.params[53]=0
     f.params[67]=energy
     lens.set(f.params)
     return Float64Array.from(lens.batch(side,side,0,side,0,count))
   }
   const left=shot(0),right=shot(1)
   const c=[0,0,0]
   right.forEach((v,i)=>c[i%3]+=(v-left[i])/(count*side*side))
   return c
 }
 const near=measure(emitter(.20),1),far=measure(emitter(1.60),1)
 const stopped=measure(emitter(.2),0)
 const slant=measure(emitter(1.6,refractedZ),1,{pitch:tilt})
 const straight=measure(emitter(1.6,2.6),1,{pitch:tilt})
 const blocked=measure(emitter(1.6),2,{},[emitter(.24)])
 const ripple=measure(emitter(.2),1,{waves:1,wind:.42})
 console.log(name,{near,far,stopped,slant,straight,blocked,ripple})
 const color=[.73,.78,.87],sigma=rgb.map(c=>2.4/clear*Math.max(...rgb)/c)
 for(let k=0;k<3;k++){
   const predicted=depth=>color[k]*(1-((1.333-1)/(1.333+1))**2)*Math.exp(-.0025-depth*sigma[k])
   const err=Math.abs(near[k]-predicted(.20))
   assert(err<.012,'Missing or biased transmitted radiance at .2 m '+err)
   assert(Math.abs(far[k]-predicted(1.6))<.012,'Missing depth-dependent spectral attenuation')
   assert(Math.abs(slant[k]-predicted(1.6/ct))<.021,'A refracted ray missed the submerged source')
   assert(straight[k]===0&&stopped[k]===0&&Math.abs(blocked[k])<.0001)
   assert(Math.abs(ripple[k]-near[k])<.014)
 }
 const o=emitter(1.6)
 assert(propFloor(base,o)<o.y,'Editor still clamps underwater edits to the surface')
 assert(propFloor(base,{...o,x:15})>0,'Dry land lost its floor')
}
