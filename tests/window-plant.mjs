import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {attachGlass} from './window-plant-fixture.mjs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,setField,selection} from '../dist/inspection.js'
import {resolveSupport,addressHit} from '../dist/surface-site.js'
import {paneBasis} from '../dist/window-frame.js'
import {advanceTo} from '../dist/clock.js'

const home=waterfrontView()
const cameras=['lens','lens-scalar'].map(key=>engine(new WebAssembly.Module(readFileSync('dist/'+key+'.wasm'))))
const w=640,h=360,x=w/2,y=h/2,aspect=w/h
const failures=[]
let visits=0,peak=0,energy=0,worst=0,first
for(const lens of cameras)for(const bead of [false,true]){
 const {ground,scene:s,city}=attachGlass(home,bead)
 const expose=(s,quick=false)=>{
   const {geometry,dynamic,params}=sceneFrame(s,{city,aspect,quick,bounces:8})
   lens.upload(geometry,dynamic)
   lens.set(params)
   return lens.pick(x,y,w,h)
 }
 const direct=addressHit(ground,expose(ground))
 assert(direct.wing)
 const through=expose(s)
 assert.equal(lens.pick(x,y,w,h,true)[5],bead?62:61)
 const chosen=through[0]!==-2&&addressHit(s,through)
 console.log({bead,kind:through[5],expected:direct.id,id:chosen?.id,patch:through.patch?.id})
 if(!chosen?.wing||!chosen?.district||chosen.patch?.id!==home.patch.id){
   failures.push([bead,through[5],through[9],chosen?.id])
   continue
 }
 assert.equal(direct.entity,chosen.entity)
 // No refraction or lateral shift at normal incidence. A real bead
 // changes the ray and should change its surface address.
 if(bead)assert.notEqual(direct.id,chosen.id)
 else assert.equal(direct.id,chosen.id,'Clear glass shifted a straight ray')
 assert(startDetail(s,selection(through),undefined,{x,y,w,h}))
 const lock=s.inspect.site.id
 const gate=s.inspect.field
 assert(s.inspect.base.through)
 for(const time of [0,.0001,.001,.005,.025,.094,0]){
   advanceTo(s,time)
   for(const field of [gate,4e-3,88e-6,12e-6,2.4e-9,6.5e-16,gate]){
     setField(s,field)
     assert(Math.abs(s.inspect.field/field-1)<1e-10)
     assert.equal(s.inspect.site.id,lock)
     const motion=resolveSupport({...ground,time},chosen)
     const reference=paneBasis(ground).toPane(motion)
     const delta=Math.hypot(...resolveSupport(s,chosen).map((v,i)=>v-reference[i]))
     peak=Math.max(peak,delta)
     visits++
     // Conservatively include depth in the actual exit-ray error.
     // A 1920-pixel gate is the acceptance width at each scale.
     if(field>=12e-6){
       const check=expose(s)
       const error=check.patch?.id===home.patch.id?
         Math.hypot(...s.inspect.point.map((v,i)=>v-check[i+2]))*1920/field:Infinity
       if(error>1)first??={bead,field,time,error}
       worst=Math.max(error,worst)
     }
     if(field===gate||field===88e-6){
       const rgb=lens.batch(64,36,17,2,0,2)
       assert(rgb.every(v=>Number.isFinite(v)&&v>=0))
       energy+=rgb.reduce((a,b)=>a+b,0)
     }
   }
 }
}
console.log({visits,peak,energy,failures,worst,first})
assert.equal(failures.length,0,'Rain Glass replaced a resolved living subject with a proxy')
assert(peak<1e-9&&energy>0)

assert(worst<=1,'Moving refracted wing slipped more than a pixel')
