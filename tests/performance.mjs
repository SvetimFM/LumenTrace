// Exercise the exact upload paths at both extremes, including camera pickup,
// curved glass, map/date changes, zero overlap and misaligned texture rows.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {textureRange,textureUploader,syncWorker} from '../dist/residency.js'
import {street,attach,buildCity,cameraTree,moving,detailView} from '../dist/streets.js'
import {engine,formats,pack} from '../dist/world.js'
const wasm=new WebAssembly.Module(read('dist/lens.wasm'))
const atlas=read('dist/type.bin')
const main=engine(wasm),worker=engine(wasm)
for(const e of [worker,main])e.upload(null,null,atlas)
let workers=0,glBytes=0,old=0
const w={postMessage(message){
 const m=structuredClone(message)
 if(m.blocks)workers+=m.blocks.byteLength
 if(m.traversal)workers+=m.traversal.buffer.byteLength
 worker.upload(m.blocks,m.actors)
 if(m.offset!==undefined)worker.setTraversal(m.offset,m.traversal)
}}
const textures=[new Float32Array(1024*352*4),new Float32Array(1024*44*4)]
let target=textures[0]
const gl={texSubImage2D(_,level,x,y,width,height,format,type,src,offset){
 assert.equal(level,0);assert(x+width<=1024&&width>0&&height>0)
 if(target===textures[0])glBytes+=width*height*16
 for(let row=0;row<height;row++){
   const start=offset+row*width*4
   target.set(src.subarray(start,start+width*4),4*((row+y)*1024+x))
 }
}}
const upload=textureUploader(gl,(i,t)=>target=t,textures)
for(const start of [0,4,16,2000,4092,4096,4100]){
 for(const size of [4,8,4092,4096,40960]){
   const bytes=Float32Array.from({length:size},(_,i)=>1+i)
   target.fill(-1);textureRange(gl,bytes,start)
   assert.deepEqual(target.subarray(start,start+size),bytes)
   if(start)assert.equal(target[start-1],-1)
   assert.equal(target[start+size],-1)
 }
}
glBytes=0
const key='tokyo'
attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
const s=street(key,'Shibuya','2026-06-14',20.5)
const city=buildCity(s,detailView({...s,lens:2400})),base=city.static
const dyn=moving(s,city,true)
const start=base.slice(0,4)
let frames=0
for(const lens of [6,24,50,85,250,600,1200,2400]){
 for(const walking of [true,false]){
   const scene={...s,lens,yaw:s.yaw+.23*frames++,focus:22,stop:8,sensor:frames%formats.length}
   if(lens===250)scene.optic=3
   const split=cameraTree(base,scene,formats[scene.sensor],walking,true)
   const expected=cameraTree(base,scene,formats[scene.sensor],walking)
   old+=expected.byteLength
   upload(split,dyn);syncWorker(w,split,dyn)
   const before=glBytes+workers
   upload(split,dyn);syncWorker(w,split,dyn)
   assert.equal(glBytes+workers,before)
   assert.deepEqual(textures[0].subarray(0,expected.length),expected)
   assert.deepEqual(textures[1].subarray(0,dyn.length),dyn)
   main.upload(expected,dyn)
   for(const e of [worker,main]){e.set(pack(scene));e.render(46,32,0,32,0,walking?0:1)}
   assert.deepEqual(worker.pixels.subarray(0,46*32*3),main.pixels.subarray(0,46*32*3))
   if(walking){
     // Picking while moving needs the complete base, then restore traversal.
     upload(base,dyn);syncWorker(w,base,dyn)
     assert.deepEqual(textures[0].subarray(0,base.length),base)
     main.upload(base);assert.deepEqual(worker.pick(23,16,46,32),main.pick(23,16,46,32))
   }
 }
}
assert.deepEqual(base.subarray(0,4),start)
assert(glBytes<old/2&&workers<old/2)
console.log(frames+' camera packets (6–2400 mm):',Math.round(old/1024),'KiB contiguous,',Math.round(workers/1024),'KiB per worker,',Math.round(glBytes/1024),'KiB WebGL. Static transfer saving',Math.round((1-glBytes/old)*100)+'%. WASM renders and texture bytes match.')

// Force a view refinement to return after a second LOD was requested. A
// cache entry from an old camera cell may speed up a return trip, but never
// replace the active view until its map identity, date and detail all match.
const jobs=[]
globalThis.Worker=class{
 postMessage({id,job}){
   jobs.push({job,resolve:()=>this.onmessage({data:{id,value:{...city,view:job.view}}})})
 }
}
globalThis.devicePixelRatio=1
const {Darkroom}=await import('../dist/darkroom.js')
const {geometryID}=await import('../dist/stream.js')
const {places}=await import('../dist/streets.js')
const room=new Darkroom({clientWidth:1440,clientHeight:900,getContext:()=>({})},()=>{})
const scene={...s,lens:2400}
Object.assign(room,{motion:{hidden:true},glCanvas:{hidden:true},live:{hidden:true},gpu:{canPresent:true},
  mapData:places.get(key),district:geometryID(scene),begin(){this.quick=this.next.quick;this.next=null}})
room.installView(room.district,city)
const update=lens=>{scene.lens=lens;room.update(scene,true)}
update(6);update(24)
assert.equal(jobs.length,1)
const flush=()=>new Promise(ok=>setImmediate(ok))
jobs.shift().resolve();await flush()
assert.equal(room.city.view.key,city.view.key)
assert.equal(jobs.length,1)
assert.equal(jobs[0].job.view.key,detailView(scene).key)
jobs.shift().resolve();await flush()
assert.equal(room.city.view.key,detailView(scene).key)
update(6)
assert.equal(room.city.view.key,detailView(scene).key)
assert.equal(jobs.length,0)
assert(room.viewBytes<=room.viewBudget)
const oldView=room.city,prior=scene.date
update(50);assert.equal(jobs.length,1)
scene.date='2026-01-08';room.update(scene,true)
assert.notEqual(room.city,oldView)
const winter=room.city
jobs.shift().resolve();await flush()
assert.equal(room.city,winter)
assert(room.cityKey.includes(scene.date)&&!room.cityKey.includes(prior))
console.log('Pending detail requests coalesced, adjacent view reused and stale summer result rejected in winter.')
