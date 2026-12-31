import {reference} from './wave-model.js?v=a24778a34563'

// Two monotone scales, equal brightness at the crests. The envelope view
// maps sqrt(I) rather than I so that weak secondary fringes remain visible.
const colours=new Uint32Array(1024)
for(const [bank,stops] of [
 [0,[0x070a11,0x14132f,0x481d57,0xa33250,0xf26638,0xffbd62,0xfff1b7,0xfffefa]],
 [512,[0x070a11,0x10193b,0x143e6f,0x006c95,0x18a2bb,0x67d9d0,0xc7fff1,0xfffefa]]
]){
 for(let i=0;i<512;i++){
   const t=i*(stops.length-1)/512,j=Math.floor(t)
   let rgb=255
   for(let k=0;k<24;k+=8){
     const a=stops[j]>>k&255,b=stops[j+1]>>k&255
     rgb=(rgb<<8)+Math.round(a+(b-a)*(t-j))
   }
   colours[bank+i]=rgb
 }
}
export function cpuTable(canvas){
 const {width:w,height:h}=canvas,ctx=canvas.getContext('2d',{alpha:false})
 const image=ctx.createImageData(w,h),rgb=new Uint32Array(image.data.buffer)
 const sim=reference(w,h)
 let medium
 return {name:'CPU',set(m,clear){medium=m;sim.set(m,clear)},async run(drives,{probe,mode,gain}){
   sim.run(drives)
   const field=sim.field,cut=new Float32Array(4*h)
   for(let i=0;i<w*h;i++){
     const p=i*4,x=field[p],y=field[p+1]
     if(i%w===probe){const j=Math.floor(i/w)*4;cut[j]=x;cut[j+1]=y}
     if(!medium[p+1]){rgb[i]=0xff7a6e63;continue}
     const a=(mode?x:Math.sqrt(x*x+y*y))*gain
     rgb[i]=colours[(a<0?512:0)+Math.floor(Math.abs(a)*511/(1+Math.abs(a)))]
     if(medium[p]<.05)for(let k=0;k<3;k++)image.data[p+k]=image.data[p+k]*.77+[127,204,240][k]*.23
   }
   ctx.putImageData(image,0,0)
   return cut
 },dispose(){}}
}

export async function gpuTable(canvas,onLoss){
 const {width:w,height:h}=canvas,adapter=await navigator.gpu?.requestAdapter()
 if(!adapter)throw Error('No WebGPU adapter')
 const device=await adapter.requestDevice()
 let closed=false
 device.lost.then(info=>{if(!closed)onLoss(info.message)})
 try{
   const response=await fetch('./wave.wgsl?v=a24778a34563')
   if(!response.ok)throw Error('Wave shader unavailable')
   const module=device.createShaderModule({code:await response.text()})
   const format=navigator.gpu.getPreferredCanvasFormat()
   const pipeline=entryPoint=>device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
   const [evolve,measure,expose]=await Promise.all([pipeline('evolve'),pipeline('measure'),
     device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},
       fragment:{module,entryPoint:'expose',targets:[{format}]}})])
   const usage=GPUBufferUsage
   const buffer=(size,usage)=>device.createBuffer({size,usage})
   const storage=size=>buffer(size,usage.STORAGE|usage.COPY_SRC|usage.COPY_DST)
   const a=storage(16*w*h),b=storage(a.size),medium=storage(a.size),cut=storage(16*h)
   const read=size=>buffer(size,usage.COPY_DST|usage.MAP_READ)
   const strip=read(cut.size),palette=storage(colours.byteLength)
   device.queue.writeBuffer(palette,0,colours)
   const batch=32,stride=device.limits.minUniformBufferOffsetAlignment
   const data=new ArrayBuffer(batch*stride),uint=new Uint32Array(data),floats=new Float32Array(data)
   const params=buffer(data.byteLength,usage.UNIFORM|usage.COPY_DST)
   const bind=(pipe,buffers,step=0)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),
     entries:[params,...buffers].flatMap((buffer,binding)=>buffer?[{binding,resource:binding?{buffer}:{buffer,offset:step*stride,size:32}}]:[])})
   const sets=[a,b].map((src,k)=>({
     steps:Array.from({length:batch},(_,j)=>bind(evolve,[medium,src,k?a:b],j)),
     sample:bind(measure,[null,src,cut]),show:bind(expose,[medium,src,null,palette])
   }))
   const context=canvas.getContext('webgpu')
   context.configure({device,format,alphaMode:'opaque'})
   let side=0
   async function readback(buf){
     await buf.mapAsync(GPUMapMode.READ)
     const copy=new Float32Array(buf.getMappedRange().slice(0))
     buf.unmap()
     return copy
   }
   return {name:'WebGPU',set(m,clear=true){
     device.queue.writeBuffer(medium,0,m)
     if(clear){
       const encoder=device.createCommandEncoder()
       encoder.clearBuffer(a);encoder.clearBuffer(b)
       device.queue.submit([encoder.finish()])
       side=0
     }
   },async run(drives,{probe,mode,gain}){
     if(drives.length>batch)throw RangeError('Too many time steps')
     uint[4]=probe;uint[5]=mode;floats[6]=gain
     for(let i=0;i<Math.max(1,drives.length);i++){
       const j=i*stride/4
       uint[j]=w;uint[j+1]=h
       if(drives[i])floats.set(drives[i],j+2)
     }
     device.queue.writeBuffer(params,0,data,0,stride*Math.max(1,drives.length))
     const encoder=device.createCommandEncoder()
     const pass=encoder.beginComputePass()
     pass.setPipeline(evolve)
     for(let i=0;i<drives.length;i++){
       pass.setBindGroup(0,sets[side].steps[i])
       pass.dispatchWorkgroups(Math.ceil(w/16),Math.ceil(h/8))
       side=1-side
     }
     pass.setPipeline(measure)
     pass.setBindGroup(0,sets[side].sample)
     pass.dispatchWorkgroups(Math.ceil(h/64))
     pass.end()
     encoder.copyBufferToBuffer(cut,0,strip,0,cut.size)
     const paint=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),
       loadOp:'clear',storeOp:'store'}]})
     paint.setPipeline(expose)
     paint.setBindGroup(0,sets[side].show)
     paint.draw(3)
     paint.end()
     device.queue.submit([encoder.finish()])
     return readback(strip)
   },async snapshot(){
     const out=read(a.size),encoder=device.createCommandEncoder()
     encoder.copyBufferToBuffer(side?b:a,0,out,0,a.size)
     device.queue.submit([encoder.finish()])
     try{return await readback(out)}finally{out.destroy()}
   },dispose(){closed=true;context.unconfigure();device.destroy()}}
 }catch(error){closed=true;device.destroy();throw error}
}
