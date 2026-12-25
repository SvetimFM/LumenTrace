// Small devices: a card with the guaranteed limits only, a card that runs out of memory,
// a system that takes the card away, and kernels that must not compile all at once.
// The shipping camera runs on the null device, whose memory is counted here.
import assert from 'node:assert/strict'
import {lighter,compileInTurn} from '../dist/device.js'

// Every step asks for less, and there is a last one.
assert.deepEqual(lighter('desktop'),{tier:'desktop',halvings:0,last:false})
assert.deepEqual([1,2,3,4,9].map(n=>Object.values(lighter('desktop',n)).join()),['balanced,0,false','compact,0,false','compact,1,false','compact,2,true','compact,2,true'])
assert.deepEqual(Object.values(lighter('compact',2)),['compact',2,true])

// Large kernels one after the other, small passes meanwhile, and an error holds nobody up.
{
 let large=0,small=0,most=[0,0];const order=[]
 const make=async job=>{
  const big=/habitat|probe/.test(job.label);big?large++:small++
  most=[Math.max(most[0],large),Math.max(most[1],small)]
  // Steps, not milliseconds: a clock can be too coarse to tell two from twelve.
  for(let i=0;i<(big?400:4);i++)await null
  big?large--:small--;order.push(job.label)
  if(job.wrong)throw Error('wrong');return job.label
 }
 const device={createComputePipelineAsync:make,createRenderPipelineAsync:make}
 compileInTurn(device)
 const jobs=['habitat / main','probe / main','habitat / beam'].map((name,i)=>device.createComputePipelineAsync({label:'Lumen · '+name,wrong:i===1}))
 for(let i=0;i<8;i++)jobs.push(device.createRenderPipelineAsync({label:'Lumen · sight / '+i}))
 const all=await Promise.allSettled(jobs)
 assert.deepEqual(most,[1,3],'Kernels compile at the same time')
 assert.deepEqual(all.map(r=>r.status==='rejected'),all.map((_,i)=>i===1))
 assert(order.indexOf('Lumen · sight / 7')<order.indexOf('Lumen · probe / main'),'A small pass waited for a large kernel')
}

const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals,{isSecureContext:true})
const {generate}=await import('../dist/world.js'),{nodeRoom,closeRoom}=await import('./node-room.mjs')
const api=create(['backend=null'])
// What WebGPU guarantees everywhere. The camera may ask for nothing more.
const guaranteed={maxStorageBufferBindingSize:2**27,maxBufferSize:2**28,maxStorageBuffersPerShaderStage:8,maxUniformBufferBindingSize:65536,maxTextureDimension2D:8192,maxComputeInvocationsPerWorkgroup:256}
const texel={r8unorm:1,rgba16float:8}
let budget=Infinity,devices=[]
async function adapter(options){
 const real=await api.requestAdapter(options)
 return {features:new Set(),limits:{...guaranteed},info:{vendor:'small'},async requestDevice(wish={}){
  assert(!wish.requiredFeatures?.length&&!Object.keys(wish.requiredLimits??{}).length,'More was asked for than a small device has')
  const d=await real.requestDevice(),seen={d,held:0,most:0,largest:0,errors:[],pipelines:0};devices.push(seen)
  for(const k in guaranteed)assert.equal(d.limits[k],guaranteed[k],k)
  let tell;const listen=d.addEventListener.bind(d)
  d.addEventListener=(type,f)=>{if(type==='uncapturederror')tell=f;listen(type,e=>{seen.errors.push(e.error.message.slice(0,300));f(e)})}
  const count=(method,bytes)=>{
   const make=d[method].bind(d)
   d[method]=o=>{
    const b=make(o),n=bytes(o),free=b.destroy.bind(b);let gone=false
    seen.held+=n;seen.most=Math.max(seen.most,seen.held);seen.largest=Math.max(seen.largest,n)
    b.destroy=()=>{if(!gone){gone=true;seen.held-=n}free()}
    if(seen.held>budget)queueMicrotask(()=>tell?.({error:new GPUOutOfMemoryError('not enough memory')}))
    return b
   }
  }
  count('createBuffer',o=>o.size)
  count('createTexture',({size:[w,h=1,k=1],format})=>w*h*k*(texel[format]||4))
  return d
 }}
}
const wait=async(done,why,ms=20000)=>{for(const t=performance.now();!done();){assert(performance.now()-t<ms,why());await new Promise(r=>setTimeout(r,5))}}
const scene=generate(0,8322),room=await nodeRoom(scene,1440,900,1)
let output
room.live={hidden:true,width:64,height:48,getContext:()=>({configure(){},unconfigure(){},getCurrentTexture(){
 if(output?.width!==room.live.width||output.height!==room.live.height||output.owner!==devices.at(-1).d){output=devices.at(-1).d.createTexture({size:[room.live.width,room.live.height],format:'rgba8unorm',usage:16});output.owner=devices.at(-1).d;devices.at(-1).held-=4*output.width*output.height}
 return output}})}
