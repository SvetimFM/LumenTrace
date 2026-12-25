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
import {attach,buildCity,street} from '../dist/streets.js'

const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals,{isSecureContext:true,devicePixelRatio:3,screen:{width:390,height:844}})
const api=create(['backend=null'])
const device=await (await api.requestAdapter()).requestDevice()
const gpu={getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>device})}
const nav={gpu,hardwareConcurrency:8,deviceMemory:4,maxTouchPoints:5}
Object.defineProperty(globalThis,'navigator',{value:nav,configurable:true})
globalThis.fetch=async path=>new Response(read('dist/'+path))

const canvasTexture=device.createTexture.bind(device)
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
const textures=track('createTexture',GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT)
const texel={r8unorm:1,rg16float:4,r32uint:4,rgb10a2unorm:4,depth32float:4,rgba8unorm:4,rgba16float:8}
function textureBytes(t){
  let n=0
  for(let i=0;i<t.mipLevelCount;i++)n+=Math.max(1,t.width>>i)*Math.max(1,t.height>>i)
  assert(texel[t.format],'Unknown format '+t.format)
  return n*t.depthOrArrayLayers*texel[t.format]
}
let output
const context={
  configure(){},
  getCurrentTexture(){
    if(output?.width!==canvas.width||output.height!==canvas.height){
      output?.destroy()
      output=canvasTexture({size:[canvas.width,canvas.height],format:gpu.getPreferredCanvasFormat(),usage:GPUTextureUsage.RENDER_ATTACHMENT})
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
    const historyBytes=[...textures].reduce((n,t)=>n+textureBytes(t),0)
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
  const move=(side,moving=dynamic)=>{
    const grid=dimensions(aspect,side)
    // Every frame says anew how much of the picture it paints.
    params.set(grid,1020);params[1106]=1
    history.write(params,scene,w,h,camera)
    return camera.live(geometry,moving,params,...grid,scene)
  }
  // A cover while the shader is compiling must leave the last canvas alone.
  const pending=move(480)
  camera.releaseFilm()
  await pending
  assert.deepEqual([canvas.width,canvas.height],[64,48])
  // The planner's two counters stay with its pipelines.
  assert(measure().totalBytes-idle.totalBytes<=64&&measure().filmBytes===0)
  await move(640)
  assert.equal(params[1039],0)
  // The first frames of a small world come without its outlines. These are
  // painted as soon as their passes are compiled, and bring their pictures.
  let active
  for(let i=0,calm=0;calm<40;i++){
    assert(i<4000,'The outlines of a small world never came')
    await move(640);await new Promise(resolve=>setTimeout(resolve,2))
    const now=measure();calm=params[1019]&256&&now.totalBytes===active?.totalBytes?calm+1:0;active=now
  }
  // A small study should pay for its visible pose and alignment only.
  // Keep the district's worst-case moving allocation out of idle content.
  const writes=[]
  const nativeWrite=device.queue.writeBuffer
  device.queue.writeBuffer=function(dest,start,data,...args){
    if(data===changed)writes.push([dest.size,data.byteLength])
    return nativeWrite.call(this,dest,start,data,...args)
  }
  const changed=dynamic.slice()
  await move(640,changed)
  device.queue.writeBuffer=nativeWrite
  assert.equal(writes.length,1)
  const [[capacity,used]]=writes
  console.log('Motion storage',{capacity,used})
  assert(capacity>=used&&capacity-used<65536,'Maximum district motion buffer in a small study')
  // Two memories and the map of wishes that they share take 25 bytes for each
  // pixel, the painted surfaces and the kept pictures the rest.
  console.log('Small world',(active.historyBytes/w/h).toFixed(1),'bytes for each pixel')
  assert(active.historyBytes>=w*h*25&&active.historyBytes<=w*h*58,`${active.historyBytes/w/h} bytes for each pixel`)
  assert(active.filmBytes<=camera.previewCapacity*24)
  const buffers=[...storage],frames=[...textures],last=output
  await move(480)
  assert.equal(output,last)
  // Fewer rays need a smaller memory. What has the size of the window stays.
  const {historyBytes,...rest}=measure();assert(historyBytes<=active.historyBytes)
  assert.deepEqual([rest.bufferBytes,rest.filmBytes],[active.bufferBytes,active.filmBytes])
  assert(frames.filter(t=>t.width===w).length>=8&&frames.filter(t=>t.width===w||t.width===1).every(t=>textures.has(t)))
  assert(buffers.every(b=>storage.has(b)))
  params[1033]=0
  params[1082]=1
  const meter=await camera.live(geometry,dynamic,params,w,h,scene,0,true)
  assert.equal(meter.bins.byteLength,512)
  assert(measure().historyBytes<=64)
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
  assert(measure().historyBytes<=64)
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
  assert(covered.filmBytes===0&&covered.historyBytes<=64)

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
    u.set(grid,1020);u[1106]=1
    history.write(u,scene,w,h,camera)
    await camera.live(geometry,dynamic,u,...grid,scene)
    return measure()
  }
  const small=await walk(params)
  const dense=await walk(large)
  assert(dense.bufferBytes>small.bufferBytes)
  assert.equal(large[1039],1,'A longer list of lamps dropped the memory')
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
  // A city in motion keeps what it has painted, its first surfaces, what the
  // ground mirrors, the sun's view and the blur. All of that has to be known,
  // has to stay within a share of the window, and has to go with the view.
  attach('paris',JSON.parse(read('dist/locations/paris.json')))
  const place=street('paris','Étoile','2026-06-14',15),city=buildCity(place)
  const stroll=async(camera,W,H,share,lens={})=>{
    const s={...place,...lens},{geometry,dynamic,params}=sceneFrame(s,{city,aspect:W/H,quick:true}),past=new History()
    await camera.compiling(geometry,params)
    let last=0
    for(let i=0;i<400;i++){
      const u=params.slice();u.set(dimensions(W/H,Math.max(W,H)/7),1020);u[1106]=share
      past.write(u,s,W,H,camera)
      await camera.live(geometry,dynamic,u,...u.subarray(1020,1022),s,-1,false,null,null,null,null)
      await new Promise(resolve=>setTimeout(resolve,2))
      const now=camera.memory().totalBytes
      if(i>20&&now===last&&(u[1019]&32))break
      last=now
    }
    assert.deepEqual(errors,[]);return measureOf(camera)
  }
  const measureOf=camera=>{const m=camera.memory();return {...m,perPixel:m.historyBytes/(canvas.width*canvas.height)}}
  const wide={lens:85,stop:1.4,focus:3},sums={}
  for(const [name,view,W,H,share,most] of [['phone',camera,390,844,1,98],['laptop',desktop,1425,950,.52,43],['laptop, every pixel',desktop,1425,950,1,98]]){
    const before=view.memory().historyBytes
    const m=sums[name]=await stroll(view,W,H,share,wide)
    const known=[camera,tablet,desktop].reduce((n,v)=>n+v.memory().historyBytes,0)
    assert.equal(known,[...textures].reduce((n,t)=>n+textureBytes(t),0),'A picture is not counted')
    assert.equal([camera,tablet,desktop].reduce((n,v)=>n+v.memory().bufferBytes,0),[...storage].reduce((n,b)=>n+b.size,0),'A buffer is not counted')
    // Six layers of the sun's view and one depth that they share.
    const shadows=(view===desktop?2048:1024)**2*28
    assert((m.historyBytes-shadows)/(W*H)<most,`${name}: ${((m.historyBytes-shadows)/(W*H)).toFixed(1)} bytes for each pixel`)
  }
  for(const view of [camera,desktop]){view.releaseFilm();assert(view.memory().historyBytes<=64&&view.memory().filmBytes===0,'A covered view keeps pictures')}
  assert.deepEqual(errors,[])
  console.log('City in motion, bytes for each pixel',Object.fromEntries(Object.entries(sums).map(([k,m])=>[k,+m.perPixel.toFixed(1)])))
  console.log('Dawn phone profile', {output:[w,h],native,idle,active,covered})
}finally{output?.destroy();device.destroy()}
