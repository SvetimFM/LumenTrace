// A second track at the current scale must not fall through to the
// district float32 BVH. Compare scene-linear film before and after,
// then cross both ends of the nested address and reopen it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {waterfrontView,sitePick} from './seattle.mjs'
import {throughFixture} from './wet-fixture.mjs'
import {mapleProbe} from './maple-fixture.mjs'
import {startDetail,setField,selection,endField} from '../dist/inspection.js'
import {siteRecord,readSite} from '../dist/site-record.js'
const atlas=read('dist/type.bin')
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const maple=mapleProbe(lens,atlas)
const {g,city}=waterfrontView({time:.4})
const wing={x:248,y:188,w:640,h:360}
const hit=await sitePick(g,city,640,360,248,188)
assert(startDetail(g,selection(hit),undefined,wing))
const copy=(model,city)=>field=>{
 const scene=structuredClone(model)
 setField(scene,field)
 return {scene,city}
}
const probes={maple,wing:copy(g,city),slab:copy(throughFixture(lens,atlas,false).scene),bead:copy(throughFixture(lens,atlas,true).scene)}
const w=128,h=72,x=92,y=23,gate={w,h,x,y,surface:true}
const errors=[]
const room=await nodeRoom(g,w,h,1)
try{
let queries=0
room.rayPick=async()=>{queries++;return lens.pick(x,y,w,h,true)}
const mae=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
// Under electrons the stage turns the specimen upright around the picked
// site. A new site is a new pivot. The camera then follows by less than the
// distance between the two, and the film stays as it is. Nothing turns in a
// drawing or behind glass, where the camera must not move at all.
for(const view of ['probe','model'])for(const [subject,probe] of Object.entries(probes))for(const field of [.000024,2.4e-6,180e-9,8e-9,1.4e-9,.31e-9,13e-15,1.3e-15,endField]){
 const {scene:s,city}=probe(field)
 if(view==='model')s.inspect.view=view
 const still=view==='model'||!!s.inspect.base.through
 const parent=s.inspect.site.id
 const prepare=()=>{
   const packet=sceneFrame(s,{city,aspect:w/h,side:w,bounces:7})
   lens.upload(packet.geometry,packet.dynamic,atlas)
   lens.set(packet.params)
   return packet
 }
 const render=()=>{prepare();return lens.batch(w,h,0,h,0,4).map(v=>v/4)}
 const before=render(),target=[...s.target],{request,geometry,dynamic,params}=prepare()
 const hit=await room.surfacePick(request,null,gate,null,true,5000,geometry,dynamic,params,1)
 assert(hit&&startDetail(s,selection(hit),undefined,gate))
 const after=render(),d=s.inspect,delta=mae(before,after)
 const shift=Math.hypot(...target.map((v,i)=>v-s.target[i]))
 console.log(view,subject,field,delta,shift)
 if(!(d.site.parent===parent&&Math.abs(d.field/field-1)<1e-10&&delta<.0001&&shift<(still?1e-12:field*Math.hypot(x/w-.5,(y-h/2)/w)))){
   errors.push([view,subject,field,delta,shift])
   continue
 }
 const id=d.site.id,entry=siteRecord(s)
 const second=await room.pickAt(s,city,gate)
 assert.equal(second.section?.site.id,id,'Same-pixel second pick')
 const other=await room.pickAt(s,city,{...gate,x:x-1})
 assert.notEqual(other.section?.site.id,id,'Adjacent pixels collapsed')
 for(const invalid of [null,'0.1','0x0','9e8','-0','0'.repeat(128),'99999999999999999999999',2]){
   const temp=structuredClone(entry)
   temp[0][6][1]=invalid
   assert.equal(readSite(s,temp),null)
 }
 assert(entry)
 assert.equal(readSite(s,entry).site.id,id)
 // A different detector shape changes only the presentation. Expose
 // JS rounding on non-binary event coordinates and reverse the excursion.
 const displaced={w:640,h:360,x:.491*640,y:.54*360,surface:true}
 const shiftPick=await room.pickAt(s,city,displaced)
 assert(startDetail(s,selection(shiftPick),undefined,displaced))
 const again=await room.pickAt(s,city,displaced)
 assert.equal(again.section.site.id,d.site.id,'Fractional repeat')
 const back=await room.pickAt(s,city,gate)
 assert.equal(back.section.site.id,id,'Reversible pick on same chart')
 const reopened=readSite(s,JSON.parse(JSON.stringify(entry)))
 Object.assign(d,reopened)
 for(const span of [endField,.002,field]){
   setField(s,span)
   assert.equal(s.inspect.site.id,id)
 }
 assert(mae(before,render())<.0001)
}
assert.deepEqual(errors,[])
assert.equal(queries,0)
}finally{await closeRoom()}
