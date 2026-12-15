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
 const {engine,pack}=await import('../dist/world.js')
 let created=0,retired=0
 globalThis.Worker=class{
   constructor(){
     this.thread=new Thread(new URL(import.meta.url));created++
     this.thread.on('message',data=>this.onmessage?.({data}))
     this.thread.on('error',e=>{throw e})
   }
   postMessage(packet){if(packet.prints)this.prints=packet.prints;this.thread.postMessage(packet)}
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
   function checkImage(){
     ref.upload(room.geometry,room.dynamic,room.previewAssets.atlas);ref.set(pack(scene))
     const rgb=ref.batch(96,64,0,64,0,2)
     assert.deepEqual(room.output.sum,rgb)
     assert.equal(room.output.pass,null)
   }
   checkImage()
   room.backend='auto'
   room.gpu={label:'fake',canPresent:true,splitBVH:true,async live(){},setPrints(){}}
   await frame(scene,true)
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
