// Coincident view cells can have entirely different static geometry.
// A camera visit and a seek across a season must resolve the same tree,
// including a cached *other* exposure at exactly the same pose.
import assert from 'node:assert/strict'
import {fieldDestination,takeMesh,geometryID,mesh,resolveDistrict,warm,peekMesh} from '../dist/stream.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {waterfrontView} from './seattle.mjs'
import {frameFor} from '../dist/light-field.js'
import {places,detailView,attach} from '../dist/streets.js'
import {districtViews} from '../dist/district-views.js'
import {observe} from '../dist/observation.js'
import {mountWindow,paneContext} from '../dist/window-frame.js'
import {generate} from '../dist/world.js'

const summer=await fieldDestination('alpine',8322,'2026-07-02',11)
const winter={...summer,date:'2026-12-21'}
const side=960,signal=AbortSignal.timeout(20000)
const map=places.get(summer.key)
const initial=await mesh(summer,map,detailView(summer,side))
const reference=await mesh(winter,map,detailView(winter,side))
assert.equal(reference.view.key,initial.view.key)
const equal=(a,b)=>Buffer.from(a.static.buffer).equals(Buffer.from(b.static.buffer))
assert(!equal(initial,reference),'fixture should have distinct static geometry')
const ground={city:initial,map}
const frozen=await resolveDistrict(winter,initial,signal,ground)
assert(equal(frozen,reference),'reused summer growth for a winter exposure')
assert.equal(frozen.geometryID,geometryID(winter))
const alien=await fieldDestination('quay',8322,'2026-07-02',11)
const stale=await mesh(alien,places.get(alien.key),initial.view)
const fresh=await resolveDistrict(summer,stale,signal,ground)
assert.equal(fresh.key,summer.key)
assert(equal(fresh,initial),'stale district at matched view')
assert.equal(await resolveDistrict(summer,frozen,signal,ground),fresh)
assert.equal(await resolveDistrict(summer,null,signal,ground),fresh)
assert.equal(takeMesh(summer).geometryID,geometryID(summer))
console.log('Matched grids with different seasons and district recipes remain distinct')

// A saved garden may retain a large parent mesh by reference. Loading
// the same setup from its recipe at a later season must agree exactly.
const {study}=waterfrontView({lens:25})
for(const date of [study.date,'2026-12-21',study.date]){
 study.date=date
 const live=frameFor(study).geometry.source
 const restored=frameFor(structuredClone(study)).geometry.source
 console.log('Attached garden',date,live.length,restored.length)
 assert(Buffer.from(live.buffer).equals(Buffer.from(restored.buffer)),'Retained a stale parent season')
}


// Film shutters, the selected bed and a restored setup should require
// only one resident district. Measure by allocation identity, not timing.
// None of the surrounding mutable recipe or actor state may be shared.
{
 const copy=structuredClone(study)
 const request=observe(copy)
 const first=sceneFrame(request)
 const second=sceneFrame(observe(structuredClone(copy)))
 assert(first.geometry.source===second.geometry.source,'Cloning a linked setup rebuilt the entire district')
 const city=await resolveDistrict(copy.surround.ground,null,signal)
 assert(first.geometry.source===city.static,'The street and attached bed allocated separate district meshes')
 const pane=mountWindow(generate(13,8322),copy.surround.ground)
 assert(paneContext(pane).city.static===city.static,'Glass allocated its own street geometry')
 const island=copy.surround.ground
 const prior=places.get(island.key)
 const nextMap=attach(island.key,structuredClone(prior))
 const next=await resolveDistrict(island,city,signal)
 assert(nextMap!==prior)
 assert(next!==city,'Stale view after replacing a map with the same display key')
 assert(equal(next,city),'Changing map allocation changed the physical result')
 assert(sceneFrame(request).geometry.source===next.static,'Observation used a retired map')
 attach(island.key,prior)
 assert(sceneFrame(request).geometry.source===city.static,'Discarded a still-resident original map')
}

// A pin, WebMCP preview, a phone take and a large print all observe the
// same static and moving geometry. The output grid may change sampling only.
const pose={...summer,lens:23}
const optical=await resolveDistrict(pose,null,signal)
const visits=[]
let first
for(const grid of [320,960,1280,2048,4096,960]){
 const city=await resolveDistrict(pose,optical,signal)
 const frame=sceneFrame(pose,{city,side:grid,quick:grid<=960,instant:true})
 const source=frame.geometry.source??frame.geometry
 first??={source,dynamic:frame.dynamic}
 assert.equal(first.source,source,'Rebuilt a resident district')
 assert.deepEqual(frame.dynamic.subarray(frame.dynamic[1]),first.dynamic.subarray(first.dynamic[1]))
 visits.push([grid,detailView(pose,grid).key,(source.length-source[1])/16])
}
console.log('Static geometry across film grids',visits)
assert(visits.every(([,key])=>key===optical.view.key),'Output grid changed physical detail')

// Prepared hand-offs must not pin another set of buffers after eviction.
// The camera can keep its own view during pressure, and a cold visit
// must reconstruct the same shape and stable instance numbers.
{
 const budget=districtViews.limit
 try{
   await warm(pose)
   const old=peekMesh(pose)
   assert(old)
   districtViews.limit=0
   assert.equal(districtViews.size,0)
   assert.equal(districtViews.bytes,0)
   assert(!takeMesh(pose),'Prepared view remained pinned after eviction')
   const rebuilt=await resolveDistrict(pose,null,signal)
   assert(rebuilt!==old&&equal(rebuilt,old))
   assert.deepEqual(rebuilt.instances,old.instances)
   districtViews.limit=8*1024**2
   for(let step=0;step<7;step++){
     const target=pose.target.slice()
     target[0]+=48*step
     await resolveDistrict({...pose,target},null,signal)
     assert(districtViews.size<=4&&districtViews.bytes<=districtViews.limit)
   }
   console.log('Reusable map buffers',districtViews.size,districtViews.bytes)
 }finally{districtViews.limit=budget}
}
