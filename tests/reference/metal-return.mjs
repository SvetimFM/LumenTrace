// Match the adapter's Gold and Crystal cases. Compare identical
// observations across independently built WASM kernels.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {engine,object} from '../../dist/world.js'
import {sceneFrame} from '../../dist/scene-frame.js'
import {selection,startDetail,setField} from '../../dist/inspection.js'
import {waterfrontView} from '../seattle.mjs'

const {g,city}=waterfrontView()
const w=128,h=72,n=4
const atlas=read('dist/type.bin')
const binaries=process.argv.slice(2).map(file=>engine(new WebAssembly.Module(read(file))))
assert(binaries.length)
const average=(a,b)=>a.reduce((s,t,i)=>s+Math.abs(t-(b?.[i]||0)),0)/a.length
const peak=(a,b)=>a.reduce((s,t,i)=>Math.max(s,Math.abs(t-b[i])),0)
for(const name of ['Gold','Crystal']){
 if(process.env.ISOLATE&&name!=='Gold')continue
 const submitted=Object.assign(structuredClone(g),{target:[0,85,0],pitch:0,yaw:0,distance:0,lens:110,
   objects:[Object.assign(object(0,85,2,.36,0,name),{rough:0})]})
 const lift=s=>sceneFrame(s,{city,aspect:w/h})
 const upload=({geometry,dynamic,params},e)=>{
   e.upload(geometry,dynamic,atlas)
   e.set(params)
 }
 const scene=lift(submitted)
 const x=w*.55,y=h/2
 const spots=binaries.map(e=>{
   upload(scene,e)
   const hit=e.pick(x,y,w,h)
   const s=structuredClone(submitted)
   assert(startDetail(s,selection(hit),undefined,{x,y,w,h})&&hit[0]===0)
   setField(s,86e-6)
   console.log(name,'pick',[...hit.slice(0,10)].join(' '),'obs',s.inspect.site.id,...s.target)
   return lift(s)
 })
 for(const [trial,frame] of spots.entries()){
   if(trial&&spots.slice(0,trial).some(q=>q.params.every((v,i)=>v===frame.params[i]||v!==v&&q.params[i]!==q.params[i])))continue
   if(trial&&process.env.ISOLATE)continue
   const original=frame.params
   console.log('pose',original.slice(27,37).join(' '),'field',original[1280],original[1394],...original.subarray(1281,1291))
   for(const k of process.env.ISOLATE?['normal','relay','off','key','lamina','lens','sun','sky','micro','coarse','chart','air']:[10,1,2]){
     const params=original.slice()
     params[1032]=+k||1
     if(k==='relay')params[1402]=0
     if(k==='off')params[1402]=params[1280]=0
     if(k==='key')params[1280]=0
     if(k==='lamina')params[1283]=0
     if(k==='lens')params[34]=1e10
     if(k==='sun')params[1098]=0
     if(k==='sky')params[6]=0
     if(k==='micro')params[1280]=4.3e-6
     if(k==='coarse')params[1280]=643e-6
     if(k==='chart')params[1389]=0
     if(k==='air')params[1291]=0
     let ref
     for(const [b,lens] of binaries.entries()){
       upload({...frame,params},lens)
       const film=lens.batch(w,h,0,h,0,n).map(v=>v/n)
       assert(film.every(Number.isFinite))
       ref??=film
       console.log(name,trial,k,b,average(film),'MAE',average(film,ref),'peak',peak(film,ref))
       if(process.env.EXACT)assert.deepEqual(film,ref)
     }
   }
 }
}
