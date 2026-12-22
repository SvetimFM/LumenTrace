// Search all twelve batches used for the region estimator, before
// clipping or developing. A finite, non-negative scene-linear signal
// is required on every channel, including secondary rays in the canyon.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {installedView} from './installation-fixture.mjs'
import {waterfrontView,sitePick} from './seattle.mjs'
import {selection,setField,startDetail} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
const {g,city}=waterfrontView()
const hit=await sitePick(g,city,640,360,254,174)
assert(startDetail(g,selection(hit),undefined,{x:254,y:174,w:640,h:360}))
setField(g,.012)
const errors=[]
for(const [label,shot,n] of [['canyon',installedView('canyon'),48],['wing',{scene:g,city},4]]){
 const f=sceneFrame(shot.scene,{city:shot.city,aspect:16/9})
 for(const kernel of ['lens','lens-scalar']){
   const e=engine(new WebAssembly.Module(readFileSync('dist/'+kernel+'.wasm')))
   e.upload(f.geometry,f.dynamic,readFileSync('dist/type.bin'))
   e.set(f.params)
   let peak=0
   for(let i=0;i<n;i+=4){
     const a=e.batch(128,72,0,72,i,4)
     const j=a.findIndex(v=>!(v>=0&&v<4096))
     if(j>=0)errors.push([label,kernel,i,Math.floor(j/3)%128,Math.floor(j/384),a[j]])
     for(const v of a)peak=Math.max(peak,v/4)
   }
   console.log(label,kernel,n,peak)
 }
}
console.log(errors)
assert.deepEqual(errors,[])
