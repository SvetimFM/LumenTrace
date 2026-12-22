// The sensor may change shape after a lock, even between the UI and
// pre-encode film. Its short side crops the same physical projection.
import assert from 'node:assert/strict'
import {readSlide,slideLink} from '../dist/matter.js'
import {selectSpecimen,specimenScene,travelScale} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {wingPitch} from '../dist/wing.js'
import {fieldOf} from '../dist/matter-depth.js'
const url='https://example.org/drop.html'
const shapes=[.42,9/16,.91,1,1.5,16/9,2.81]
let drift=0,angle=0,scale=0
for(const ratio of shapes){
 const m=readSlide(url+'?slide=8&seed=8322')
 const frame=(input,aspect)=>sceneFrame(specimenScene(input),{aspect})
 assert(selectSpecimen(m,.031,.02,ratio,1))
 const field=fieldOf(m,ratio,1)
 for(const nm of [field,2e6,52000,20000,2000,200,.31,.0000026,.00000065,field]){
   travelScale(m,Math.log2(fieldOf(m,ratio,1)/nm),0,0,0,0,ratio,1)
   const {params:p,request:r}=frame(m,ratio)
   const again=readSlide(slideLink(m,url))
   assert(again)
   for(const aspect of shapes){
     const {params:q,request:t}=frame(again,aspect)
     const width=q[1366]*wingPitch(false)*1000
     scale=Math.max(scale,Math.abs(width/nm-1),Math.abs(t.frame.field/r.frame.field-1))
     angle=Math.max(angle,Math.hypot(p[1364]-q[1364],p[1365]-q[1365]))
     drift=Math.max(drift,1920*Math.hypot(p[1367]-q[1367],p[1368]-q[1368])/p[1366])
     assert.equal(t.frame.site.id,r.frame.site.id)
   }
 }
}
console.log({scale,angle,drift})
assert(scale<2e-5&&angle<1e-6&&drift<=1)
