// Repeatable upload accounting for actual camera traversals. DAWN_MODULE
// additionally executes the shipping live path against Dawn's null backend.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {attach,buildCity,street,cameraTree,moving} from '../dist/streets.js'
import {Darkroom} from '../dist/darkroom.js'
import {engine,pack,formats,generate} from '../dist/world.js'
import {History} from '../dist/temporal.js'
import {sceneWords,solidLimit} from '../dist/budget.js'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=street('tokyo','Shibuya','2026-06-14',20.5)
const city=buildCity(s),base=city.static,dyn=moving(s,city,true)
const bytes=new Uint8Array(4*sceneWords(solidLimit)),initial=base.slice(0,4)
let written=0,original=0
const views=[]
for(let i=0;i<16;i++){
 const pose={...s,yaw:s.yaw+i*.26}
 const split=cameraTree(base,pose,formats[0],true,true),full=cameraTree(base,pose,formats[0],true)
 assert.equal(split.source,base)
 const f=new Float32Array(bytes.buffer)
 f.set(split.source);f[2]=split.source.length;f.set(split.traversal,base.length)
 assert.deepEqual(f.subarray(0,full.length),full)
 views.push({split,full,pose});original+=full.byteLength
}
assert.deepEqual(base.slice(0,4),initial)
const assets={},sent=[]
const room=new Darkroom({getContext:()=>({})},()=>{})
room.previewAssets=assets
room.gpu={setPrints:b=>sent.push(b)}
room.team=[{postMessage:m=>sent.push(m.prints)}]
const atlas=new Uint8Array(18*320*180*4).map((_,i)=>i*7)
room.setPrints(atlas)
assert.deepEqual(sent,[atlas,atlas]);assert.equal(assets.prints,atlas)
assert.throws(()=>room.setPrints(new Uint8Array(atlas.byteLength+4)),RangeError)
const history=new History()
assert.equal(history.write(pack(s),s,64,48,room.gpu,0),false)
assert.equal(history.write(pack(s),s,64,48,room.gpu,16),true)
assert.equal(history.write(pack(s),{...s,wildlife:0},64,48,room.gpu,32),false)

if(process.env.DAWN_MODULE){
 const {create,globals}=await import(process.env.DAWN_MODULE)
 Object.assign(globalThis,globals,{isSecureContext:true,innerWidth:64,innerHeight:48,screen:{width:64,height:48},devicePixelRatio:1})
 const gpu=create(['backend=null'])
 const device=await(await gpu.requestAdapter()).requestDevice()
 const api={getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})}
 Object.defineProperty(navigator,'gpu',{value:api,configurable:true})
 globalThis.fetch=async path=>new Response(read('dist/'+path))
 const screenTex=device.createTexture({size:[64,48],format:api.getPreferredCanvasFormat(),usage:GPUTextureUsage.RENDER_ATTACHMENT})
 const canvas={getContext:()=>({configure(){},getCurrentTexture:()=>screenTex})}
 const queue=device.queue,write=queue.writeBuffer.bind(queue)
 let printSlot=false,ground
 queue.writeBuffer=(buffer,offset,src,...rest)=>{
   // Its size follows the scene, so it is known by what is written into it first.
   if(src===base)ground=buffer
   if(buffer===ground){
     bytes.set(new Uint8Array(src.buffer,src.byteOffset,src.byteLength),offset)
     written+=src.byteLength
   }
   // The page keeps the photographs itself, so they come as a copy, right behind the letters.
   if(offset===98304&&src.byteLength===atlas.byteLength)printSlot=buffer.size>=offset+atlas.byteLength&&!Buffer.compare(src,atlas)
   return write(buffer,offset,src,...rest)
 }
 const errors=[]
 try{
   const preview=await gpuPreview(read('dist/type.bin'),canvas,null,err=>errors.push(err))
   preview.setPrints(atlas);assert(printSlot)
   const temporal=new History()
   for(const {split,full,pose} of views){
     const params=pack(pose)
     params.set([64,48],1020);temporal.write(params,pose,64,48,preview)
     await preview.live(split,dyn,params,64,48,pose)
     assert.deepEqual(new Float32Array(bytes.buffer,0,full.length),full)
   }
   assert.equal(written,base.byteLength+4+views.reduce((total,x)=>total+x.split.traversal.byteLength,0))
   console.log('16 camera rotations, static bytes uploaded',written,'vs',original,'saving',Math.round(100*(1-written/original))+'%')
   await preview.live(base,dyn,pack(s),64,48,s)
   assert.deepEqual(new Float32Array(bytes.buffer,0,base.length),base)
   await preview.live(views[0].split,dyn,pack(s),64,48,s)
   assert.deepEqual(new Float32Array(bytes.buffer,0,views[0].full.length),views[0].full)
   const meter=await preview.live(views[0].split,dyn,pack(s),64,48,s,0,true)
   assert.equal(meter.bins.byteLength,512)
   // Exercise the real pipeline factory and its light-pass bind groups. A
   // shadowed module loader previously broke this after WGSL validation.
   const cam=engine(new WebAssembly.Module(read('dist/lens.wasm')))
   const scene=generate(4,1558),params=pack(scene);params[1026]=1;cam.set(params)
   const tables=cam.prepare(true);tables.gpuLight=true
   await preview.live(null,null,tables.params,64,48,scene,-1,false,tables)
   assert(preview.liveCaustics)
   assert.deepEqual(errors,[])
 }finally{screenTex.destroy();device.destroy()}
}
console.log('Split BVH, atlas propagation and history invalidation passed.')
