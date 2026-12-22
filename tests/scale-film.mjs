import assert from 'node:assert/strict'
import {readFileSync as read, writeFileSync} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {selection,startDetail,setField,detailSpan} from '../dist/inspection.js'
import {pathFor} from '../dist/agent-camera.js'
const forest=await forestProbe(),atlas=read('dist/type.bin')
const samples=2
for(const wasm of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(read('dist/'+wasm+'.wasm'))),s=forest('Bark')
 const {city}=inspectFrame(e,atlas,s)
 const x=355,y=130,w=140,h=72
 const chosen=selection(e.pick(x,y,700,360))
 assert.equal(chosen.name,'Bark')
 startDetail(s,chosen,undefined,{x,y,w:700,h:360})
 const home=structuredClone(s)
 const take=pathFor(home,false,{keyframes:[{at:1,field:6.5e-16},{at:2,field:s.inspect.field}],duration:2,easing:'linear'},65)
 for(let i=0;i<=64;i++){
   const t=1-Math.abs(32-i)/32,p=take(i)
   const field=s.inspect.field*(6.5e-16/s.inspect.field)**t
   assert(Math.abs(p.inspect.field/field-1)<1e-9)
   assert.equal(p.inspect.site.id,s.inspect.site.id)
 }
 const fields=[4000000,1000000,250000,60000,18000,4000,180,2.4,.31,.001,.000013,.0000026,.00000065]
 let first,previous
 for(const nm of [...fields,fields[0]]){
   setField(s,nm*1e-9)
   assert(Math.abs(detailSpan(s,w,h)*1e6/nm-1)<1e-9)
   const frame=sceneFrame(s,{city,aspect:w/h})
   const {geometry,dynamic,params}=frame
   e.upload(geometry,dynamic,atlas);e.set(params)
   const a=e.batch(w,h,0,h,0,samples)
   const mean=a.reduce((t,v)=>t+v,0)/a.length
   const rms=Math.sqrt(a.reduce((t,v,i)=>t+(i>=3?v-a[i-3]:0)**2,0)/a.length)
   console.log(wasm,nm,'nm, mean',mean.toPrecision(4),'edge RMS',rms.toPrecision(4))
   assert(a.every(Number.isFinite))
   if(previous)assert.notDeepEqual(a,previous,'Scale returned identical pixels at '+nm+' nm')
   previous=a
   if(nm===fields[0]){if(first)assert.deepEqual(a,first);first=a}
   if(process.argv[2]&&wasm==='lens'){
     const image=new Uint8ClampedArray(4*w*h)
     develop(image,a,w,h,samples,s)
     writeFileSync(process.argv[2]+'/'+fields.indexOf(nm)+'.rgba',image)
   }
   assert(rms>.0004,'Lost spatial structure at '+nm+' nm')
 }
}
