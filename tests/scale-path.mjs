import assert from 'node:assert/strict'
import {framePosition,scalePath,scaleStops} from '../dist/scale-path.js'
import {fieldOf,minimumField,stops,landmark,depthPlate} from '../dist/matter-depth.js'
import {readSlide,travelScale,slideLink} from '../dist/matter.js'
import {generate} from '../dist/world.js'
import {detailZoom,startDetail} from '../dist/inspection.js'
import {lensCentre,frameBasis} from '../dist/spatial.js'

for(const count of [3,4,12,145,288,299,300]){
 let last=-1
 for(let i=0;i<count;i++){
   const t=framePosition(i,count)
   assert(t>last&&t<=1)
   assert.equal(framePosition(i,count,true),framePosition(count-1-i,count,true))
   last=t
 }
 assert.equal(framePosition(0,count),0)
 assert.equal(last,1)
 assert.equal(framePosition(Math.floor(count/2),count,true),1)
}
assert.throws(()=>framePosition(1,2,true))
const scene={...generate(0,881),lat:47.6,lon:-122.3,type:6,optic:0,sensor:0,profile:undefined}
const at=lensCentre(scene),[axis]=frameBasis(scene)
const chosen={point:at.map((x,i)=>x+axis[i]*2),name:'Gold',meter:.9}
const href='https://example.org/drop.html?slide=2&seed=1633&material=5'
const slide=readSlide(href)
travelScale(slide,2,-.13,.18)
const before=structuredClone({scene,slide})
const path=(from,to,extra)=>scalePath({scene,slide,chosen,width:1280,height:720,from,to,...extra})
const down=path('earth','quarks'),up=path('quarks','earth')
assert.equal(down.sample(0).kind,'earth')
assert.equal(down.sample(1).slide.deep.nm,minimumField)
const seen=new Set()
let prev=Infinity,key
for(let i=0;i<=480;i++){
 const p=down.sample(i/480),q=up.sample(1-i/480)
 assert.equal(p.kind,q.kind)
 seen.add(p.kind)
 if(p.kind==='lens'){
   assert.deepEqual(p.scene.inspect?.point,q.scene.inspect?.point)
   assert(Math.abs(p.scene.focus-q.scene.focus)<1e-8)
 }
 if(p.kind==='scope'){
   const field=fieldOf(p.slide)
   assert(field<prev)
   prev=field
   assert(Math.abs(field/fieldOf(q.slide)-1)<1e-10)
   if(p.slide.deep){
     key??=depthPlate(p.slide).key
     assert.equal(depthPlate(p.slide).key,key)
   }
 }
}
assert.deepEqual([...seen],['earth','ground','lens','bridge','scope'])
for(const from of scaleStops)for(const to of scaleStops){
 if(from===to)continue
 const route=path(from,to)
 for(const [t,stop] of [[0,from],[1,to]]){
   const shot=route.sample(t)
   if(stop==='camera')assert.deepEqual(shot.scene,scene)
   if(stop==='earth')assert.equal(shot.t,0)
   if(stops.includes(stop)&&stop!=='slide')assert.equal(shot.slide.deep.nm,landmark(slide,stop))
 }
}
assert.throws(()=>path('earth','camera',{scene:generate(9)}))
assert.throws(()=>path('earth','quarks',{scene:null}))
assert.throws(()=>path('macro','macro'))
const wing=readSlide('https://example.org/?slide=8&seed=1234')
const macro=structuredClone(scene)
startDetail(macro,chosen);detailZoom(macro,3)
const near=path('current','camera',{scene:macro,slide:wing})
assert.deepEqual(near.sample(0).slide,wing)
assert.deepEqual(near.sample(1).scene,scene)
const current=readSlide(href+'&scale=atom')
travelScale(current,0,0,0,.12,-.06)
const exact=path('earth','current',{slide:current}).sample(1)
assert.equal(slideLink(exact.slide,href),slideLink(current,href))
assert.deepEqual({scene,slide},before)
console.log('90 ordered routes, reversible timelines, fixed site, optical home, exact wing and deep positions passed')
