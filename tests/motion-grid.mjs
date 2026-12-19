// No adapter needed for the map and scheduler checks. With DAWN_MODULE set,
// also exercise the shipping transport and reconstruction on a Vulkan device.
// FULL=1 doubles both dimensions and compares each preview to native motion.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {motionGrid,gpuPreview} from '../dist/gpu.js'
import {History} from '../dist/temporal.js'
import {Darkroom} from '../dist/darkroom.js'
import {attach,buildCity,street} from '../dist/streets.js'
import {generateField,frameField,fields} from '../dist/field.js'
import {mountWindow} from '../dist/window-frame.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {generate,engine} from '../dist/world.js'

const packet=new Float32Array(1280)
for(const [w,h] of [[1440,810],[481,271],[311,673],[65,67],[1901,1071],[1,2]]){
 for(const detail of ['fast','detail','native']){
   const shape=[w,h],output=[Math.round(w*1.4),Math.round(h*1.4)]
   const grid=motionGrid(packet,shape,output,detail)
   if(detail==='native'||Math.min(w,h)<64){
     assert.deepEqual(grid,shape)
     assert.equal(packet[1092],0)
     continue
   }
   assert(grid[0]*grid[1]<.81*w*h)
   for(let j=0;j<2;j++){
     const full=shape[j],n=grid[j],a=packet[1094+j]
     assert.equal(packet[1092+j],full)
     assert.equal((full-n)%2,0)
     assert(1-1.5*a>.59999)
     for(let i=0;i<=n;i++){
       const r=i/full
       const tail=Math.max(0,r-.25),span=2*tail/(1+Math.sqrt(1-4*a*tail))
       const t=r+a*span*span
       const mapped=t-a*Math.max(0,t-.25)**2
       assert(Math.abs(mapped-r)<1e-8)
       if(r<=.25)assert.equal(t,r)
       if(i===n)assert(Math.abs(t-1)<1e-6)
     }
   }
   assert.deepEqual(motionGrid(packet,shape,shape,detail),shape)
   assert.equal(packet[1092],0)
 }
}
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const tokyo=street('tokyo','Shibuya','2026-06-14',20.5)
globalThis.devicePixelRatio=1
const room=new Darkroom({getContext:()=>({}),clientWidth:1920,clientHeight:1080},()=>{})
const frames=[]
const gpu={canPresent:true,motionGrid,async live(g,d,p,w,h,s,first,last,tables,done){
  frames.push([w,h,p[1092],p[1093]]);done?.(performance.now(),16)
}}
Object.assign(room,{live:{hidden:true},gpu,backend:'auto',detail:'detail',temporal:true,target:60,still:1})
async function check(quick){
 room.update(tokyo,quick)
 await new Promise(done=>setImmediate(done))
 assert(!room.busy)
 return frames.at(-1)
}
const moving=await check(true)
assert.deepEqual(moving,[1268,714,1440,810])
assert.deepEqual(room.sourceSize,moving.slice(0,2))
assert.deepEqual(room.frameSize,[1920,1080])
assert.deepEqual(await check(false),[1920,1080,0,0])
room.detail='native'
assert.deepEqual(await check(true),[1920,1080,0,0])
room.detail='fast';room.temporal=false
assert.equal((await check(true))[2],0)
console.log('Motion projection, center parity, edge coverage, dispatch reporting, stills and Native passed.')
if(process.env.DAWN_MODULE)await verifyGPU()

