// Interleaved one-thread CPU times on identical public scene-frame packets.
// REPS=9 node tests/reference/meadow-cost.mjs <baseline/dist> dist
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {engine} from '../../dist/world.js'
import {sceneFrame} from '../../dist/scene-frame.js'
import {meadowCases,meadowSetup} from '../meadow-fixture.mjs'
const dirs=process.argv.slice(2)
assert(dirs.length)
const count=+(process.env.REPS||5),file=process.env.SCALAR?'lens-scalar.wasm':'lens.wasm'
const w=+(process.env.WIDTH||192),h=9*w/16
const map=JSON.parse(read('dist/locations/seattle.json'))
const engines=dirs.map(dir=>engine(new WebAssembly.Module(read(join(dir,file)))))
const atlas=read('dist/type.bin')
const setups=await Promise.all(dirs.map(async dir=>{
 if(!process.env.PER_BUILD)return {sceneFrame,meadowSetup}
 const src=p=>import(pathToFileURL(resolve(dir,p)))
 return {sceneFrame:(await src('scene-frame.js')).sceneFrame,
   meadowSetup:(await src('../tests/meadow-fixture.mjs')).meadowSetup}
}))
const results=[]
const median=a=>a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)]
const cpu=process.threadCpuUsage
for(const key of process.env.CASES?.split(' ')||meadowCases){
 const inputs=setups.map(({sceneFrame,meadowSetup},j)=>{
   const {scene,city}=meadowSetup(map,key)
   const {geometry,dynamic,params}=sceneFrame(scene,{aspect:w/h,side:1440,city,bounces:10})
   engines[j].upload(geometry,dynamic,atlas)
   return params
 })
 for(const q of [0,1]){
   const rows=engines.map(()=>[])
   let changed=0,peak=0,errors=0,over=0
   for(let i=0;i<count+2;i++){
     // Animate the field in a fixed packet to isolate kernel work.
     const order=engines.map((_,j)=>j)
     if(i%2)order.reverse()
     const images=[]
     for(const j of order){
       const e=engines[j]
       const frame=inputs[j].slice()
       frame[38]+=i/30
       e.set(frame)
       const start=cpu()
       e.render(w,h,0,h,0,q)
       const {user,system}=cpu(start)
       if(i>=2)rows[j].push((user+system)/1000)
       const pixels=e.pixels.subarray(0,w*h*3)
       assert(pixels.every(Number.isFinite)&&pixels.some(x=>x>0))
       images[j]=pixels
     }
     for(const b of images.slice(1))for(let k=0;k<b.length;k++){
       const d=Math.abs(images[0][k]-b[k])
       if(d)changed++
       if(d>.006)over++
       peak=Math.max(peak,d)
       errors+=d
     }
   }
   const samples=(count+2)*3*w*h*Math.max(1,engines.length-1)
   const mae=errors/samples
   const ms=rows.map(median)
   console.log(key,q?'sharp':'moving',...ms.map(t=>t.toFixed(2)),'ms',changed,samples,'MAE',mae,'peak',peak)
   results.push({key,q,ms,rows,mae,changed,samples,peak,over})
   if(process.env.LIGHT_BUDGET){
     if(q)assert.equal(changed,0)
     else assert(mae<=.0006&&over<=.01*samples&&peak<=.025)
   }
   if(process.env.EXACT)assert.equal(changed,0)
 }
}
console.log(JSON.stringify({dirs,w,h,file,count,results}))
