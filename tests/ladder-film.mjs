// The levels of a substance reach the film, in light and below it. Small films of
// one block by the processor kernel, with the levels and without them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import '../dist/ladder.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {tree} from '../dist/streets.js'
import {substanceId} from '../dist/substance.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {yard,solid} from './finish-fixture.mjs'

const w=48,h=32,n=4,atlas=read('dist/type.bin'),lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
function block(name){
 const s=yard({focus:2}),city={static:tree([solid(0,1.6,2.2,7,.6,.4,.05,{id:substanceId(name),yaw:.25,key:0})],0,true),instances:Uint32Array.of(100)}
 const frame=c=>sceneFrame(c,{city,aspect:w/h,samples:n,bounces:2,side:w}),load=f=>{lens.upload(f.geometry,f.dynamic,atlas);lens.set(f.params)}
 load(frame(s))
 assert(startDetail(s,selection(lens.pick(.53*w,.47*h,w,h)),undefined,{x:.53*w,y:.47*h,w,h}),name+' was not hit')
 return (field,levels=true,time=0)=>{
   const c=structuredClone(s);setField(c,field);c.time=time
   const f=frame(c)
   assert(f.params[1314]>0,`${name} sends no level at ${field}`)
   if(!levels)f.params[1314]=f.params[1315]=0
   load(f)
   return Float64Array.from(lens.batch(w,h,0,h,0,n))
 }
}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const apart=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length/mean(a)
// Each of them at a width in light, and one under the electrons.
for(const [name,fields] of [['skin',[6e-4,8e-6]],['oak',[1.5e-3,8e-7]],['stainless-steel',[1.5e-4,1e-6]]]){
 const film=block(name)
 for(const field of fields){
   const full=film(field),bare=film(field,false),change=apart(full,bare),light=mean(full)/mean(bare)
   assert(change>.02,`${name} looks the same without its levels at ${field}: ${change}`)
   assert(light>.6&&light<1.5,`the levels of ${name} change the light at ${field} by ${light}`)
   assert.deepEqual(film(field),full,name+' changes while nothing moves')
 }
}
console.log('Three substances show their levels, in light and under electrons')
