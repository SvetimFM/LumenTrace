// A ray on a swimming specimen belongs to its body or flexible process.
// Revisit the address after moving the clock, the origin and the cache.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,buildCity,attach} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {frameAt} from '../dist/viewpoints.js'
import {engine} from '../dist/world.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {addressHit} from '../dist/surface-site.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {worldState,stateAt} from '../dist/observation.js'
import {linkTo,restoreLink} from '../dist/share.js'
const seed=6739,w=640,h=360
attach('drop',generateField('drop',seed))
const s=frameField(street('drop','Living Drop','2026-06-14',10.8),'drop')
s.seed=seed
const city=buildCity(s)
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
function packet(s){
 const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h,side:1440})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
}
frameAt(s,1)
packet(s)
const x=353,y=167,hit=lens.pick(x,y,w,h)
assert.equal(hit[9],140)
const source=sceneFrame(s,{city,aspect:w/h}).request
Object.defineProperty(hit,'observation',{value:source})
const delayed=structuredClone(s)
delayed.time+=.41
assert(startDetail(delayed,selection(hit),undefined,{x,y,w,h}))
assert(startDetail(s,selection(hit),undefined,{x,y,w,h}))
setField(s,.00018)
const world=worldState(s)
const moved=stateAt(world,s.time+.41)
assert.deepEqual(delayed.inspect.point,moved.inspect.point)
assert.equal(delayed.inspect.site.id,moved.inspect.site.id)
const diff=Math.hypot(...moved.inspect.point.map((v,i)=>v-s.inspect.point[i]))
console.log({diff,id:moved.inspect.site.id})
assert(diff>.005)
assert.equal(moved.inspect.site.material,2)
const link=new URL(linkTo(moved,'https://example.org/'))
const reopened=restoreLink(frameField(street('drop','Living Drop','2026-06-14',10.8),'drop'),link.hash)
assert.equal(reopened.inspect.site.id,moved.inspect.site.id)
for(const time of [.61,.16,.37,.51,.16,0]){
 const view=stateAt(world,time)
 const restored=stateAt(worldState({...reopened,seed}),time)
 assert.deepEqual(view.inspect.point,restored.inspect.point)
 packet(view)
 const q=lens.pick(x,y,w,h)
 assert.equal(q[9],140)
 const err=Math.hypot(...view.inspect.point.map((p,i)=>p-q[i+2]))
 console.log(time,err)
 assert(err<1.5e-5)
 const found=addressHit(view,q)
 assert.equal(found.entity,s.inspect.site.entity)
}