async function verifyGPU(){
 const {create,globals}=await import(process.env.DAWN_MODULE)
 const full=process.env.FULL==='1',width=full?384:192,height=width*5/8
 Object.assign(globalThis,globals,{isSecureContext:true,screen:{width,height}})
 const api=create(['backend='+(process.env.DAWN_BACKEND||'vulkan')])
 const adapter=await api.requestAdapter()
 const features=adapter.features.has('timestamp-query')?['timestamp-query']:[]
 const device=await adapter.requestDevice({requiredFeatures:features})
 // Hold the Dawn instance for the lifetime of the simulated canvas.
 const facade={api,getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:async()=>({features:device.features,requestDevice:async()=>device})}
 Object.defineProperty(navigator,'gpu',{value:facade,configurable:true})
 globalThis.fetch=async path=>new Response(read('dist/'+path))
 const screen=device.createTexture({size:[width,height],format:'rgba8unorm',usage:GPUTextureUsage.COPY_SRC|GPUTextureUsage.RENDER_ATTACHMENT})
 const canvas={getContext:()=>({configure(){},getCurrentTexture:()=>screen})}
 const errors=[]
 async function snapshot(){
   const buffer=device.createBuffer({size:width*height*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
   const cmd=device.createCommandEncoder()
   cmd.copyTextureToBuffer({texture:screen},{buffer,bytesPerRow:width*4},[width,height])
   device.queue.submit([cmd.finish()])
   await buffer.mapAsync(GPUMapMode.READ)
   const bytes=new Uint8Array(buffer.getMappedRange()).slice()
   buffer.unmap();buffer.destroy()
   return bytes
 }
 try{
   const camera=await gpuPreview(read('dist/type.bin'),canvas,null,x=>errors.push(x))
   const lake=fields.find(x=>x.id==='alpine')
   attach(lake.id,generateField(lake.id,lake.seed))
   const alpine=frameField(street(lake.id,lake.name,'2026-06-14',lake.hour,null,false),lake.id)
   alpine.seed=lake.seed
   const scenes=[tokyo,alpine]
   const lens=full&&engine(new WebAssembly.Module(read('dist/lens.wasm')))
   if(full)scenes.push(generate(0,8322),generate(10,4242))
   for(const scene of scenes){
     const name=scene.key||'scene '+scene.type
     const city=scene.type===6?buildCity(scene):null
     const motions=Array.from({length:7},(_,i)=>{
       const s={...scene,yaw:scene.yaw+i*.002,time:scene.time+i/60}
       return {...sceneFrame(s,{city,quick:true,aspect:width/height}),s}
     })
     async function run(mode){
       const history=new History()
       let stop,grid
       for(const [i,{geometry,dynamic,params,s}] of motions.entries()){
         let u=params.slice(),tables=null
         if(!geometry){
           lens.set(u);tables=lens.prepare(true);u=tables.params;u[10]=0
         }
         grid=mode==='native'?[width,height]:[width*2/3,height*2/3]
         u.set(grid,1020)
         history.write(u,s,width,height,camera,i*16)
         if(mode==='weighted')grid=camera.motionGrid(u,grid,[width,height],'detail')
         if(i===1)stop=camera.timeWalk()
         await camera.live(geometry,dynamic,u,...grid,s,-1,false,tables,()=>{})
         await device.queue.onSubmittedWorkDone()
       }
       const samples=(await stop?.())?.readings.map(x=>x.traceMs).sort((a,b)=>a-b)||[]
       return {grid,ms:samples[samples.length>>1],pixels:await snapshot()}
     }
     // The pane reuses the same district and GPU film buffers. Neither
     // the compressed grid nor its history may enter a full exposure.
     async function throughGlass(){
       const pane=mountWindow(generate(13,13130),scene,city)
       const {geometry,dynamic,params}=sceneFrame(pane,{aspect:1.5,spectral:true})
       lens.upload(geometry,dynamic)
       lens.set(params)
       const photo=await camera.photo(lens.prepare(),geometry,dynamic)
       try{
         const rgb=await photo.band(48,32,0,32,4,()=>{},()=>{})
         assert(rgb.every(Number.isFinite)&&rgb.some(x=>x>0))
         return rgb
       }finally{photo.dispose()}
     }
     const reference=full&&city?await throughGlass():null
     const a=await run('uniform'),b=await run('weighted')
     if(reference){
       assert(camera.memory().historyBytes>0)
       assert.deepEqual(await throughGlass(),reference)
       assert.equal(camera.memory().historyBytes,0)
       console.log(name,'identical spectral pane exposure before and after motion')
     }
     if(full){
       const native=await run('native')
       const error=f=>f.pixels.reduce((sum,v,i)=>sum+Math.abs(v-native.pixels[i]),0)/(3*width*height*255)
       const before=error(a),after=error(b)
       console.log(name,'mean absolute RGB difference from Native',before,after)
       assert(after<before+.012)
     }
     let sum=0,center=0,n=0,light=0
     for(let i=0;i<width*height;i++){
       assert.equal(b.pixels[4*i+3],255)
       light+=b.pixels[4*i+1]
       const diff=[0,1,2].reduce((v,j)=>v+Math.abs(a.pixels[4*i+j]-b.pixels[4*i+j]),0)/(3*255)
       sum+=diff
       if(Math.abs((i%width)+.5-width/2)<width*.08&&Math.abs(Math.floor(i/width)+.5-height/2)<height*.08){
         center+=diff;n++
       }
     }
     const mae=sum/(width*height),centerMae=center/n
     assert(light>5*width*height&&light<250*width*height)
     console.log(name,adapter.info.description,{uniform:a.grid,weighted:b.grid,mae,centerMae,traceMs:[a.ms,b.ms]})
     assert(mae<.055&&centerMae<.012)
     assert.deepEqual(errors,[])
   }
 }finally{screen.destroy();device.destroy();delete navigator.gpu}
}
