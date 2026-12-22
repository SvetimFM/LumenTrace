// The camera tree is only a conservative primary-ray acceleration.
// Adding plants keeps the complete neighbouring geometry for all bounces.
// Moving to a different time while retaining an old traversal must never
// replace the current plant packet, horizon or per-instance chart.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame,primaryTree} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
const {g,city,patch}=waterfrontView({lens:38,focus:1.3})
const w=64,h=36
const beds=[patch,...city.habitat.patches.filter(p=>p.id!==patch.id).slice(0,3)]
const lenses=['lens','lens-scalar'].map(k=>engine(new WebAssembly.Module(readFileSync('dist/'+k+'.wasm'))))
let maximum=0,changes=0,comparisons=0,compressed=0,fullSize=0,total=0,missing=0
const elapsed=[[],[]]
for(const [i,turn] of [0,.44,1.12,2.73,-1.36].entries()){
 const s={...g,time:i*.13,yaw:g.yaw+turn,pitch:.08*i,lens:i===3?200:38,optic:i===4?1:0}
 const {geometry:all,dynamic,params}=sceneFrame(s,{city,side:720,aspect:w/h,bounces:5,quick:true,available:beds})
 assert.equal(all.ids.length,beds.length)
 const view=primaryTree(s,all,true)
 if(!view.traversal){missing++;continue}
 assert.equal(view.source,all.source)
 for(const k of ['planet','detail','vertices','patches','frame'])assert.equal(view[k],all[k],k)
 if(!s.optic){
   compressed+=view.traversal[0]
   fullSize+=all.source[0]
 }
 for(const lens of lenses){
   function render(geometry,k){
     lens.upload(geometry,dynamic);lens.set(params)
     const t=performance.now()
     const data=lens.batch(w,h,0,h,0,2)
     elapsed[k].push(performance.now()-t)
     return data
   }
   const a=render(all,0),b=render(view,1)
   for(let j=0;j<a.length;j++){
     const delta=Math.abs(a[j]-b[j])
     maximum=Math.max(maximum,delta)
     if(delta)changes++
     total+=delta
     comparisons++
   }
 }
}
console.log({missing,comparisons,changes,maximum,mae:total/comparisons,compressed,fullSize})
if(process.env.PLANT_TIMING)console.log('Full and camera BVH ms',elapsed.map(t=>t.map(v=>+v.toFixed(1))))
assert.equal(missing,0,'A neighbouring bed disabled the primary traversal')
assert(compressed<fullSize*.8,'Too little culling')
assert.equal(changes,0,'The traversal changed the film')
