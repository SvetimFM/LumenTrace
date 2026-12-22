// Every physical tree has one root key. Neither a nearby tree nor a
// replacement BVH leaf is a sufficient identifier.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {forestProbe} from './inspection-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {buildCity,detailView} from '../dist/streets.js'
import {addressHit} from '../dist/surface-site.js'
import {startDetail,selection} from '../dist/inspection.js'

const fixture=await forestProbe(),s=fixture('Bark')
const w=640,h=360,gate={x:320,y:180,w,h,surface:true}
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const city=buildCity(s,detailView(s,1440))
const room=await nodeRoom(s,w,h,2)
const stems=new Map(),leaves=new Map(),errors=[]
try{
 const b=city.static
 for(let i=b[1];i<b.length&&stems.size<16;i+=16){
   if(b[i+3]!==9||b[i+10]!==127||b[i+4]<.06||b[i+5]<.15)continue
   const [x,y,z]=b.subarray(i,i+3)
   const k=b[i+9]
   if(Math.hypot(x,z)>60)continue
   const eye={...s,lens:95,target:[x,y,z-1],yaw:0,pitch:0}
   const {geometry,dynamic,params}=sceneFrame(eye,{city,aspect:w/h})
   lens.upload(geometry,dynamic)
   lens.set(params)
   const hit=lens.pick(gate.x,gate.y,w,h,true)
   if(hit[5]!==9||hit[9]!==127||Math.abs(hit[4]-z)>.23)continue
   const site=addressHit(eye,hit)
   const prev=stems.get(k)
   if(prev!=null&&site.entity!==prev)errors.push('stem')
   stems.set(k,site.entity)
   if(!leaves.has(site.entity)){
     const worker=await room.pickAt(eye,city,gate)
     const other=addressHit(eye,worker)
     const fine=buildCity(eye,detailView({...eye,inspect:{point:hit.slice(2,5),site}},3840))
     const frame=sceneFrame(eye,{city:fine,aspect:w/h})
     lens.upload(frame.geometry,frame.dynamic)
     lens.set(frame.params)
     const under=lens.pick(gate.x,gate.y,w,h,true)
     assert.equal(addressHit(eye,under).id,other.id,'Worker must identify nearest fine surface')
     leaves.set(site.entity,other.id)
     assert(startDetail(eye,selection(worker),undefined,gate))
     for(const side of [288,3200]){
       const next=buildCity(eye,detailView(eye,side))
       const sample=await room.pickAt(eye,next,gate)
       const match=addressHit(eye,sample)
       if(match.entity!==other.entity||match.id!==other.id)errors.push([side,other.id,match.id])
     }
   }
 }
 console.log({trees:stems.size,entities:new Set(stems.values()).size,errors:errors.slice(0,4)})
 assert(stems.size>=3)
 assert.equal(stems.size,new Set(stems.values()).size,'Different trees share an entity')
 assert.equal(errors.length,0)
}finally{await closeRoom()}
