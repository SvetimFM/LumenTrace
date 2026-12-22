// Pick on the original transmitted ray using a real trace worker, hand
// the address through the editor, serialization and the shutter clock.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {throughFixture} from './wet-fixture.mjs'
import {addressHit,resolveSite} from '../dist/surface-site.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {siteRecord,readSite} from '../dist/site-record.js'
import {engine,glass,generate,object} from '../dist/world.js'
import {mountWindow} from '../dist/window-frame.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import {linkTo,restoreLink} from '../dist/share.js'
const camera=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const atlas=readFileSync('dist/type.bin'),room=await nodeRoom(generate(13,8322),320,180,2)
try{
 for(const bead of [false,true]){
   const {scene:s,gate}=throughFixture(camera,atlas,bead,1)
   const expected=s.inspect.site.id
   const width=s.inspect.field
   const base=structuredClone(s)
   delete base.inspect
   Object.assign(base,s.inspect.home)
   const front=await room.pickAt(base,null,{...gate,surface:true})
   assert.equal(front[5],bead?62:61)
   const hit=await room.pickAt(base,null,gate)
   assert.equal(addressHit(base,hit).id,expected)
   assert(startDetail(base,selection(hit),undefined,gate))
   setField(base,.00041)
   const record=JSON.parse(JSON.stringify(siteRecord(base)))
   const copy=readSite(base,record)
   assert.equal(copy.site.id,expected)
   assert.deepEqual(copy.base.through,base.inspect.base.through)
   assert.equal(siteRecord({...base,paneSite:{...base.paneSite,privatePin:true}}),null)
   const restore=structuredClone(base)
   setField(restore,width)
   const again=await room.pickAt(restore,null,gate)
   assert.equal(addressHit(restore,again).id,expected)
   // The lamp moves laterally. Follow the identical material point.
   const moved=base.paneSite.objects[0]
   delete base.paneSite.journal
   moved.x+=.002
   setField(base,width/2)
   const subject=await room.pickAt(base,null,gate)
   const slip=Math.hypot(...resolveSite(base,base.inspect.site).map((v,i)=>v-subject[i+2]))*1920/base.inspect.field
   console.log(bead?'Bead':'Slab',subject[0],slip,expected)
   assert.equal(subject[0],0)
   assert(slip<1,'moving lamp slip '+slip)
 }
 const g=await fieldDestination('quay',8220,'2026-06-14',20)
 const city=takeMesh(g)
 Object.assign(g,{target:[0,55,0],yaw:0,pitch:0,distance:0,objects:[object(.006,55,2,.26,0,'Gold')]})
 let tested=0
 const gate={x:163.25,y:90,w:320,h:180}
 for(let optic=0;optic<=5;optic++){
   const origin=mountWindow(Object.assign(generate(13,13130),{optic,density:0,sheet:0,lens:optic?glass[optic][1]:85,
      stop:11,focus:2,tilt:0,dabs:[],time:0}),g,city)
   const s=structuredClone(origin)
   const hit=await room.pickAt(s,null,gate)
   assert.equal(hit[0],0)
   assert(startDetail(s,selection(hit),undefined,gate))
   const field=s.inspect.field
   for(const f of [.85,.2,.05]){
     setField(s,field*f)
     const p=await room.pickAt(s,null,gate)
     const drift=Math.hypot(...s.inspect.point.map((v,i)=>v-p[i+2]))*1920/s.inspect.field
     console.log('Lens',optic,f,drift)
     assert(drift<1,'transmission through prime '+optic+' drift '+drift)
   }
   const url=linkTo(s,'https://example.test/')
   assert(url,'Missing public pane link for lens '+optic)
   const restored=restoreLink(origin,new URL(url).hash)
   assert.equal(restored.inspect?.site.id,s.inspect.site.id)
   assert.deepEqual(restored.inspect.base.through,s.inspect.base.through)
   tested++
 }
 console.log(tested,'pane links checked')
}finally{await closeRoom()}
