// Delay each actual worker reply. A late topology must not replace the
// latest view. A simultaneous film and preview share the cold request.
import assert from 'node:assert/strict'
import {Worker as Thread,isMainThread,parentPort} from 'node:worker_threads'
import {readFileSync as read} from 'node:fs'
if(!isMainThread){
 globalThis.self=globalThis
 globalThis.postMessage=(m,b)=>parentPort.postMessage(m,b)
 await import('../dist/district-worker.js')
 parentPort.on('message',data=>onmessage({data}))
}else{
 let thread,requests=0
 const releases=[]
 globalThis.Worker=class{
   constructor(path){
     assert(path.endsWith('district-worker.js'))
     thread=new Thread(new URL(import.meta.url))
     thread.on('message',data=>releases.push(()=>this.onmessage({data})))
     thread.on('error',e=>{throw e})
   }
   postMessage(data){
     assert.equal(data.job.kind,'plant')
     const recipe=JSON.stringify(data.job)
     assert(!/latitude|lat"|lon"|home"|target|objects|privatePin|map"|lights|\.json|\.png/.test(recipe),'Only planting seeds may leave the planner')
     requests++;thread.postMessage(data)
   }
   terminate(){return thread.terminate()}
 }
 const {plantingsFor}=await import('../dist/light-field.js')
 const {PlantStream,preparePlants}=await import('../dist/plant-stream.js')
 const {attach,street,buildCity}=await import('../dist/streets.js')
 const {sceneFrame}=await import('../dist/scene-frame.js')
 const {engine}=await import('../dist/world.js')
 attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
 // Beds grow where the map has soil, here in a mapped strip of scrub.
 const s={...street('seattle','Seattle'),target:[-127,1.25,-174],people:0,traffic:0,wildlife:1,weather:0,rain:0,
   time:.72,alt:.8,yaw:0,pitch:0,distance:0,optic:0,lens:90}
 const city=buildCity(s),patches=city.habitat.patches.slice(1,6)
 assert(patches.length>=4)
 const aim=({anchor:[x,y,z]})=>({...s,target:[x,y,z-1.3],focus:1.3})
 const isolate=p=>({...city,habitat:{...city.habitat,patches:[p]}})
 const a=aim(patches[0]),b=aim(patches[1]),c=aim(patches[2])
 const A=isolate(patches[0]),B=isolate(patches[1]),C=isolate(patches[2])
 const aspect=16/9
 const result=[]
 const stream=new PlantStream(()=>result.push('update'))
 const yieldTurn=()=>new Promise(done=>setTimeout(done,2))
 async function release(){
   const deadline=performance.now()+30000
   while(!releases.length){
     if(performance.now()>deadline)throw Error('Worker response timeout')
     await yieldTurn()
   }
   releases.shift()()
   await yieldTurn()
 }
 try{
   assert.deepEqual(plantingsFor(a,A,aspect).map(p=>p.id),[patches[0].id])
   const pending=stream.preview(a,A,aspect)
   assert.deepEqual(pending,[],'The request blocked on topology')
   const parent=sceneFrame(a,{city:A,aspect,quick:true,available:pending})
   assert(!parent.geometry.detail&&parent.dynamic.length>4,'No coarse coverage')
   const later=stream.preview(b,B,aspect)
   assert.deepEqual(later,[])
   const abort=new AbortController()
   let ready=false
   const film=preparePlants(b,B,aspect,abort.signal).then(()=>ready=true)
   assert(!ready)
   await release()
   assert(!ready)
   assert.equal(result.length,0,'A stale reply drew the old composition')
   await release()
   await film
   assert.equal(requests,2)
   assert.equal(result.length,1)
   assert.equal(stream.preview(b,B,aspect),null)
   const frame=sceneFrame(b,{city:B,aspect})
   const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
   lens.upload(frame.geometry,frame.dynamic)
   lens.set(frame.params)
   assert.equal(frame.geometry.patches[0].id,patches[1].id)
   assert(lens.batch(64,36,0,36,0,2).every(x=>Number.isFinite(x)&&x>=0))
   const cancelled=preparePlants(c,C,aspect,abort.signal)
   abort.abort()
   await assert.rejects(cancelled,{name:'AbortError'})
   await release()
   assert.deepEqual(stream.preview(c,C,aspect),[],'A cancelled request evicted useful detail')
   stream.stop()
   await release()
   assert.equal(result.length,1)
   assert.equal(stream.preview(b,B,aspect),null)
   // A burst of camera turns takes less time than a cold plant.
   // Bound submitted work to one uninterruptible worker task.
   const before=requests
   for(let i=0;i<60;i++){
     const view={...a,continuum:undefined,worldSeed:62314+i}
     assert.deepEqual(stream.preview(view,A,aspect),[])
   }
   assert.equal(requests-before,1,'The busy worker received superseded frusta')
   await release()
   await release()
   assert.equal(requests-before,2)
   assert.equal(result.length,2)
   console.log(requests,'cold transfers. Stale, shared, cancelled, re-requested and warm views passed.')
 }finally{stream.stop();await thread?.terminate()}
}
