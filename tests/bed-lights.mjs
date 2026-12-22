import {plantingRig} from '../dist/practical.js'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfrontView} from './seattle.mjs'
import {plantLamp} from './waterfront-fixture.mjs'

const atlas=read('dist/type.bin'),w=64,h=36,n=8
const world=waterfrontView({focus:.37,lens:100})
const mae=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/(a.length*n)
for(const file of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(read('dist/'+file+'.wasm')))
 const render=(energy,rig)=>{
   const {scene,city}=plantLamp(world,energy)
   const {geometry,dynamic,params}=sceneFrame(scene,{city,aspect:w/h,instant:true,bounces:6})
   assert(geometry.detail&&params[53]>0)
   if(!rig)params.fill(0,plantingRig,plantingRig+24)
   e.upload(geometry,dynamic,atlas);e.set(params)
   const a=e.batch(w,h,0,h,0,n).slice()
   assert(a.every(v=>v>=0&&Number.isFinite(v)))
   const path=file+'-'+energy+'-'+rig+'.f32'
   if(process.env.BED_BASE)write(join(process.env.BED_BASE,path),a)
   if(process.env.BED_COMPARE){
     const bytes=read(join(process.env.BED_COMPARE,path))
     const error=mae(a,new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4))
     console.log(path,'mean linear drift',error)
     assert(error<.000005)
   }
   return a
 }
 for(const rig of [true,false]){
   const off=render(0,rig),on=render(8,rig)
   console.log(file,rig,mae(off,on))
   assert(mae(off,on)>.002)
 }
}
// Native drivers inline all visibility work at each call. Independent
// editor light loops repeatedly compiled the entire path to a wing.
const query=read('dist/habitat.wgsl','utf8').split('fn subjectStepHit(')[1].split('fn refinedAt(')[0]
assert.equal(query.split('subjectVisibility(').length-1,1)
