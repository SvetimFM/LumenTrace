// Two neighbouring f32 fields differ by <0.001 output pixels. The
// strict 0.002 linear tolerance comes from the pre-migration plan.
// Cover every physical gate on both an objective and a free camera.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {readSlide} from '../dist/matter.js'
import {compositions} from '../dist/composition.js'
import {edgeOf,entryField} from '../dist/matter-depth.js'
import {specimenScene} from '../dist/specimen.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {startDetail,selection,setField} from '../dist/inspection.js'
const w=80,h=48,n=2,atlas=read('dist/type.bin')
const e=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const failures=[],peaks={}
function sample(s,city){
 const f=sceneFrame(s,{city,aspect:w/h})
 if(f.params[1280]>0&&f.params[1280]<4e-8){
   const packet=f.params
   assert.equal(packet[1565],1,'Missing registered lattice')
   const [a,b,c,d]=packet.slice(1568,1572)
   assert(a*d-b*c>0,'Degenerate or mirrored lattice')
 }
 e.upload(f.geometry,f.dynamic,atlas)
 e.set(f.params)
 return e.batch(w,h,0,h,0,n).slice()
}
function sweep(name,draw,edges){
 for(const nm of edges){
   const m=draw(nm*1.000001),l=draw(nm*.999999)
   let mae=0,energy=0
   for(let i=0;i<m.length;i++){
     const delta=(m[i]-l[i])/(n*m.length)
     mae+=Math.abs(delta);energy+=delta
   }
   const worst=peaks[nm]?.mae??-1
   if(mae>worst)peaks[nm]={name,mae,energy}
   if(!(mae<.002))failures.push([name,nm,mae])
 }
}
const edges=[450,40,.18*w,.108*w,.00009*w,8.5,1.45,.48,.1,.008,.0001,.000052,.0000044,.00000194,.0000016]
// Every slide with one of the first materials, then every other material.
const slides=[...Array.from({length:9},(_,i)=>[i,i%6]),...compositions.map((_,id)=>[2,id]).slice(6)]
for(const [i,material] of slides){
 const m=readSlide('https://example.test/?slide='+i+'&seed=8322&material='+material)
 m.z=edgeOf(m)
 const entry=entryField(m,w,h)
 sweep('slide'+i+' '+compositions[material].name,nm=>{
   const s={...m,z:m.z-Math.max(0,Math.log2(nm/entry)),deep:nm<entry?{entry,nm,x:0,y:0}:null}
   return sample(specimenScene(s))
 },[entry,entry/4,...edges])
}
const bark=(await forestProbe())('Bark')
const {city}=inspectFrame(e,atlas,bark)
const x=355,y=130
assert(startDetail(bark,selection(e.pick(x,y,700,360)),undefined,{x,y,w:700,h:360}))
sweep('bark',nm=>{setField(bark,nm*1e-9);return sample(bark,city)},[8e7,4e6,12e4,3e4,...edges])
console.log('Worst paired linear difference by field in nm',peaks)
assert.deepEqual(failures,[])
