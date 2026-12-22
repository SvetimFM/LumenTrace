// Run with DAWN_MODULE pointing to webgpu/index.js. The null adapter checks
// the shipping bind groups and lifetimes without allocating a physical GPU.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {maxPacket} from '../dist/practical.js'
import {gpuPreview} from '../dist/gpu.js'
import {nativeSide} from '../dist/darkroom.js'
import {dimensions} from '../dist/transport.js'
import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {plantShadow,lampSetup} from './plant-shadow-fixture.mjs'
import {wingCharts} from '../dist/wing.js'
import {History} from '../dist/temporal.js'

const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals,{isSecureContext:true,devicePixelRatio:3,screen:{width:390,height:844}})
const api=create(['backend=null'])
const device=await (await api.requestAdapter()).requestDevice()
const gpu={getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})}
const nav={gpu,hardwareConcurrency:8,deviceMemory:4,maxTouchPoints:5}
Object.defineProperty(globalThis,'navigator',{value:nav,configurable:true})
globalThis.fetch=async path=>new Response(read('dist/'+path))

// Count actual persistent allocations independently of preview.memory().
function track(method,usage){
  const allocated=new Set(),create=device[method].bind(device)
  device[method]=descriptor=>{
    const b=create(descriptor)
    if(descriptor.usage&usage){
      allocated.add(b)
      const destroy=b.destroy.bind(b)
      b.destroy=()=>{assert(allocated.delete(b));destroy()}
    }
    return b
  }
  return allocated
}
const storage=track('createBuffer',GPUBufferUsage.STORAGE)
const textures=track('createTexture',GPUTextureUsage.TEXTURE_BINDING)
let output
const context={
  configure(){},
  getCurrentTexture(){
    if(output?.width!==canvas.width||output.height!==canvas.height){
      output?.destroy()
      output=device.createTexture({size:[canvas.width,canvas.height],format:gpu.getPreferredCanvasFormat(),usage:GPUTextureUsage.RENDER_ATTACHMENT})
    }
    return output
  }
}
const canvas={width:64,height:48,getContext:()=>context}
const errors=[]
const preview=()=>gpuPreview(read('dist/type.bin'),canvas,null,error=>errors.push(error))

