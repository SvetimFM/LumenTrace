// A surface address in the survey must hit the same physical primitive,
// not just the correct atlas longitude. Select the top of a lamp, then
// change both yaw and elevation while keeping the projected hit fixed.
// Require sub-pixel registration, identical picks in both CPU backends
// and a visible direct-light response on the struck film row.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {coverage} from '../dist/coverage.js'
import {engine,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection} from '../dist/inspection.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {places} from '../dist/streets.js'
import {chartCanvas} from './node-room.mjs'
globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView()
const [X,Y,Z]=[79,196,-84]
Object.assign(g,{target:[X,Y+24,Z],yaw:0,pitch:Math.PI/2,lens:90,stop:22,focus:22,shutter:1/250,
 weather:0,rain:0,wind:0,objects:[{...object(X,Y,Z,2,0,'Chrome'),material:'Light',energy:11,gel:5,entity:18}]})
const w=320,h=180,gate={width:w,height:h},aspect=w/h
const signal=AbortSignal.timeout(240000)
const film={side:1920,ground:{city,map:places.get(g.key)}}
const cameras=['lens','lens-scalar'].map(k=>engine(new WebAssembly.Module(readFileSync('dist/'+k+'.wasm'))))
function load(camera,shot){
 const f=sceneFrame(shot.scene,{...shot,aspect,side:film.side,bounces:4,instant:true})
 camera.upload(f.geometry,f.dynamic)
 camera.set(f.params)
 return f
}
const [lens]=cameras
load(lens,{scene:g,city})
const hit=lens.pick(w/2,h/2,w,h,true)
assert.equal(hit[0],0)
assert(startDetail(g,selection(hit),undefined,{x:w/2,y:h/2,w,h}))
const id=g.inspect.site.id
const resolve=coverage(gate)
const errors=[]
let worst=0,seen=0
for(const [yaw,pitch,frameX,frameY] of [[15,-60,-.1484375,.0171875],[-81,-33,.0984375,-.0140625],[147,-80,.0921875,.0140625]]){
 const x=w/2+w*frameX,y=h/2-w*frameY
 for(const field of [9,25,80,140,204,365,610,1070,1680,3050]){
   const pose={...g,...cameraPatch(g,{field,pitch,yaw,frameX,frameY,lens:1200},gate)}
   const shot=await resolve(pose,{},film,signal)
   const response=[]
   assert.equal((shot.scene.observedSite??shot.scene.inspect?.site)?.id,id)
   for(const camera of cameras){
     const f=load(camera,shot)
     const ray=camera.pick(x,y,w,h,true)
     const err=Math.hypot(...pose.inspect.point.map((v,i)=>v-ray[i+2]))*1920/field
     if(!(ray[0]===0&&err<=1))errors.push({yaw,pitch,field,key:ray[0],err})
     else worst=Math.max(err,worst)
     if(camera!==lens||field>610)continue
     const read=()=>camera.batch(w,h,Math.floor(y),1,0,8)[Math.floor(x)*3]/8
     const bright=read()
     const dark={...shot,scene:{...shot.scene,objects:pose.objects.map(o=>({...o,energy:0}))}}
     load(camera,dark)
     const gain=bright-read()
     if(!(gain>1e-6))errors.push({yaw,pitch,field,gain,bright})
     else seen++
   }
 }
}
console.log({worst,seen,errors:errors.length,first:errors.slice(0,5)})
assert.equal(errors.length,0)