globalThis.devicePixelRatio=2
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{hardwareConcurrency:10,deviceMemory:8,gpu:{getPreferredCanvasFormat:()=>'rgba8unorm',requestAdapter:adapter}}})
const events=[];room.feedback=event=>events.push(event)
// Opens the view and waits for the last sample of the still exposure.
async function look(){
 events.length=0;room.covers.clear();room.backend='auto';room.update(scene)
 await wait(()=>room.gpu&&!room.gpu.lost&&!room.busy&&room.sourceSize&&events.includes('ready'),()=>'No picture: '+room.reason+' '+JSON.stringify(devices.map(({d,...o})=>o)))
}
try{
 room.covers.clear();room.backend='auto';await room.connectGPU();await look()
 const free=devices.at(-1)
 assert.equal(devices.length,1);assert.equal(room.lean,0)
 assert.deepEqual(free.errors,[]);assert(free.largest<=guaranteed.maxStorageBufferBindingSize)
 const whole=room.sourceSize.slice(),needs=free.most
 console.log('With memory',whole.join(' x '),(needs/2**20).toFixed(0)+' MB')

 // Half of that is not enough for this film. The camera goes on by itself, with less.
 budget=needs/2;devices=[];room.gpu.dispose();room.gpu=null
 await room.connectGPU();await look()
 const kept=devices.at(-1)
 console.log('With half of it',room.sourceSize.join(' x '),(kept.most/2**20).toFixed(0)+' MB after',devices.length,'devices')
 assert(room.gpu&&!room.gpu.lost,'The card was given up');assert.equal(room.lean,devices.length-1);assert(room.lean>=1)
 assert(kept.most<=budget);assert(room.sourceSize[0]<whole[0]);assert(devices.slice(0,-1).every(x=>x.held===0||x.d!==kept.d))

 // A card with next to nothing left: a few tries, then the processor paints for good.
 // Its first picture is enough here. The finer ones after it follow without a pause.
 budget=2**20;devices=[];room.gpu.dispose();room.gpu=null
 await room.connectGPU();events.length=0;room.update(scene)
 await wait(()=>room.gpu?.lost&&!room.probing&&!room.pendingLoss&&room.output,()=>'No picture without a card: '+room.reason+devices.length)
 console.log('With 1 MB',devices.length,'devices, then',room.refine().backend)
 assert(devices.length<=5);assert.equal(room.refine().backend,'WASM')

 // The system takes the card away twice in a row, as a phone does when memory is short.
 budget=Infinity;devices=[];await room.connectGPU();assert.equal(room.lean,0);await look()
 devices.at(-1).d.destroy();await wait(()=>devices.length===2&&room.gpu&&!room.gpu.lost,()=>'No second device');assert.equal(room.lean,0)
 devices.at(-1).d.destroy();await wait(()=>devices.length===3&&room.gpu&&!room.gpu.lost,()=>'No third device')
 assert.equal(room.lean,1,'The same request again after two losses');await look()
 assert(room.sourceSize[0]<whole[0])
 console.log('Taken away twice:',room.sourceSize.join(' x '))

 // A phone puts the page away. It gives the film back, and paints again when it returns.
 const held=devices.at(-1),before=held.held,hide=hidden=>{document.hidden=hidden;document.dispatchEvent(new Event('visibilitychange'))}
 hide(true);hide(false);assert.equal(held.held,before,'A desktop keeps its film')
 room.profile.compact=true;hide(true);const away=held.held
 console.log('In the background',(before/2**20).toFixed(0),'to',(away/2**20).toFixed(0)+' MB')
 assert(away<.4*before);assert.equal(room.covers.size,1)
 hide(false);assert.equal(room.covers.size,0);await look();assert(held.held>.9*before)
 assert.deepEqual(held.errors,[])
}finally{room.dispose();await closeRoom()}
process.exit(0)
