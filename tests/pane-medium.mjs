// Before the fix, the rear ray picked the lamp but returned only the
// room ambient, even after 4 events. Two crossings must take exactly
// two events. The lamp is > 16 linear red at normal incidence and
// the unlit district is < .01. Allow for Fresnel branch sampling.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {wetSetup,paneFixture} from './wet-fixture.mjs'
const wet=wetSetup(),fail=[]
for(const kernel of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(read('dist/'+kernel+'.wasm')))
 for(const where of ['front','rear','glass','liquid','sheet']){
   const s=paneFixture(wet,where)
   const count=['front','rear'].includes(where)?2:1
   const test=(ok,message)=>{if(!ok)fail.push(kernel+' '+where+' '+message)}
   const levels=[]
   for(const bounces of [0,1,2,4]){
     const {geometry,dynamic,params}=sceneFrame(s,{aspect:1.6,bounces})
     e.upload(geometry,dynamic);e.set(params)
     const w=32,h=20
     if(bounces===4){
       const face=e.pick(w/2,h/2,w,h,true)
       const hit=e.pick(w/2,h/2,w,h)
       test(face[5]===(where==='liquid'?62:61)&&face[1]>0,'wrong face '+[face[5],face[1]])
       test(hit[0]===0&&hit.local?.[3]===-3,'failed transmitted pick '+hit[0])
       test(face[8]*(where==='front'?-1:1)>.9,'wrong incident normal '+face[8])
     }
     const n=64
     const a=e.batch(w,h,h/2-1,2,0,n)
     const red=[15,16,47,48].reduce((v,j)=>v+a[3*j]/(4*n),0)
     levels.push(red.toFixed(5))
     test(bounces<count?red<.02:red>8,'budget '+bounces+' red '+red)
   }
   console.log(kernel,where,...levels)
 }
}
assert.deepEqual(fail,[])
