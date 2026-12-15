// Run with DAWN_MODULE pointing to webgpu/index.js. The null adapter checks
// the shipping bind groups and lifetimes without allocating a physical GPU.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gpuPreview} from '../dist/gpu.js'
import {nativeSide} from '../dist/darkroom.js'
import {dimensions} from '../dist/transport.js'
import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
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
  assert(idle.totalBytes<65536)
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
  camera.releaseFilm()
  const covered=measure()
  assert.equal(covered.filmBytes+covered.historyBytes,0)

  // An untextured study can acquire a portrait map after the first frame.
  geometry.art=new Uint8Array(1024*1024*4)
  await move(480)
  assert([...storage].some(b=>b.size===geometry.art.byteLength))
  camera.releaseFilm()
  assert.equal(measure().totalBytes,covered.totalBytes+geometry.art.byteLength-4)

  screen.width=820;screen.height=1180
  const tablet=await preview()
  assert.equal(tablet.previewCapacity,2**21)
  nav.maxTouchPoints=0;nav.deviceMemory=8
  const desktop=await preview()
  assert.equal(desktop.previewCapacity,desktop.capacity)
  assert.deepEqual(errors,[])
  console.log('Dawn phone profile', {output:[w,h],native,idle,active,covered})
}finally{output?.destroy();device.destroy()}
