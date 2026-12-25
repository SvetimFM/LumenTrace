// Trace the shipping two-target history shader. Every pixel is grey so
// clamping cannot hide a stale contribution. A fresh pixel has weight 1,
// while identical, stationary geometry should retain at least 3 samples.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals)
const api=create([]),device=await(await api.requestAdapter()).requestDevice()
const q=device.queue,w=32,h=8,count=w*h
const shader=device.createShaderModule({code:readFileSync('dist/resolve.wgsl','utf8')})
const formats=['rgba16float','rg16float']
const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'vertex'},
 fragment:{module:shader,entryPoint:'fragment',targets:formats.map(format=>({format}))}})
const buffer=size=>device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
const tex=(format,usage)=>device.createTexture({size:[w,h],format,usage})
const dest=formats.map(f=>tex(f,GPUTextureUsage.COPY_SRC|GPUTextureUsage.RENDER_ATTACHMENT))
const src=formats.map(f=>tex(f,GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING))
const state=new Float32Array(1920),data=[buffer(state.byteLength),buffer(count*16),buffer(count*8)]
// Without first surfaces the look of a pixel is a single texel.
const look=device.createTexture({size:[1,1],format:'rgb10a2unorm',usage:GPUTextureUsage.TEXTURE_BINDING})
const bind=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[
 ...data.map((buffer,binding)=>({binding,resource:{buffer}})),
 ...[...src,look].map((t,i)=>({binding:i+3,resource:t.createView()}))
]})
// Not every WebGPU binding knows the size of a Float16Array.
const half=values=>new Uint8Array(new Float16Array(values).buffer)
const out=device.createBuffer({size:count*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
const repeat=values=>Array.from({length:count},()=>values).flat()
q.writeBuffer(data[1],0,new Float32Array(repeat([.5,.5,.5,1])))
q.writeTexture({texture:src[0]},half(repeat([.5,.5,.5,4])),{bytesPerRow:w*8},[w,h])
state.set([w,h],1020)
// The last frame came from a regular grid. Its alpha is a plain count.
state[1019]=1
const axes=[0,0,1,1,0,0,0,1,0]
state.set([w,h,0,1,...axes,...axes,0,0,0,140,4],1036)
async function weight(type,id,dt,prior=id,z=1){
 state[1]=type;state[1084]=+(type===6||type===7);state[1038]=dt
 q.writeBuffer(data[0],0,state)
 q.writeBuffer(data[2],0,half(repeat([1,id,0,0])))
 q.writeTexture({texture:src[1]},half(repeat([z,prior])),{bytesPerRow:w*4},[w,h])
 const pixels=await capture()
 return pixels[4*(count/2+w/2)+3]
}
async function capture(){
 const cmd=device.createCommandEncoder()
 const pass=cmd.beginRenderPass({colorAttachments:dest.map(t=>({view:t.createView(),loadOp:'clear',storeOp:'store'}))})
 pass.setPipeline(pipe);pass.setBindGroup(0,bind);pass.draw(3);pass.end()
 cmd.copyTextureToBuffer({texture:dest[0]},{buffer:out,bytesPerRow:w*8},[w,h])
 q.submit([cmd.finish()]);await out.mapAsync(GPUMapMode.READ)
 const pixel=new Float16Array(out.getMappedRange()).slice()
 out.unmap()
 return pixel
}
try{
 const wing=64*(38-9),petal=64*(31-9)+1,actor=64*19
 const tests=[
   ['frozen wing',true,6,-wing,0],['district',true,6,actor,.04],
   ['moved wing',false,6,-wing,.04],['reverse wing',false,7,wing,-.04],
   ['untracked bed',false,7,petal+22,.04],['tracked petal',true,7,petal,.04],
   ['moved silk',false,10,1920,.04],['frozen silk',true,10,1920,0],
   ['district behind macro',true,7,-actor,.04],
   ['different surface',false,6,-wing,0,-wing-1],
   ['changed depth',false,6,-wing,0,-wing,1.01],
   ['crossing layer',false,6,-wing,0,wing]
 ]
 const failures=[]
 for(const [name,reuse,...args] of tests){
   const got=await weight(...args)
   if(!(reuse?got>=3:got===1))failures.push([name,got])
 }
 console.log('Resolve weights',tests.length,failures)
 assert.deepEqual(failures,[])
 // The viewfinder carries the secondary contribution in the otherwise
 // unused count of each draft sample. No light can cross a material or
 // depth discontinuity and the unfiltered glint must survive intact.
 const lamp=new Float32Array(count*4),cover=new Float16Array(count*4)
 state[1]=6;state[1038]=0;state[1039]=0;state[1084]=1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4
   const v=x<8?85:x<16?170:x<24?204:0
   const f=.125*v/(255-v)
   cover.set([x<8?.1:.15,x<16?-wing:-wing-1,0,0],k)
   lamp.set([f+(x===9?8:0),f,f,-1-65793*v],k)
   if(x>=24)lamp.set([.75,.75,.75,1],k)
 }
 q.writeBuffer(data[0],0,state)
 q.writeBuffer(data[1],0,lamp)
 q.writeBuffer(data[2],0,half(cover))
 const rgb=await capture()
 // Keep the pre-existing contour reconstruction in both runs.
 for(let i=3;i<lamp.length;i+=4)lamp[i]=1
 q.writeBuffer(data[1],0,lamp)
 const reference=await capture()
 assert(rgb[(w*4+9)*4]>8)
 let peak=0
 for(let i=0;i<rgb.length;i++)if(i%4!==3)peak=Math.max(peak,Math.abs(rgb[i]-reference[i]))
 console.log('Direct glint and layer isolation',peak)
 assert(peak<.005)
 // Cycle every continuation phase across two material boundaries, a
 // depth break and a bright direct glint. No darkening on unsampled sites.
 for(let phase=0;phase<4;phase++){
   state[1082]=-2;state[1063]=phase
   for(let y=0;y<h;y++)for(let x=0;x<24;x++){
     const i=(y*w+x)*4,v=x<8?85:x<16?170:204
     const chosen=x%2+2*(y%2)===phase
     const f=chosen?.125*v/(255-v):0
     lamp.set([f+(x===9?8:0),f,f,chosen?-1-65793*v:-.5],i)
   }
   q.writeBuffer(data[0],0,state)
   q.writeBuffer(data[1],0,lamp)
   const sparse=await capture()
   const diff=sparse.reduce((p,v,i)=>Math.max(p,Math.abs(v-reference[i])),0)
   console.log('Secondary light phase',phase,diff)
   assert(diff<.005)
 }
}finally{device.destroy()}
