import {points} from './sampling.js?v=b65e7449e4cb';
import {exposure} from './world.js?v=b65e7449e4cb';
async function shader(file){
  const r=await fetch('./'+file+'.wgsl?v=b65e7449e4cb');
  if(!r.ok)throw Error('Shader missing');
  return r.text()
}
export async function chooseAdapter(api){
 if(!api)throw Error('This browser does not expose WebGPU here. Open this page in a current browser with graphics acceleration enabled.');
 let fallback=false;
 for(const options of [{powerPreference:'high-performance'},{},{featureLevel:'compatibility'}]){
   const a=await api.requestAdapter(options).catch(()=>null);
   if(!a)continue;
   if(a.info?.isFallbackAdapter||a.isFallbackAdapter){fallback=true;continue}
   return a
 }
 throw Error(fallback?'The browser offers only a software adapter. Check graphics acceleration and drivers.':'No usable WebGPU adapter was returned. Check graphics acceleration and drivers.')
}
export async function gpuPreview(atlas,canvas,texture,onFailure){
 if(!globalThis.isSecureContext)throw Error('WebGPU requires HTTPS or localhost.');
 const adapter=await chooseAdapter(navigator.gpu);
 const info=adapter.info||{},name=info.description||[info.vendor,info.architecture].filter(Boolean).join(' ')||'WebGPU adapter';
 const d=await adapter.requestDevice(),U=GPUBufferUsage,Q=d.queue;
 const common=await shader('rays');
 async function pipeline(file){
   const module=d.createShaderModule({code:common+'\n'+await shader(file)});
   return d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
 }
 let city;
 let studio,lost=false;
 const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
 ctx?.configure({device:d,format,alphaMode:'opaque'});
 const mod=d.createShaderModule({code:await shader('present')});
 const display=await d.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'vertex'},fragment:{module:mod,entryPoint:'fragment',targets:[{format}]}});
 const buffer=size=>d.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC});
 const staging=size=>d.createBuffer({size,usage:U.COPY_DST|U.MAP_READ});
 const bind=(pipeline,buffers)=>d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))});
 // Use one HDR accumulator for motion, static exposures and tiled photos.
 const capacity=Math.min(3840*2160,Math.floor(Math.min(d.limits.maxBufferSize,d.limits.maxStorageBufferBindingSize)/16),
   Math.max(2097152,Math.ceil(1.12*Math.max(innerWidth*innerHeight,screen.width*screen.height)*devicePixelRatio**2)));
 const boxes=[1440012*4,179204*4,1280*4,capacity*16,98304].map(buffer);
 const present=bind(display,[boxes[3],boxes[2]]);
 const streets=()=>city??=pipeline('viewfinder').then(pipe=>[pipe,bind(pipe,boxes)]);
 // Reuse the large immutable panorama and wave buffers while the lens or
 // camera moves. Only the object planes and caustic map can change per pose.
 let tableKey,studioPreview;
 async function optical(data){
   studioPreview??=pipeline('studio').then(pipe=>{
     const buffers=[buffer(32*76*4),buffer(2048*281*12),boxes[2],boxes[3],buffer(512*512*12),buffer(384*384*12)];
     return [pipe,bind(pipe,buffers),buffers]
   });
   const [pipe,g,b]=await studioPreview;
   Q.writeBuffer(b[0],0,data.planes);
   const key=data.params.slice(0,3).join('/');
   if(tableKey!==key){Q.writeBuffer(b[1],0,data.sky);Q.writeBuffer(b[4],0,data.wave);tableKey=key}
   if(data.params[1]===4)Q.writeBuffer(b[5],0,data.flux);
   return [pipe,g]
 }
 Q.writeBuffer(boxes[4],0,atlas);
 let subject,lastTexture;
 async function study(world){
   subject??=pipeline('subject').then(pipe=>{
     const map=buffer(4194304);
     return [pipe,bind(pipe,[...boxes.slice(0,4),map]),map]
   });
   const [pipe,group,map]=await subject,tex=world.art||texture;
   if(tex&&tex!==lastTexture){Q.writeBuffer(map,0,tex);lastTexture=tex}
   return [pipe,group]
 }
 let prev,prevDynamic;
 function fail(why){if(!lost){lost=true;onFailure?.(String(why).slice(0,160))}}
 d.lost.then(event=>fail(event.message||'WebGPU device lost'));
 d.addEventListener('uncapturederror',event=>fail(event.error?.message||'WebGPU validation failed'));
 function check(){if(lost)throw Error('GPU device lost')}
 function upload(world,moving){
   check();
   if(prev!==world){Q.writeBuffer(boxes[0],0,world);prev=world}
   if(prevDynamic!==moving){Q.writeBuffer(boxes[1],0,moving);prevDynamic=moving}
 }
 function dispatch(pipe,g,w,h,params){
   check();points(params,params[1024],params[1025]);Q.writeBuffer(boxes[2],0,params);
   const cmd=d.createCommandEncoder(),pass=cmd.beginComputePass();
   pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();
   return cmd
 }
 async function submit(cmd,read,size){
   if(read)cmd.copyBufferToBuffer(boxes[3],0,read,0,size*16);
   Q.submit([cmd.finish()]);
   if(!read){await Q.onSubmittedWorkDone();check();return}
   await read.mapAsync(GPUMapMode.READ,0,size*16);
   try{
     check();
     const f=new Float32Array(read.getMappedRange(0,size*16)),rgb=new Float32Array(size*3);
     let light=0;
     for(let i=0,j=0;i<f.length;i+=4){
       rgb[j++]=f[i];rgb[j++]=f[i+1];rgb[j++]=f[i+2];light+=f[i]+f[i+1]+f[i+2]
     }
     if(f[3]!==1||f[f.length-1]!==1||!Number.isFinite(light))throw Error('Incomplete exposure');
     return rgb
   }finally{read.unmap()}
 }
 async function live(world,moving,params,w,h,scene,first=-1,last=false,tables=null){
   if(world)upload(world,moving);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   params.set([w,h,0,h,Math.max(0,first),1,+(first<0),2**exposure(scene),(scene.wb-5400)/3400,scene.film,+(scene.sensor===5),+(Math.max(w,h)>=800)],1020);
   const [pipe,g]=tables?await optical(tables):params[1]>=7?await study(world):await streets();
   const cmd=dispatch(pipe,g,w,h,params);
   const pass=cmd.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]});
   pass.setPipeline(display);pass.setBindGroup(0,present);pass.draw(3);pass.end();
   const read=last?staging(w*h*16):null;
   try{return await submit(cmd,read,w*h)}finally{read?.destroy()}
 }
 async function photo(data,world,moving){
   let pipe,g;
   const temp=[];
   const dispose=()=>temp.forEach(b=>b.destroy());
   try{
     if(world){[pipe,g]=data.params[1]>=7?await study(world):await streets();upload(world,moving)}
     else{
       if(studioPreview)pipe=(await studioPreview)[0];else{studio??=pipeline('studio');pipe=await studio}
       const put=src=>{let b=buffer(src.byteLength);temp.push(b);Q.writeBuffer(b,0,src);return b};
       g=bind(pipe,[put(data.planes),put(data.sky),boxes[2],boxes[3],put(data.wave),put(data.flux)])
     }
     const read=staging(262144*16);temp.push(read);
     let budget=128*1024;
     return {dispose,async band(w,h,y,rows,n,progress,checkCancel){
       const size=w*rows,params=data.params;
       if(size>262144)throw RangeError('Stripe too large');
       let first=0,rgb;
       while(first<n){
         checkCancel();const begin=performance.now();
         const batch=Math.min(16,n-first,Math.max(1,Math.floor(budget/size)));
         params.set([w,h,y,rows,first,batch,0],1020);
         const cmd=dispatch(pipe,g,w,rows,params);
         first+=batch;
         rgb=await submit(cmd,first===n?read:null,size);
         progress(size*batch);
         const ms=performance.now()-begin;
         budget=Math.min(2097152,Math.max(32768,size*batch*Math.min(2,Math.max(.5,32/Math.max(1,ms)))));
       }
       return rgb
     }}
   }catch(error){dispose();throw error}
 }
 return {name,capacity,label:"WebGPU",live,photo,canPresent:!!ctx,get lost(){return lost}}
}
