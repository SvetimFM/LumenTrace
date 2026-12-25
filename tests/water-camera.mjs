// The camera and the water under it. It stays in the air: 30 cm above the surface is the
// lowest that dist/walk.js allows, and a path of light begins in air. From there on the
// surface is found where dist/water.js says that it is, and what lies under it loses
// light with its depth, as much as the measured waters of its kind take (dist/waters.js).
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {waterSetup} from './water-fixture.mjs'
import {waterAt} from '../dist/water.js'
import {waterAt as kindOf} from '../dist/waters.js'
import {heightAt} from '../dist/ground.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {engine,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'

const LOWEST=.3
assert(readFileSync(new URL('../dist/walk.js',import.meta.url),'utf8').includes('Math.max(base+.3,next)'),'the lowest eye is another one now')
// Nowhere on the water is the ground, from which that height counts, below a crest.
let places=0,crest=0
for(const key of ['venice','seattle']){
 const g=attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key,'2026-06-14',15);s.waves=1
 for(let i=0;i<4000;i++){
   const x=(i*.754877666%1-.5)*500,z=(i*.569840291%1-.5)*500,q=waterAt(s,x,z)
   if(!q)continue
   places++;crest=Math.max(crest,q.height-heightAt(s.ground,x,z,0))
 }
}
console.log({places,crest})
assert(places>400&&crest<LOWEST-.05,`a crest is ${crest.toFixed(2)} m above the ground that the camera counts from`)

const side=8,count=32
// The pond of the fixture is 24 m wide. The colour that returns least is lost first.
const {rgb,clear}=kindOf('lake',{lat:47,lon:-122},24),loss=rgb.map(c=>2.4/clear*Math.min(8,Math.max(...rgb)/c))
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync(new URL('../dist/'+name+'.wasm',import.meta.url))))
 let missing=0,worst=0,samples=0,attenuation=0,angle=0
 for(const basin of ['basin','marine']){
   const {scene,city}=waterSetup(basin)
   const base={...scene,shutter:0,distance:0,optic:0,focus:2,lens:2000,stop:512,
     yaw:0,pitch:Math.PI/2,objects:[],people:0,traffic:0,wildlife:0,weather:0,rain:0,ripples:[]}
   const install=s=>{
     const f=sceneFrame(s,{city,side,aspect:1,bounces:2})
     lens.upload(f.geometry,f.dynamic)
     lens.set(f.params)
     return f.params
   }
   for(const waves of [0,1])for(let i=0;i<9;i++){
     const s={...base,waves,time:.42+.371*i}
     const x=.49*Math.cos(i),z=.57*Math.sin(i),q=waterAt(s,x,z)
     for(const height of [.05,LOWEST,1,1.62,9]){
       install({...s,target:[x,q.height+height,z]})
       const hit=lens.pick(4,4,8,8,true)
       samples++
       if(hit[5]!==4){missing++;continue}
       worst=Math.max(worst,Math.abs(hit[1]-height)/Math.max(1,height))
       angle=Math.max(angle,1-Math.abs(q.normal.reduce((u,v,k)=>u+hit[6+k]*v,0)))
     }
   }
   // A lamp under still water, seen straight from above. 2 % stay at the surface.
   if(basin==='basin')for(const depth of [.31,.8,1.57]){
     const s={...base,waves:0},{height}=waterAt(s,0,0)
     const a=install({...s,target:[0,height+1,0],objects:[object(0,height-depth-.17,0,.17,1,'Porcelain',0)]})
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
       const expected=.98*[.73,.78,.87][j]*Math.exp(-depth*loss[j])
       if(process.env.SHOW)console.log(name,depth,j,expected,on[j]-off[j])
       attenuation=Math.max(attenuation,Math.abs(expected-(on[j]-off[j])))
     }
   }
 }
 console.log(name,{samples,missing,worst,angle,attenuation})
 assert.equal(missing,0,'the ray went through the surface')
 assert(worst<.000003&&angle<.001,'the rays use another surface than dist/water.js')
 assert(attenuation<.01,'water has to take light away from what lies in it')
}
