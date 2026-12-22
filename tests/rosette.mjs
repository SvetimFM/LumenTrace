// The Macro button has its own navigation distance. It must never
// determine which physical instance a primary ray can resolve.
// Aim through the same petal above, below and at that distance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,filmScale} from '../dist/world.js'
import {addressHit} from '../dist/surface-site.js'
import {setBedBudget} from '../dist/instances.js'
import {startDetail,selection} from '../dist/inspection.js'

const {g,city,patch}=waterfrontView({time:1.275})
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const w=640,h=360,aspect=w/h
const [X,Y,Z]=patch.anchor,a=patch.heading
const at=(d,lens)=>({...g,target:[X-Math.sin(a)*d,Y,Z-Math.cos(a)*d],yaw:a,pitch:0,
   focus:d,distance:0,stop:16,shutter:.001,lens})
const pick=(s,area,x,y,quick)=>{
 const f=sceneFrame(s,{city:area,aspect,quick,side:quick?368:1920})
 e.upload(f.geometry,f.dynamic)
 e.set(f.params)
 const p=e.pick(x,y,w,h,true)
 p.patch=f.geometry.patches?.[e.pixels[12]]
 return p
}
const initial=at(.4,80),u=222.5,v=157.5
const petal=pick(initial,city,u,v)
assert.equal(petal.patch?.id,patch.id)
assert.equal(petal.local[3],31)
assert(startDetail(initial,selection(petal),undefined,{x:u,y:v,w,h}))
const [x,y,z]=initial.inspect.point
const label=initial.inspect.site
const across=(x-X)*Math.cos(a)-(z-Z)*Math.sin(a)
const delta=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a)
const visits=[12,18,23,24,25,26,27,28,34,50,85,135]
let passes=0,worst=0
const errors=[]
for(const mb of [5,24]){
 setBedBudget(mb)
 for(const d of [5.8,14]){
   for(const lens of [...visits,...visits.toReversed()]){
     const s=at(d,lens),scale=filmScale(s,w,h)
     const px=w/2+across*scale/(d+delta),py=h/2-(y-Y)*scale/(d+delta)
     const p=pick(s,city,px,py,passes%2===0)
     const diff=Math.hypot(p[2]-x,p[3]-y,p[4]-z)*scale*3/(d+delta)
     const best=pick({...s,observedSite:label},city,px,py)
     assert.equal(best.patch?.id,patch.id)
     assert.equal(addressHit(s,best).entity,label.entity)
     const site=p.patch&&addressHit(s,p)
     if(p.patch?.id!==patch.id||p.local?.[3]!==31||site?.entity!==label.entity||!(diff<=1)){
       errors.push([d,lens,p[5],p[9],p.patch?.id,diff])
     }else worst=Math.max(worst,diff)
     passes++
   }
 }
}
console.log({passes,worst,missed:errors.length,first:errors.slice(0,3)})
assert.equal(errors.length,0,'A resolved petal was replaced by a proxy')
setBedBudget(12)
