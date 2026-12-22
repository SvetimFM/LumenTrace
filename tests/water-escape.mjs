// A reflected ray at low sun can land on another crest before reaching
// the sky. An unrelated object's presence must not change this path.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {waterSetup} from './water-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'

const {scene,city}=waterSetup('marine')
const w=256,h=144
for(const kind of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+kind+'.wasm')))
 let changed=0,energy=0,restored=0,dim=0,max=0
 for(const time of [2.433,3.16,5.22]){
   const {params,geometry,dynamic}=sceneFrame({...scene,time},{city,aspect:w/h,side:1920,instant:true,quick:true,bounces:10})
   e.upload(geometry,dynamic)
   function render(limit,objects){
     // Hold the actual object hierarchy and local lamp list identical.
     // Only change the reported count, as when moving a prop far away.
     params[37]=objects
     params[1032]=limit
     e.set(params);e.render(w,h,0,h,0,0)
     return e.pixels.slice(0,3*w*h)
   }
   const a=render(10,0),b=render(10,1),c=render(1,0)
   for(let i=0;i<a.length;i++){
     if(a[i]!==b[i])changed++
     const d=Math.abs(b[i]-a[i])
     energy+=d
     max=Math.max(max,d)
     if(a[i]>.11&&c[i]<.025)restored++
     if(a[i]<.025&&i>1.5*w*h)dim++
   }
 }
 console.log(kind,{changed,mae:energy/(9*w*h),max,restored,dim})
 assert.equal(changed,0,'A count-only edit changed light transport over the open ocean')
 assert(restored>120,'Crest rays were terminated at the second water surface')
}
