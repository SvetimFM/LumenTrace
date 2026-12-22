import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
// Independently reproject the same membrane address from a globe and
// from its terrestrial tangent plane. The pin is not the optical axis.
import assert from 'node:assert/strict'
import {waterfrontView,sitePick} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {coverage} from '../dist/coverage.js'
import {places} from '../dist/streets.js'
import {groundPoint} from '../dist/roam.js'
import {projectPin} from '../dist/earth-navigation.js'
import {startDetail,selection} from '../dist/inspection.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {observe} from '../dist/observation.js'
globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView()
const hit=await sitePick(g,city,640,360,254,174)
assert(startDetail(g,selection(hit),undefined,{x:254,y:174,w:640,h:360}))
const id=g.inspect.site.id,signal=AbortSignal.timeout(60000)
const width=1920,height=1080
const gate={width,height},solver=coverage(gate)
const film={side:1920,ground:{city,map:places.get(g.key)}}
const cameras=['lens','lens-scalar'].map(k=>engine(new WebAssembly.Module(readFileSync('dist/'+k+'.wasm'))))
let worst=0,sea=0,depth=0,visibility=0,tilt=0,hits=0
for(const [frameX,frameY,yaw,pitch=-90] of [[-.103125,.009375,-61],[.067,.012,23],[0,.06,164],
   [-.09,.026,123,-81],[.11,-.02,-83,-65],[.035,.018,45,-32],[.07,-.06,0,-57]]){

 const fields=[700,3500,1.9e4,1.4e5,4e5,1.8e6,5e6,11e6,27e6]
 const deviations=[]
 for(const field of [...fields,...fields.toReversed()]){
   const scene={...g,...cameraPatch(g,{field,pitch,yaw,frameX,frameY,lens:18},gate)}
   const resolved=await solver(scene,{},film,signal)
   const shot=resolved.scene
   const q=observe(shot,{aspect:width/height}).frame
   assert.equal(q.site.id,id)
   assert(Math.abs(q.field/field-1)<1e-9)
   if(!shot.orbitProjection)continue
   const {pose}=shot.orbitProjection
   const view={basis:pose.slice(3,12),camera:pose.slice(12,16),height,yaw:scene.yaw,pitch:scene.pitch,axes:q.camera.basis}
   const marker=projectPin(view,
      {...groundPoint({...scene,target:scene.inspect.point}),elevation:scene.inspect.point[1]})
   if(!marker){deviations.push('hidden');worst=Infinity;continue}
   const offset=Math.hypot(marker[0]-(.5+frameX)*width,marker[1]-(height/2-frameY*width))
   worst=Math.max(worst,offset)
   deviations.push(+offset.toFixed(4))
   const aim=groundPoint({...scene,target:scene.inspect.point})
   const x=(.5+frameX)*width,y=height/2-frameY*width
   if(pitch===-90){
     const seaPoint=projectPin(view,aim)
     sea=Math.max(sea,seaPoint?Math.hypot(x-seaPoint[0],y-seaPoint[1]):Infinity)
   }
   if(resolved.city)continue
   // Independently solve the ray's near intersection with sea level.
   // A camera travelling backwards from a surface along a fixed line
   // keeps that ray's inclination to the original local normal.
   const {geometry,dynamic,params}=sceneFrame(shot,{...resolved,aspect:width/height})
   const [axis,right,up]=q.camera.basis
   const d=axis.map((a,i)=>a+(right[i]*frameX+up[i]*frameY)*width/pose[14])
   const R=6371000,h=pose[15]*1000
   const b=-d[1]*(R+h),c=h*(2*R+h),det=b*b-c*Math.hypot(...d)**2
   const expected=c/(b+Math.sqrt(det))
   const inclination=Math.sqrt(det)/(R*Math.hypot(...d))
   const cosine=(Math.sin(scene.pitch)-Math.cos(scene.pitch)*frameY*width/pose[14])/Math.hypot(...d)
   tilt=Math.max(tilt,Math.abs(inclination-cosine))
   for(const camera of cameras){
     camera.upload(geometry,dynamic)
     camera.set(params)
     const ray=camera.pick(x,y,width,height)
     if(!(det>0&&ray[5]===20)){visibility++;continue}
     hits++
     depth=Math.max(depth,Math.abs(ray[1]/expected-1))
   }
 }
 console.log({yaw,pitch,deviations:deviations.slice(0,fields.length)})
}
console.log({worst,sea,depth,tilt,hits,visibility})
assert(hits>60&&!visibility&&depth<2e-5,'WASM missed the selected surface')
assert(tilt<.002,'The camera curved away from its axis during a straight pullback')
assert(sea<=1,'Near the coast the nadir ray missed its surface')
assert(worst<=1,'Tracked hit slipped across the planetary chart')
