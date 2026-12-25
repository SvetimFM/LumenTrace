// Check the new film ABI below the display transform. In particular a
// progressive batch must resume identical paths after a strip is cancelled.
// Hold the slide and every probe to it, each mixture of two probes included.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,object} from '../dist/world.js'
import {setFinish} from '../dist/stage.js'
import {specimenScene} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'
import {substanceId} from '../dist/substance.js'
import {slideAt} from './probe-fixture.mjs'
import {houses,shapes,shelf,yard,yardFrame} from './finish-fixture.mjs'

const w=36,h=22,size=w*h*3,atlas=read('dist/type.bin')
const m=readSlide('https://example.test/drop.html?slide=4&seed=913')
const views=[specimenScene(m)].map(scene=>()=>sceneFrame(scene,{aspect:w/h,bounces:4,side:w}))
for(const [slide,material] of [[4],[3],[2,5],[2,10]])for(const W of [1e-4,4e-5,2e-6,3e-7,3e-9,4.9e-10,2e-10,2e-14,2.8e-15,1e-15,5e-19])
 views.push(()=>sceneFrame(slideAt(slide,W,{material,w,h}).scene,{aspect:w/h,bounces:4,side:w}))
// A yard of solids that name what they are made of: mapped walls at dusk with a
// lamp, turned solids, roofs, balls and slabs with a gloss.
const dusk=yard({target:[0,2,8],distance:16,yaw:.2,pitch:.05,hour:20,sunMode:0,lens:28}),lamp=object(1,2.4,4,.09)
setFinish(lamp,'Light');dusk.objects.push(Object.assign(lamp,{gel:4,energy:9}))
const samples=[...shapes(),...houses(['victorian','curtain','haussmann','storefront']),...shelf(['gold','marble-white','oak','glass-tinted'].map(substanceId),{columns:4,depth:4})]
views.push(()=>yardFrame(dusk,samples))
const runs=[]
for(const file of ['lens.wasm','lens-scalar.wasm']){
 const module=new WebAssembly.Module(read('dist/'+file))
 const lens=engine(module)
 const show=(view,camera=lens)=>{
   const {geometry,dynamic,params}=view()
   camera.upload(geometry,dynamic,atlas);camera.set(params)
 }
 function capture(first,count,y=0,rows=h){
   const pixels=lens.batch(w,h,y,rows,first,count).slice()
   assert(pixels.every(v=>Number.isFinite(v)&&v>=0))
   assert(pixels.some(v=>v>0))
   return pixels
 }
 const films=views.map(view=>{
   show(view)
   const a=capture(8,4),b=capture(12,4)
   const whole=capture(8,8),split=new Float32Array(size)
   assert.notDeepEqual(a,b)
   assert(whole.every((v,j)=>Math.abs(v-a[j]-b[j])<2e-6*Math.max(1,v)))
   split.set(capture(8,8,9,h-9),9*w*3)
   split.set(capture(8,8,0,9))
   assert.deepEqual(split,whole)
   assert.deepEqual(capture(8,4),a)
   const mean=capture(0,4).map(x=>x/4)
   const samples=Array.from({length:4},(_,i)=>capture(i,1))
   assert.deepEqual(Float32Array.from(mean,(_,j)=>samples.reduce((v,p)=>Math.fround(v+p[j]),0)/4),mean)
   return whole
 })
 // The kernel keeps rows of relief and tables of atoms between rays. Come
 // back to every view from the other side, and once in a new kernel.
 for(let i=views.length-1;i>=0;i--){
   show(views[i])
   assert.deepEqual(capture(8,8),films[i],'view '+i+' depends on the one before')
 }
 for(const i of [0,2,5,17,28,40,views.length-1]){
   const fresh=engine(module)
   show(views[i],fresh)
   assert.deepEqual(fresh.batch(w,h,0,h,8,8).slice(),films[i],'view '+i+' depends on the kernel’s past')
 }
 runs.push(films)
}
assert.deepEqual(...runs)
console.log('Incremental linear radiance, strip replay, per-sample mean, revisits and scalar/SIMD parity passed for '+views.length+' views.')
