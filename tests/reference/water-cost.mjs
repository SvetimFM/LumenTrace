// node tests/reference/water-cost.mjs <old/dist> dist
// Interleave identical timed shutter packets on one thread. Infer neither
// GPU throughput nor end-to-end interactive FPS from a strip timing.
import {existsSync,readFileSync as read} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dirs=process.argv.slice(2).map(p=>resolve(p))
assert(dirs.length)
const count=+(process.env.REPS||7),file=process.env.SCALAR?'lens-scalar.wasm':'lens.wasm'
const w=+(process.env.WIDTH||224),h=9*w/16
const cpu=process.threadCpuUsage
const elapsed=start=>{const {user,system}=cpu(start);return (user+system)/1000}
const results=[]
async function load(root){
 const get=name=>import(pathToFileURL(join(root,name+'.js')))
 const {generate,pack,engine}=await get('world')
 const {sceneFrame}=await get('scene-frame')
 const columns=existsSync(join(root,'water.js'))?(await get('water')).packColumns:null
 const {street,buildCity,attach}=await get('streets')
 const {syntheticTile}=await get('pin-terrain')
 const {generateField,frameField}=await get('field')
 const e=engine(new WebAssembly.Module(read(join(root,file))))
 const atlas=read(join(root,'type.bin'))
 function setup(key){
   let scene,city
   if(key==='sea'){
     const home={lat:43.25,lon:-141.4,biome:'sea'}
     attach('open-sea',syntheticTile({home,seed:8322}))
     scene=Object.assign(street('open-sea','Sea','2026-06-14',19.5,0,false),
       {seed:8322,alt:.115,az:.49,pitch:.09,wind:.68,weather:.09,rain:0,lens:33,people:0,traffic:0,wildlife:0})
     city=buildCity(scene)
   }else if(key==='estuary'){
     attach(key,generateField(key,9413))
     scene=frameField(street(key,key,'2026-06-14',20.65),key)
     Object.assign(scene,{seed:9413,pitch:.086})
     city=buildCity(scene)
   }else if(key==='silk')scene=generate(10,14032)
   else if(key==='lagoon')scene=generate(0,48713)
   else scene=generate(4,1558)
   const frame=sceneFrame(scene,{aspect:w/h,side:w,city,bounces:10,quick:true})
   e.upload(frame.geometry,frame.dynamic,atlas)
   const frames=Array.from({length:count+2},(_,i)=>{
     const s={...scene,time:2.142+i/30}
     // Mesh fixed to isolate the cost of the moving free surface.
     const a=pack(s)
     columns?.({...frame,params:a})
     if(scene.type===10)a.set(frame.params.subarray(48,94),48)
     return a
   })
   return (i,q)=>{
     const begin=cpu()
     e.set(frames[i])
     const setup=elapsed(begin)
     const start=cpu()
     e.render(w,h,0,h,0,q)
     const ms=elapsed(start)
     const film=e.pixels.subarray(0,w*h*3)
     assert(film.every(Number.isFinite))
     const mean=film.reduce((sum,v)=>sum+v,0)/film.length
     assert(mean>0)
     return {ms,setup,mean}
   }
 }
 return {setup,bytes:e.pixels.buffer.byteLength}
}
const scenes=await Promise.all(dirs.map(load))
function median(a){return a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)]}
for(const key of (process.env.CASES||'sun lagoon silk sea estuary').split(' ')){
 const queries=scenes.map(s=>s.setup(key))
 for(const quality of [0,1]){
   const rows=scenes.map(()=>[])
   for(let i=0;i<count+2;i++){
     const order=queries.map((_,j)=>j)
     if(i%2)order.reverse()
     for(const j of order){
       const r=queries[j](i,quality)
       if(i>=2)rows[j].push(r)
     }
   }
   const stats=rows.map(records=>Object.fromEntries(['ms','setup','mean'].map(k=>[k,median(records.map(r=>r[k]))])))
   results.push({key,quality,rows,stats})
   console.log(key,quality?'sharp':'moving',...stats.map(t=>t.ms.toFixed(2)),'ms',...stats.map(t=>t.mean.toFixed(4)))
 }
}
console.log(JSON.stringify({dirs,file,w,h,count,bytes:scenes.map(s=>s.bytes),results}))
