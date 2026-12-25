// Restoring a v26 connected slide must keep the posed bee, the garden
// and the complete district in path space, even after changing optics.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide,slideLink} from '../dist/matter.js'
import {describeCamera,cameraPatch,pathFor} from '../dist/agent-camera.js'
import {wingSource} from '../dist/wing-field.js'
import {wingHit,beeWing} from '../dist/continuum.js'
import {habitatFrame} from '../dist/roam.js'
import {focusWing} from '../dist/wing.js'
import {objectiveAt} from '../dist/probe.js'
import {specimenScene,specimenInfo,travelScale,selectSpecimen} from '../dist/specimen.js'
import {addressHit} from '../dist/surface-site.js'
import {waterfrontView,sitePick} from './seattle.mjs'
const {g,city}=waterfrontView({time:.4})
const primary=sceneFrame(g,{city,aspect:16/9})
const hit=await sitePick(g,city,640,360,248,188)
const {id,x,y}=wingHit(hit[10],hit[11])
const wing=beeWing(habitatFrame(g,hit.patch),id)
const m=focusWing({mode:8,angle:91,seed:wing.seed,time:g.time,continuum:wing},hit[10],hit[11])
const parent=wingSource({...primary,packed:primary.params,scene:g,city},m)
assert(parent)
const w=80,h=50
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
function frame(m,bounces){
 const f=sceneFrame(specimenScene(m,{},parent),{aspect:w/h,bounces,city})
 lens.upload(f.geometry,f.dynamic)
 lens.set(f.params)
 const {camera,site}=f.request.frame
 assert.equal(camera.projection,'orthographic')
 assert.equal(site.id,specimenInfo(m,w/h).id)
 // The camera presented to automation is the one in the ray buffer.
 assert.deepEqual(new Float32Array(camera.eye),f.params.slice(30,33))
 assert.deepEqual(new Float32Array(camera.basis.flat()),f.params.slice(1336,1345))
 assert.equal(Math.fround(camera.focus),f.params[35])
 // A turret chooses the aperture for this field. The iris can only close it.
 assert(Math.abs(camera.na/Math.min(objectiveAt(specimenInfo(m,w/h).field).na,m.na??Infinity)-1)<1e-12)
 assert.equal(camera.offset,m.offset||0)
 return f
}
const images=[]
for(const n of [0,1,2,6]){
 const f=frame(m,n)
 images.push(lens.batch(w,h,0,h,0,3))
}
const delta=(a,b)=>a.reduce((sum,q,i)=>sum+Math.abs(q-b[i]),0)/(3*a.length)
const differences=images.slice(1).map((a,i)=>delta(a,images[i]))
console.log('Incremental energy across the wing',differences)
assert(differences.every(d=>d>1e-6),'the parent stopped responding to the shared bounce limit')
const pixel=1/(.86*2**m.z*w)
for(const [t,amount] of [[0,0],[.35,1],[2.69,2],[.4,3]]){
 const s={...m,time:t}
 travelScale(s,amount,0,0,0,0,w,h)
 const f=frame(s,3)
 assert(f.geometry.detail&&f.dynamic&&f.params[1084])
 const q=lens.pick(w/2,h/2,w,h,true)
 const at=wingHit(q[10],q[11])
 assert.equal(at?.id,id,'the wing is no longer on the actual optical ray')
 const err=Math.hypot(at.x-x,at.y-y)*2**amount/pixel
 console.log('Tracked wing, t',t,'anchor pixels',err)
 assert(err<=1)
}
const adjusted={...m,angle:134,referenceAngle:m.angle,na:.45,offset:12}
const link=readSlide(slideLink(adjusted,'https://example.org/'))
assert.deepEqual(link,adjusted)
const recalled=wingSource({...primary,scene:g,city},link)
const restored=sceneFrame(specimenScene(link,{},recalled),{aspect:w/h,bounces:4,city})
assert.deepEqual(restored.params,frame(adjusted,4).params)
const published=describeCamera(restored.request.scene())
assert(Math.hypot(...published.position.map((x,i)=>x-restored.request.frame.camera.eye[i]))<1e-6)
assert.deepEqual(published.forward,restored.request.frame.camera.basis[0].map(x=>+x.toFixed(6)))
assert.equal(published.focus,restored.request.frame.camera.focus)
assert.equal(published.lens,restored.request.frame.camera.lens)
assert.equal(readSlide(slideLink({...m,referenceAngle:721},'https://example.org/')),null)
assert(selectSpecimen(m,0,0,w,h))
const fixed=specimenInfo(m,w/h).id
assert.equal(fixed,addressHit(g,hit).id)
for(const amount of [8,24,40,99,-8,-2]){
 travelScale(m,amount,0,0,0,0,w,h)
 assert.equal(specimenInfo(m,w/h).id,fixed)
}
console.log('Wing plate shares the original surface and sampling budget')

// Keep the exact pin and a displaced composition on both sides of the
// former full-wing stop. Sample the regular WebMCP interpolator as well
// as split and unsplit wheel gestures, including restoration from a link.
const flight={...adjusted,aspect:w/h}
assert(selectSpecimen(flight,0,0,w,h))
travelScale(flight,0,0,0,-.09,.07,w,h)
const original=specimenScene(flight,{},parent)
const exposed=describeCamera(original)
const goal=.26,stops=Math.log2(exposed.field/goal)
const hand=structuredClone(flight),split=structuredClone(flight)
travelScale(hand,stops,0,0,0,0,w,h)
for(let i=0;i<20;i++)travelScale(split,stops/20,0,0,0,0,w,h)
assert(Math.abs(specimenInfo(hand,w/h).field/goal-1)<1e-9,'a zoom-out hit the full-wing stop')
assert(Math.abs(specimenInfo(split,w/h).field/goal-1)<1e-9)
const reloaded=readSlide(slideLink(hand,'https://example.org/'))
assert.equal(specimenInfo(reloaded,w/h).id,exposed.site.id)
const plan=pathFor(original,false,{keyframes:[{at:1,field:goal},{at:2,field:exposed.field}],duration:2,easing:'linear'},41)
let worst=0
for(let i=0;i<=40;i++){
 const sample={...original,...plan(i)}
 const {geometry,dynamic,params,request}=sceneFrame(sample,{aspect:w/h,city})
 const width=exposed.field*2**(-stops*Math.min(i,40-i)/20)
 assert.equal(request.frame.site.id,exposed.site.id)
 assert(Math.abs(request.frame.field/width-1)<1e-9)
 assert(Math.abs(params[1280]/width-1)<2e-5)
 lens.upload(geometry,dynamic)
 lens.set(params)
 const q=lens.pick((.5-.09)*w,h/2+.07*w,w,h,true)
 const wing=wingHit(q[10],q[11])
 assert.equal(wing?.id,id,'The selected wing slipped out of the physical ray at '+width)
 worst=Math.max(worst,Math.hypot(wing.x-x,wing.y-y)*.013219*1920/width)
}
console.log('Pulled from a saved off-axis wing to 260 mm and back, worst pixels',worst)
assert(worst<=1)
const recalledWide=specimenScene({...reloaded,aspect:w/h},{},parent)
assert.deepEqual(sceneFrame(recalledWide,{aspect:w/h,city}).params,sceneFrame({...original,...cameraPatch(original,{field:goal})},{aspect:w/h,city}).params)
