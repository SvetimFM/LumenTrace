// Exercise the exact upload paths at both extremes, including camera pickup,
// curved glass, map/date changes, zero overlap and worker storage reuse.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
// The scene modules import stream.js transitively. Install the delayed
// worker before it chooses the execution mode for this process.
const jobs=[]
globalThis.Worker=class{
 postMessage({id,job}){
   assert.equal(job.kind,'mesh')
   jobs.push({job,
     resolve:()=>this.onmessage({data:{id,value:{...city,geometryID:geometryID(job.scene),view:job.view}}}),
     fail:()=>this.onmessage({data:{id,error:'Simulated failed worker'}})
   })
 }
}
const {syncWorker}=await import('../dist/residency.js')
const {street,attach,places,buildCity,cameraTree,moving,detailView}=await import('../dist/streets.js')
const {engine,formats,pack}=await import('../dist/world.js')
const wasm=new WebAssembly.Module(read('dist/lens.wasm'))
const atlas=read('dist/type.bin')
const main=engine(wasm),worker=engine(wasm)
for(const e of [worker,main])e.upload(null,null,atlas)
let workers=0,old=0
const w={postMessage(message){
 const m=structuredClone(message)
 if(m.blocks)workers+=m.blocks.byteLength
 if(m.traversal)workers+=m.traversal.buffer.byteLength
 worker.upload(m.blocks,m.actors)
 if(m.offset!==undefined)worker.setTraversal(m.offset,m.traversal)
}}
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
   syncWorker(w,split,dyn)
   const before=workers
   syncWorker(w,split,dyn)
   assert.equal(workers,before)
   main.upload(expected,dyn)
   for(const e of [worker,main]){e.set(pack(scene));e.render(46,32,0,32,0,walking?0:1)}
   assert.deepEqual(worker.pixels.subarray(0,46*32*3),main.pixels.subarray(0,46*32*3))
   if(walking){
     // Picking while moving needs the complete base, then restore traversal.
     syncWorker(w,base,dyn)
     main.upload(base);assert.deepEqual(worker.pick(23,16,46,32),main.pick(23,16,46,32))
   }
 }
}
assert.deepEqual(base.subarray(0,4),start)
assert(workers<old/2)
console.log(frames+' camera packets (6–2400 mm):',Math.round(old/1024),'KiB contiguous,',Math.round(workers/1024),'KiB per worker. WASM renders match.')

// Force a view refinement to return after a second LOD was requested. A
// cache entry from an old camera cell may speed up a return trip, but never
// replace the active view until its map identity, date and detail all match.
globalThis.devicePixelRatio=1
const {Darkroom}=await import('../dist/darkroom.js')
const {geometryID,resolveDistrict}=await import('../dist/stream.js')
const room=new Darkroom({clientWidth:1440,clientHeight:900,getContext:()=>({})},()=>{})
const scene={...s,lens:2400}
// Exercise the mesh queue in isolation. The separate plant-stream
// test delays real worker responses and verifies the leaf cache.
Object.assign(room,{plantFallback:true,live:{hidden:true},gpu:{canPresent:true},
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
// At the common optical footprint 50 mm can reuse the 2400 mm tier.
// Request a genuinely cold medium tier, then click before it is ready.
update(50)
assert.equal(room.city.view.key,detailView(scene).key)
assert.equal(jobs.length,0)
update(12)
const expected=detailView(scene).key
assert.notEqual(expected,room.city.view.key)
const hits=[]
room.surfacePick=async (request,city,gate)=>{
 hits.push([request.frame.camera.lens,city.view.key,gate.x,gate.y]);return {}
}
room.refine({action:'start',samples:31,x:.35,y:.7})
const picked=room.pick(77,33)
const controller=new AbortController()
const film=resolveDistrict(scene,room.city,new AbortController().signal)
const cancelled=assert.rejects(resolveDistrict(scene,room.city,controller.signal),{name:'AbortError'})
controller.abort()
await flush()
assert.equal(hits.length,0,'Issued a permanent hit against a draft')
assert.equal(jobs.length,1,'Pick, settle and both shutters should await one mesh')
assert.equal(room.quick,true)
assert.equal(room.refine().loading,true)
jobs.shift().resolve()
await cancelled
await picked;await flush()
assert.equal(await film,room.city)
assert.deepEqual(hits,[[12,expected,77,33]])
assert.equal(room.city.view.key,expected)
assert.equal(room.quick,false)
assert.equal(room.goal.limit,31)
assert.equal(room.refine().loading,false)
assert.deepEqual(room.goal.region,{x:.35,y:.7,radius:.18})
const oldView=room.city,prior=scene.date
scene.target=scene.target.slice()
scene.target[0]+=96
update(50);assert.equal(jobs.length,1)
scene.date='2026-01-08';room.update(scene,true)
assert.notEqual(room.city,oldView)
const winter=room.city
jobs.shift().resolve();await flush()
assert.equal(room.city,winter)
assert(room.cityKey.includes(scene.date)&&!room.cityKey.includes(prior))
console.log('Pending detail requests coalesced, adjacent view reused and stale summer result rejected in winter.')

// Applying and restoring the shipped desktop preset must resize the same
// cache reported by the walk benchmark, including after a mobile profile.
for(const mib of [8,16,8]){
 room.viewBudget=mib*1024**2
 assert.equal(room.viewBudget,mib*1024**2)
 assert(room.viewBytes<=room.viewBudget)
 assert(room.viewCount>0&&room.viewCount<=4)
}

// A failed worker plus a failed local rebuild must leave a valid draft,
// never a completed exposure or a permanently pending refinement. A new
// request can recover without reloading the page or changing the camera.
{
 const old=room.city
 const errors=[]
 room.feedback=(name,value)=>{if(name==='geometryError')errors.push(value)}
 scene.target[0]+=144
 update(15)
 room.refine({action:'start',samples:5})
 assert.equal(jobs.length,1)
 assert(room.refine().loading)
 const warn=console.warn,map=places.get(key),{roads}=map
 try{
   console.warn=()=>{}
   map.roads=null
   jobs.shift().fail()
   await flush()
 }finally{console.warn=warn;map.roads=roads}
 const failed=room.refine()
 assert(!failed.loading,'Stuck indefinitely after worker and fallback both failed')
 assert.equal(failed.status,'failed')
 assert.equal(failed.samples,0)
 assert.equal(errors.length,1)
 assert.equal(room.city,old)
 assert(!room.pendingGoal&&!room.goal)
 room.refine({action:'start',samples:5})
 assert.equal(jobs.length,1)
 const done=jobs.shift()
 done.resolve()
 await flush()
 assert(!room.refine().loading)
 assert.equal(room.goal.limit,5)
 assert.equal(room.city.view.key,detailView(scene).key)
}
