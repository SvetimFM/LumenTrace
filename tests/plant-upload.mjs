// Measure what a real structured clone would send each worker. A worker
// that skips frames, changes bed counts, or loses its resident buffers
// must produce exactly the same linear film as a fresh, full upload.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {syncWorker} from '../dist/residency.js'
import {engine} from '../dist/world.js'

const {g,city,patch}=waterfrontView()
const rows=[patch,...city.habitat.patches.filter(p=>p.id!==patch.id)].slice(0,8)
const mod=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const reference=engine(mod),resident=engine(mod)
let uploaded=0,full=0,reused=0,calls=0
function worker(){
 return {postMessage(data){
   const {detail,vertices,vertexOffset=0,blocks,actors,planet}=structuredClone(data)
   if(planet)resident.planet(planet)
   if(detail){
     uploaded+=detail.buffer.byteLength+vertices.buffer.byteLength
     if(vertexOffset)reused++
     resident.instance(detail,vertices,vertexOffset)
   }
   if(blocks||actors)resident.upload(blocks,actors)
 }}
}
let w=worker()
for(const [i,n] of [4,4,4,8,8,8,8,2,2,1,2,2,4,4].entries()){
 const s={...g,time:i%3===0?0:i/61}
 const {geometry:world,dynamic,params}=sceneFrame(s,{city,aspect:16/9,side:720,quick:true,available:rows.slice(0,n)})
 assert.equal(world.ids.length,n)
 if(i===5)w=worker()
 if(w.detail!==world.detail||w.vertices!==world.vertices){
   calls++
   full+=world.vertices.byteLength+world.detail.byteLength
 }
 const initial=!w.vertices
 const before=reused
 syncWorker(w,world,dynamic)
 if(initial)assert.equal(reused,before,'A cold worker inherited another worker’s upload')
 reference.upload(world,dynamic)
 reference.set(params);resident.set(params)
 const want=reference.batch(32,18,7,3,0,1)
 const got=resident.batch(32,18,7,3,0,1)
 assert(got.every((v,k)=>v===want[k]),'Changed radiance after partial upload '+i)
}
console.log({calls,reused,uploaded,full,saved:full-uploaded})
assert(reused>=6&&full-uploaded>2350000,'Repeated UV and index tables sent during motion')
