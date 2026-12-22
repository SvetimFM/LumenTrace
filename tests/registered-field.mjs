// Exercise the shipping WASM picker, independently reproject the hit and
// compare the optical footprint with commanded scale, not the UI label.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {engine,filmScale} from '../dist/world.js'
import {selection,detailLimits,detailZoom,detailSpan,startDetail,leaveDetail,snapshot} from '../dist/inspection.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
import {minimumField} from '../dist/matter-depth.js'
const w=700,h=360,px={x:355,y:130,w,h}
const scene=(await forestProbe())('Bark'),atlas=read('dist/type.bin')
const camera=engine(new WebAssembly.Module(read('dist/lens.wasm')))
inspectFrame(camera,atlas,scene)
const hit=camera.pick(px.x,px.y,w,h),chosen=selection(hit)
assert.equal(chosen.name,'Bark')
const home=snapshot(scene)
assert(startDetail(scene,chosen,home,px))
const initial=detailSpan(scene,w,h),limit=Math.log2(initial*1e6/minimumField)
let worst=0,error=0
const steps=[0,.1,.8,1.25,3,6,8,10,11,11.01,12,15,16,18,19,21,27,38,50,limit]
for(const amount of [...steps,...steps.toReversed()]){
 detailZoom(scene,amount)
 const desired=initial/2**amount,actual=detailSpan(scene,w,h)
 error=Math.max(error,Math.abs(actual/desired-1))
 const eye=lensCentre(scene),d=chosen.point.map((x,i)=>x-eye[i])
 const [z,x,y]=frameBasis(scene).map(v=>v.reduce((n,k,i)=>n+k*d[i],0))
 if(actual>=4){
   const k=filmScale(scene,w,h)/z
   worst=Math.max(worst,Math.hypot(w*.5+x*k-px.x,h*.5-y*k-px.y))
 }
}
console.log({worstPixelDrift:worst,maxRelativeFieldError:error,limit,limits:detailLimits(scene)})
assert(worst<=1,'Drift over one output pixel')
assert(error<=1e-9,'Commanded field lost at a scale boundary')
leaveDetail(scene)
assert.deepEqual(snapshot(scene),home)
