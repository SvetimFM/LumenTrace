// A 14 cm rosette remains resolvable from 400 m, even when the
// district switched to its aerial map. Test an ordinary generated
// parcel and off-centre picks on the promenade and in other parcels.
import assert from 'node:assert/strict'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {places,detailView,buildCity} from '../dist/streets.js'
import {coverage} from '../dist/coverage.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {readFileSync as read} from 'node:fs'
import {addressHit} from '../dist/surface-site.js'
import {startDetail,selection} from '../dist/inspection.js'
import {cameraPatch} from '../dist/agent-camera.js'

globalThis.document={}
chartCanvas()
const {g,city}=waterfrontView()
const gate={width:640,height:360},aspect=16/9
const signal=AbortSignal.timeout(90000)
const film={side:1440,ground:{city,map:places.get(g.key)}}
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const errors=[]
let picked=0
for(const patch of [...city.habitat.patches.slice(1,5),...city.habitat.patches.slice(-2)]){
 const [x,y,z]=patch.anchor
 const local={...g,target:[x,y+6,z],pitch:Math.PI/2,yaw:0,lens:2400,focus:6,shutter:1/500}
 const render=(shot,u,v)=>{
   const f=sceneFrame(shot.scene,{...shot,aspect,instant:true})
   e.upload(f.geometry,f.dynamic)
   e.set(f.params)
   const hit=e.pick(u,v,640,360,true)
   hit.patch=f.geometry.patches?.[e.pixels[12]]
   return hit
 }
 const u=268,v=174
 const p=render({scene:local,city},u,v)
 if(!p.patch)continue
 assert.equal(p.patch.id,patch.id)
 const id=addressHit(local,p).entity
 assert(startDetail(local,selection(p),undefined,{x:u,y:v,w:640,h:360}))
 for(const locked of [true,false]){
   const resolve=coverage(gate)
   for(const d of [26,82,104,320,348,352,417,352,348,104,26]){
     const s={...local,...cameraPatch(local,{field:d*36/2400,lens:2400,pitch:-90,yaw:0,frameX:u/640-.5,frameY:(180-v)/640},gate)}
     if(!locked)delete s.inspect
     const area=await resolve(s,{},film,signal)
     if(!area.projection)area.city=buildCity(s,detailView(s,1440))
     const hit=render(area,u,v)
     const entity=hit.patch&&addressHit(s,hit).entity
     if(entity!==id||hit.patch?.id!==patch.id)errors.push({id:patch.id,d,locked,entity,actualPatch:hit.patch?.id,kind:hit[5]})
     else picked++
   }
 }
}
console.log({picked,errors:errors.length,first:errors.slice(0,3),last:errors.at(-1)})
assert.equal(errors.length,0)
assert(picked>=44)
