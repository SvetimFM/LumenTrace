// The real controller and the real renderer on a Dawn device, with a canvas
// that can be read back. The null device checks every pipeline, binding, copy
// and target as a browser does, but draws nothing.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,street} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')

export async function studio({W,H,backend=process.env.DAWN_BACKEND,still=10}){
  Object.assign(globalThis,globals,{isSecureContext:true,innerWidth:W,innerHeight:H,screen:{width:W,height:H},devicePixelRatio:1})
  // Dawn crashes when its objects are collected before the device.
  const dawn=globalThis.dawn=create(backend?['backend='+backend]:[]),adapters=globalThis.adapters=[]
  const problems=[],passes=[],draws=[],asked=[]
  // Pipelines whose name fits do not come before the promise is kept.
  let slow=null,compiled=null
  const hold=(pattern,until)=>{slow=pattern;compiled=until}
  let device
  // The preview from the processor needs a browser. Say why it was asked for.
  globalThis.ImageData=class{constructor(){assert.fail('The GPU was given up: '+(globalThis.dawnRoom?.reason||'before its kernel was ready'))}}
  Object.defineProperty(navigator,'gpu',{configurable:true,value:{getPreferredCanvasFormat:()=>'rgba8unorm',async requestAdapter(o){
    const a=await dawn.requestAdapter(o);adapters.push(a)
    return {features:a.features,info:a.info,limits:a.limits,async requestDevice(q){
      device=await a.requestDevice(q)
      device.addEventListener('uncapturederror',e=>problems.push(e.error.message))
      const names=new WeakMap()
      for(const kind of ['createRenderPipelineAsync','createComputePipelineAsync']){
        const make=device[kind].bind(device)
        device[kind]=async o=>{asked.push(o.label);if(slow?.test(o.label))await compiled;const p=await make(o);names.set(p,o.label);return p}
      }
      const encoder=device.createCommandEncoder.bind(device)
      device.createCommandEncoder=o=>{
        const c=encoder(o)
        for(const kind of ['beginRenderPass','beginComputePass']){
          const begin=c[kind].bind(c)
          c[kind]=o=>{
            const pass=begin(o),set=pass.setPipeline.bind(pass),draw=pass.draw?.bind(pass);let pipe
            pass.setPipeline=p=>{passes.push(pipe=names.get(p));set(p)}
            if(draw)pass.draw=(corners,count=1,vertex=0,from=0)=>{draws.push({pass:o.label,pipe,corners,count,from});draw(corners,count,vertex,from)}
            return pass
          }
        }
        return c
      }
      return device
    }}
  }}})
  globalThis.fetch=async path=>new Response(read('dist/'+String(path).replace('./','').split('?')[0]))
  console.warn=(...a)=>{problems.push(a.map(String).join(' '))}
  const {gpuPreview}=await import('../dist/gpu.js'),{Darkroom}=await import('../dist/darkroom.js')
  let target
  const canvas={width:W,height:H,clientWidth:W,clientHeight:H,getContext:()=>({configure(){},
    getCurrentTexture:()=>target??=device.createTexture({size:[W,H],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})})}
  const tracer=await gpuPreview(read('dist/type.bin'),canvas,null,e=>problems.push(String(e)))
  // What the last moving frame was drawn from.
  let sent,packet
  const live=tracer.live
  tracer.live=(...given)=>{if(given[2][1026]||given[6]<0){sent=given[2];packet=given[0]};return live(...given)}
  const room=new Darkroom({getContext:()=>({}),clientWidth:W,clientHeight:H},()=>{})
  globalThis.dawnRoom=room
  Object.assign(room,{live:{hidden:true},gpu:tracer,previewAssets:{module:new WebAssembly.Module(read('dist/lens.wasm'))},backend:'auto',detail:'detail',temporal:true,still,target:60})
  // A still through a measured lens asks a worker for its tables. Here the
  // same kernel answers at once.
  const {engine}=await import('../dist/world.js'),lens=engine(room.previewAssets.module)
  room.team=[{}]
  room.request=async(worker,{prepare,pack,w,h,gpuLight})=>{
    assert(prepare,'Only tables are prepared beside the GPU')
    lens.set(pack);return {prepared:lens.prepare(false,w,h,gpuLight)}
  }
  const tick=()=>new Promise(resolve=>setTimeout(resolve,1))
  // Show a scene and return the names of the passes that it took.
  async function frame(scene,quick=true){
    passes.length=draws.length=0;room.update(scene,quick)
    for(const begin=performance.now();room.busy||!passes.length;await tick()){
      if(performance.now()-begin>(backend==='metal'?600000:40000))assert.fail('A frame never finished')
      if(problems.length)break
    }
    assert.deepEqual(problems,[])
    // A frame that fails makes the controller go on without the GPU.
    assert(!room.reason&&!tracer.failed?.size,'The GPU was given up: '+room.reason)
    return passes.map(name=>String(name).replace('Lumen · ',''))
  }
  // The kernel of a view compiles first: until then the controller shows a
  // picture from the processor.
  async function ready(scene,city=null){
    const {geometry,params}=sceneFrame(scene,{city,aspect:W/H,quick:true})
    await tracer.compiling(geometry,params)
  }
  // A square of the measured planet.
  async function visit(key,name,hour,warm=true){
    attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
    const home=street(key,name,'2026-06-14',hour),city=buildCity(home)
    if(warm)await ready(home,city)
    return {home,city,ready:scene=>ready(scene,city)}
  }
  // The pixels on the canvas.
  async function shown(){
    const row=Math.ceil(4*W/256)*256,staging=device.createBuffer({size:row*H,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const cmd=device.createCommandEncoder();cmd.copyTextureToBuffer({texture:target},{buffer:staging,bytesPerRow:row},[W,H])
    device.queue.submit([cmd.finish()]);await staging.mapAsync(GPUMapMode.READ)
    const all=new Uint8Array(staging.getMappedRange()),out=new Uint8Array(4*W*H)
    for(let y=0;y<H;y++)out.set(all.subarray(y*row,y*row+4*W),4*W*y)
    staging.destroy();return out
  }
  return {room,tracer,hold,asked,passes,problems,frame,tick,visit,ready,shown,sent:()=>sent,world:()=>packet,draws:()=>draws,device:()=>device}
}
