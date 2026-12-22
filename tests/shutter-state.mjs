// A cached preview must never supply an earlier pose to an observation
// at a different clock time. Exercise both public request shapes.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate} from '../dist/world.js'
import {observe} from '../dist/observation.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {street,attach,buildCity,moving} from '../dist/streets.js'
import {saveFrame,cloth} from '../dist/drape.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const district=street('seattle','Seattle waterfront')
const city=buildCity(district)
const errors=[]
for(const s of [district,generate(10,2417),generate(7,2417)]){
 const home=saveFrame(s)
 const time=home.time+.37
 const stale=s.type===6?moving(s,city,false,1440):undefined
 const request=observe(s,{time})
 const a=sceneFrame(request,{city})
 const b=sceneFrame(s,{city,time})
 const c=sceneFrame(request,{city,actors:stale})
 const compare=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i])
 for(const [stage,res] of [['direct',b],['cached',c]]){
   const same=compare(a.dynamic,res.dynamic)&&compare(a.params,res.params)
   console.log('scene',s.type,stage,same)
   if(!same)errors.push([s.type,stage])
 }
 assert.deepEqual(saveFrame(s),home)
 const current=sceneFrame(s,{city})
 assert(!compare(current.dynamic,a.dynamic),'Timed pose should advance')
}
assert.deepEqual(errors,[])
// A private Gallery print stays local to the exposure. A new assignment
// on the live solver must not leak into an already open shutter.
const {frameSampler}=await import('../dist/track.js')
const silk=generate(10,941)
silk.photo='local-print'
const first=new Uint8Array([1,2,3,4])
cloth(silk).texture=first
const base=saveFrame(silk)
const sample=frameSampler({room:{scene:silk},base,film:{},signal:new AbortController().signal,
  frames:2,fps:30,poseAt:i=>({time:base.time+i/30})})
cloth(silk).texture=new Uint8Array([5,6,7,8])
for(const i of [0,1]){
 const {scene}=await sample(i)
 const packet=sceneFrame(scene)
 assert.deepEqual(packet.geometry.art,first)
 assert.equal(packet.params[93],1)
 assert(!Object.hasOwn(scene,'texture'))
}

