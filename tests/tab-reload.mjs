// A fresh registration and a reload share no storage unless they also
// share the browser's history entry. Session data never becomes URL data.
import assert from 'node:assert/strict'
import {generate,pack} from '../dist/world.js'
import {worldState,stateAt} from '../dist/observation.js'
import {advanceTo} from '../dist/clock.js'
import {cloth,saveFrame} from '../dist/drape.js'
import {readTab,saveTab,visitStore,tabRecord,edited} from '../dist/world-edits.js'
import {here} from '../dist/continuum.js'
const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
const visits=visitStore(1),a=generate(0,464)
a.time=1
const scene=edited(a,{...a,objects:a.objects.slice(1),fill:.67})
for(const leak of [
 {photo:'private image'},{profile:{name:'private lens'}},{key:'pin-private'},
 {home:{lat:43.88776}},{privatePin:true},{inspect:{home:{privatePin:true,lat:43.88776}}},
 {inspect:{home:{profile:{name:'private lens'}}}},{paneSite:{...a,privatePin:true}},
 {surround:{ground:{...a,profile:{name:'private lens'}}}},
 {surround:{ground:{...a,key:'pin-private'}}}
])assert.equal(tabRecord({...scene,...leak},visits),null)
const upload={...scene,photo:'private image',privatePin:true}
visits.remember({scene:upload,geo:{secret:true}},here(upload))
const resume=(s,recipient='one')=>{
 const record=tabRecord(s,visits)
 saveTab(storage,'one',record)
 const body=[...db.values()].join('')
 assert(!body.includes('secret')&&!body.includes('private')&&!body.includes('globalBVH'))
 const draft=readTab(storage,recipient)
 assert.equal(db.size,0)
 return draft?.active
}
assert.equal(resume(scene,'two'),undefined)
const re=resume({...scene,ground:{globalBVH:1},transit:{globalBVH:2}})
assert.deepEqual(pack(re),pack(scene))
const then=stateAt(worldState(re),.7)
assert.equal(then.fill,undefined)
assert.deepEqual(then.objects,a.objects)
for(const type of [7,10]){
 const s=generate(type,814)
 advanceTo(s,.013)
 if(type===7)s.blooms.gust=.14
 else cloth(s).burst(1.32)
 advanceTo(s,.319)
 const now=saveFrame(s)
 const saved=resume(now)
 assert(saved)
 assert(!saved.memory)
 for(const t of [.319,.096,.841]){
   const old=stateAt(worldState(now),t),next=stateAt(worldState(saved),t)
   assert.deepEqual(pack(old),pack(next))
   if(type===7)assert.deepEqual(next.blooms.points,old.blooms.points)
   else assert.deepEqual(cloth(next).p,cloth(old).p)
 }
}
console.log('Tab reload isolated by entry. Edits, clocks, bloom and cloth seek match without private assets or mesh data.')
