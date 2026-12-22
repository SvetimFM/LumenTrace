// Run trace-worker.js on actual worker_threads. The renderer sees a tiny
// canvas and Worker facade. The worker and WASM engine are unmodified.
import {Worker as Thread,isMainThread,parentPort} from 'node:worker_threads'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
if(!isMainThread){
 globalThis.onmessage=null
 globalThis.postMessage=(m,transfer)=>parentPort.postMessage(m,transfer)
 await import('../dist/trace-worker.js')
 parentPort.on('message',data=>onmessage({data}))
}else{
 const {Darkroom}=await import('../dist/darkroom.js')
 const {attach,street}=await import('../dist/streets.js')
 const {sceneFrame}=await import('../dist/scene-frame.js')
 const {engine}=await import('../dist/world.js')
 let created=0,retired=0,reused=0
 globalThis.Worker=class{
   constructor(){
     this.thread=new Thread(new URL(import.meta.url));created++
     this.thread.on('message',data=>this.onmessage?.({data}))
     this.thread.on('error',e=>{throw e})
   }
   postMessage(packet,transfer){
     if(packet.prints)this.prints=packet.prints
     this.thread.postMessage(packet,transfer)
     if(packet.buffer){assert.equal(packet.buffer.byteLength,0);reused++}
   }
   terminate(){retired++;this.thread.terminate()}
 }
 Object.defineProperty(navigator,'hardwareConcurrency',{value:3})
 globalThis.fetch=async path=>new Response(read('dist/'+path))
 globalThis.document={getElementById:()=>({hidden:true})}
 globalThis.ImageData=class{constructor(w,h){this.data=new Uint8ClampedArray(w*h*4)}}
 globalThis.devicePixelRatio=1
 const canvas={clientWidth:96,clientHeight:64,getContext:()=>({putImageData(){}})}
 const room=Object.assign(new Darkroom(canvas,()=>{}),{backend:'cpu',detail:'native',still:2,target:60})
 const frame=async(s,quick=false)=>{
   room.update(s,quick)
   const start=performance.now()
   while(room.busy){
     if(performance.now()-start>10000)throw Error('Viewfinder did not settle')
     await new Promise(ok=>setTimeout(ok,8))
   }
 }
 attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
 const scene=street('tokyo','Shibuya','2026-06-14',20.5)
 try{
   await room.init()
   assert.equal(room.team.length,1)
   assert(!room.camera&&!room.gpu&&!room.probing)
   await frame(scene)
   assert.equal(room.team.length,2)
   const ref=engine(room.previewAssets.module)
   function installReference(){
     // A resident garden rebases the optical ray, even when the
     // centre pixel sees a facade. Use the physical lens packet.
     const {geometry,dynamic,params}=sceneFrame(scene,{city:room.city,aspect:1.5,side:room.lodSide})
     ref.upload(geometry,dynamic)
     ref.set(params)
   }
   function checkImage(){
     // Independent midpoint quadrature at the two timestamps of the
     // settled exposure. Keep the full hierarchy for this reference.
     const rgb=new Float32Array(96*64*3)
     for(const i of [0,1]){
       const time=scene.time+(i-.5)*scene.shutter/2
       const sample=sceneFrame({...scene,time},{instant:true,city:room.city,aspect:1.5,side:room.lodSide})
       ref.upload(sample.geometry,sample.dynamic,room.previewAssets.atlas)
       ref.set(sample.params)
       ref.batch(96,64,0,64,i,1).forEach((v,j)=>rgb[j]+=v)
     }
     assert.deepEqual(room.output.sum,rgb)
     installReference()
     assert.equal(room.output.pass,null)
   }
   checkImage()
   assert(reused>0)
   // Interrupt a draft, then supersede a moving frame while the worker
   // threads still own their strips. The last composition must settle.
   room.detail='detail'
   room.update(scene)
   scene.yaw+=.5
   await frame(scene,true)
   assert.equal(room.running.quality,-1)
   const first=room.output
   await frame(scene,true)
   assert.notEqual(room.output.sum,first.sum)
   await frame(scene,true)
   assert.equal(room.output.sum,first.sum)
   assert.equal(room.output.image,first.image)
   room.update(scene,true)
   for(let i=0;i<12;i++){scene.yaw+=.01;room.update(scene,true)}
   assert(room.next.deferred)
   assert.deepEqual(await room.pick(48,32),(()=>{
     installReference();return ref.pick(48,32,96,64)
   })())
   scene.yaw-=.35
   room.detail='native'
   await frame(scene)
   checkImage()
   room.backend='auto'
   room.gpu={label:'fake',canPresent:true,splitBVH:true,async live(){},setPrints(){}}
   // A cold GPU pipeline must not block the initial worker preview.
   const compile=Promise.withResolvers()
   room.gpu.compiling=()=>compile.promise
   await frame(scene,true)
   assert.equal(room.device,null)
   assert.equal(room.team.length,2)
   room.gpu.compiling=()=>null
   compile.resolve()
   await new Promise(resolve=>setTimeout(resolve,10))
   assert.equal(room.device,room.gpu)
   assert.equal(room.team.length,1);assert.equal(retired,1)
   assert(!room.camera)
   const hit=await room.pick(48,32)
   assert.deepEqual(hit,ref.pick(48,32,96,64))
   const bytes=new Uint8Array(16)
   room.setPrints(bytes)
   room.backend='cpu';room.gpu.lost=true;scene.lens=2400
   await frame(scene)
   assert.equal(created,3)
   assert(room.team.every(w=>w.prints===bytes))
   checkImage()
   console.log('Real trace-worker startup, GPU handoff, picking, CPU pool restart, print uploads and WASM image equality passed.')
 }finally{for(const w of room.team)w.terminate()}
}
