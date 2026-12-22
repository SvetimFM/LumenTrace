// Stop following a wing and continue in the district, with or without
// a preceding geographic leg. A change of coordinates is not a cut.
import assert from 'node:assert/strict'
import {waterfrontView,sitePick} from './seattle.mjs'
import {selection,startDetail,detailZoom,setField} from '../dist/inspection.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {observe} from '../dist/observation.js'
import {places} from '../dist/streets.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
const width=640,height=360,aspect=width/height,gate={width,height}
const {g,city}=waterfrontView({time:.4})
const x=248,y=188
const hit=await sitePick(g,city,width,height,x,y)
assert(startDetail(g,selection(hit),undefined,{x,y,w:width,h:height}))
detailZoom(g,0,true)
const id=g.inspect.site.id
const target=[-155,1.72,-216],duration=7,fps=48,frames=fps*duration
const signal=AbortSignal.timeout(60000)
const pointScale=({frame,scene:s})=>{
 const [v]=frameBasis(s),eye=lensCentre(s),point=g.inspect.point
 const depth=point.reduce((sum,n,j)=>sum+(n-eye[j])*v[j],0)
 return depth/frame.camera.scale
}
const stats=[]
for(const speed of [0,.05])for(const initial of [false,true])for(const move of [
 {position:target,yaw:-40,pitch:-12,lens:38,focus:6},{altitude:9}
]){
 const base=structuredClone(g)
 const first=initial?0:1,field=6.5e-16
 if(initial)setField(base,field)
 const plan={speed,duration,fps,easing:'linear',keyframes:[
   ...initial?[]:[{at:first,field}],{at:6,...move}]}
 const film={ground:{city,map:places.get(g.key)},side:960}
 const sample=frameSampler({room:{scene:base},base,film,signal,frames,fps,...captureTrack(base,plan,frames,gate)})
 async function read(i){
   const {scene}=await sample(i)
   return {scene,frame:observe(scene,{aspect}).frame}
 }
 let last,peak=0,lastField,hand
 for(let i=first*fps;i<=6*fps;i++){
   const p=await read(i),{frame,scene}=p
   if(i===first*fps){
     assert.equal(frame.site?.id,id,'lost the patch on the first instant of a release')
     assert(Math.abs(frame.field/field-1)<1e-9)
     const a=await read(i+1e-9)
     assert(Math.abs(a.frame.field/field-1)<1e-8,'first shutter jumped')
   }
   if(last?.scene.inspect){
     if(!scene.inspect)hand=i
     if(!speed){
       const width=pointScale(p)
       peak=Math.max(peak,Math.abs(Math.log2(width/lastField)))
     }
   }
   last=p;lastField=pointScale(p)
 }
 // Detect translations perpendicular to the viewing direction too.
 let a=hand-1,b=hand
 for(let j=0;j<25;j++){
   const t=(a+b)*.5
   if((await read(t)).scene.inspect)a=t
   else b=t
 }
 const p=(await read(a)).frame.camera,q=(await read(b)).frame.camera
 const offset=Math.hypot(...p.eye.map((n,i)=>n-q.eye[i]))
 const rotation=Math.hypot(...p.basis.flat().map((n,i)=>n-q.basis.flat()[i]))
 assert(offset<1e-6&&rotation<1e-7,'release jumped '+offset+' m or '+rotation+' on '+JSON.stringify(move))
 assert(Math.abs(p.focus/q.focus-1)<1e-6&&Math.abs(p.scale/q.scale-1)<1e-6,'lens shifted')
 assert(hand>first*fps&&hand<=6*fps)
 assert(!last.scene.inspect)
 if(move.position)assert(Math.hypot(...last.frame.camera.eye.map((v,i)=>v-target[i]))<1e-6)
 else assert(Math.abs(last.frame.camera.eye[1]-9)<1e-7)
 const prior=await read(first*fps)
 assert.equal(prior.frame.site.id,id)
 assert(peak<.6,'uncommanded field step '+peak+' stops')
 assert(last.scene.time===g.time+speed*6)
 stats.push({initial,speed,hand,peak,offset,rotation})
}
console.log(stats)