try{
  const camera=await preview()
  const measure=()=>{
    const m=camera.memory()
    assert.equal(m.bufferBytes,[...storage].reduce((n,b)=>n+b.size,0))
    const historyBytes=[...textures].reduce((n,t)=>n+t.width*t.height*(t.format==='rgba16float'?8:4),0)
    assert.equal(m.historyBytes,historyBytes)
    assert.equal(m.totalBytes,m.bufferBytes+m.historyBytes)
    return m
  }
  assert.equal(camera.previewCapacity,2**20)
  assert(camera.capacity>camera.previewCapacity)
  const idle=measure()
  assert.equal(idle.filmBytes,0)
  assert(idle.totalBytes<65536,'Idle bytes '+idle.totalBytes)
  const aspect=screen.width/screen.height
  const outputSize=capacity=>dimensions(aspect,nativeSide(screen.width,screen.height,devicePixelRatio,capacity))
  const [w,h]=outputSize(camera.previewCapacity)
  const scene=generate(10,4242)
  const {geometry,dynamic,params}=sceneFrame(scene,{aspect})
  const history=new History()
  const move=side=>{
    const grid=dimensions(aspect,side)
    params.set(grid,1020)
    history.write(params,scene,w,h,camera)
    return camera.live(geometry,dynamic,params,...grid,scene)
  }
  // A cover while the shader is compiling must leave the last canvas alone.
  const pending=move(480)
  camera.releaseFilm()
  await pending
  assert.deepEqual([canvas.width,canvas.height],[64,48])
  assert.deepEqual(measure(),idle)
  await move(640)
  assert.equal(params[1039],0)
  const active=measure()
  // A small study should pay for its visible pose and alignment only.
  // Keep the district's worst-case moving allocation out of idle content.
  const writes=[]
  const nativeWrite=device.queue.writeBuffer
  device.queue.writeBuffer=function(dest,start,data,...args){
    if(data===changed)writes.push([dest.size,data.byteLength])
    return nativeWrite.call(this,dest,start,data,...args)
  }
  const changed=dynamic.slice()
  await camera.live(geometry,changed,params,...dimensions(aspect,640),scene)
  device.queue.writeBuffer=nativeWrite
  assert.equal(writes.length,1)
  const [[capacity,used]]=writes
  console.log('Motion storage',{capacity,used})
  assert(capacity>=used&&capacity-used<65536,'Maximum district motion buffer in a small study')
  assert.equal(active.historyBytes,w*h*24)
  assert(active.filmBytes<=camera.previewCapacity*24)
  const buffers=[...storage],frames=[...textures],last=output
  await move(480)
  assert.equal(output,last)
  assert.deepEqual(measure(),active)
  assert(frames.every(t=>textures.has(t)))
  assert(buffers.every(b=>storage.has(b)))
  params[1033]=0
  params[1082]=1
  const meter=await camera.live(geometry,dynamic,params,w,h,scene,0,true)
  assert.equal(meter.bins.byteLength,512)
  assert.equal(measure().historyBytes,0)
  await camera.live(geometry,dynamic,params,w,h,scene,1)
  assert(buffers.every(b=>storage.has(b)))
  camera.releaseFilm()
  camera.releaseFilm()
  assert.equal(measure().filmBytes,0)
  assert.deepEqual([canvas.width,canvas.height],[w,h])
  assert.equal(output,last)

  // A full-resolution explicit exposure can exceed the automatic ceiling.
  const native=outputSize(camera.capacity)
  // Supersede a high-DPI still after the first live submissions. The
  // partial film may be reused only as storage. It cannot be metered,
  // resized onto the current canvas or reported as a finished exposure.
  const submit=device.queue.submit
  let packets=0,presentations=0
  device.queue.submit=function(...args){packets++;return submit.apply(this,args)}
  try{
    const cancelled=await camera.live(geometry,dynamic,params,...native,scene,0,true,null,
      null,()=>presentations++,()=>packets>0)
    assert.equal(cancelled,false)
    assert(packets>=1&&packets<=2)
    assert.equal(presentations,0)
    assert.deepEqual([canvas.width,canvas.height],[w,h])
    assert.equal(output,last)
    assert.equal(params[1031],0)
    console.log('Cancelled before presentation after',packets,'packets')
  }finally{device.queue.submit=submit}
  await camera.live(geometry,dynamic,params,...native,scene,0,true)
  assert(measure().filmBytes>=native[0]*native[1]*24)
  await move(480)
  assert.equal(measure().filmBytes,active.filmBytes)
  assert.equal(params[1039],0)
  const photo=await camera.photo({params},geometry,dynamic)
  assert.equal(params[1082],0)
  assert.equal(measure().historyBytes,0)
  assert(measure().filmBytes<=262144*24)
  photo.dispose()
  // On compact devices keep larger sequences striped. A short retained
  // shutter must reject continuation after a cover or an unrelated view.
  const sequence={count:2}
  const largeTake=await camera.photo({params},geometry,dynamic,{sequence,first:0,w,h})
  assert.equal(largeTake.resident,false)
  assert(measure().filmBytes<=262144*24)
  largeTake.dispose()
  const next=first=>camera.photo({params},geometry,dynamic,{sequence,first,w:128,h:72})
  const start=await next(0)
  assert.equal(start.resident,true)
  assert.equal(await start.band(128,72,0,72,1,()=>{},()=>{},0),undefined)
  start.dispose()
  camera.releaseFilm()
  await assert.rejects(next(1),/Nonconsecutive shutter samples/)
  camera.releaseFilm()
  const covered=measure()
  assert.equal(covered.filmBytes+covered.historyBytes,0)

  // An untextured study can acquire a portrait map after the first frame.
  geometry.art=new Uint8Array(1024*1024*4)
  await move(480)
  assert([...storage].some(b=>b.size===geometry.art.byteLength))
  camera.releaseFilm()
  assert.equal(measure().totalBytes,covered.totalBytes+geometry.art.byteLength-4)

  // Landing among many emitters grows the light list. Film and pipeline
  // references must survive, and re-entering the district must be bounded.
  const large=new Float32Array(maxPacket)
  large.set(params)
  const walk=async u=>{
    const grid=dimensions(aspect,480)
    u.set(grid,1020)
    history.write(u,scene,w,h,camera)
    await camera.live(geometry,dynamic,u,...grid,scene)
    return measure()
  }
  const small=await walk(params)
  const dense=await walk(large)
  assert(dense.bufferBytes>small.bufferBytes)
  assert(dense.bufferBytes<=small.bufferBytes+large.byteLength)
  assert.equal(dense.filmBytes,small.filmBytes)
  assert.equal(dense.historyBytes,small.historyBytes)
  for(const packet of [params,large,params,large])assert.deepEqual(await walk(packet),dense)
  camera.releaseFilm()
  // A moving cap tail can change without changing a single vertex. Also
  // alternate vertex counts: the chart after the pose must move with it.
  const mounted={...generate(13,13130),...lampSetup}
  const f=plantShadow(sceneFrame(mounted,{aspect:1.5}),'rear',4,40)
  const original=f.geometry,chart=wingCharts(),offsets=[]
  const pose=new Float32Array(65536),other=new Float32Array(65540)
  const put=device.queue.writeBuffer.bind(device.queue)
  let poseWrites=0,allocations=0
  device.queue.writeBuffer=(target,offset,data,...args)=>{
    if(data===pose||data===other)poseWrites++
    if(data===chart)offsets.push(offset)
    put(target,offset,data,...args)
  }
  const packet=async (extra,vertices=pose)=>{
    const detail=new Float32Array(original.detail.length+extra)
    detail.set(original.detail)
    const before=new Set(storage)
    await camera.live({...original,vertices,detail},f.dynamic,f.params.slice(),48,32,mounted,0)
    allocations+=[...storage].filter(b=>!before.has(b)).length
    return measure().bufferBytes
  }
  const warm=await packet(4096)
  allocations=0
  for(let i=0;i<12;i++)await packet(4096-4*(i%3))
  await packet(4096,other)
  await packet(4096)
  console.log('Plant storage after warmup',{allocations,poseWrites,offsets})
  assert(allocations<=1,'A moving cap tail discarded a resident hierarchy')
  assert.equal(poseWrites,3,'A moving cap tail rewrote an unchanged pose')
  assert.deepEqual(offsets,[pose.byteLength,other.byteLength,pose.byteLength])
  const grown=await packet(524288)
  assert(grown>=warm+1024*1024)
  assert.equal(poseWrites,3,'Growing nodes evicted the independent vertex buffer')
  let cooled
  for(let i=0;i<18;i++)cooled=await packet(4096)
  assert(cooled<=warm+65536,'A transient hierarchy stayed pinned')
  device.queue.writeBuffer=put
  camera.releaseFilm()
  screen.width=820;screen.height=1180
  const tablet=await preview()
  assert.equal(tablet.previewCapacity,2**21)
  nav.maxTouchPoints=0;nav.deviceMemory=8
  const desktop=await preview()
  assert.equal(desktop.previewCapacity,desktop.capacity)
  assert.deepEqual(errors,[])
  console.log('Dawn phone profile', {output:[w,h],native,idle,active,covered})
}finally{output?.destroy();device.destroy()}
